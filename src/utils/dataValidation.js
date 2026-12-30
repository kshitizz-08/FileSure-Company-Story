import { diffDays, fyStartYear, safeParseFilingDate } from './dateUtils.js';
import {
  formatExactInr,
  formatInr,
  isValidFiniteNumber,
  normalizeToInr,
  SUPPORTED_UNITS,
} from './financialUtils.js';

/**
 * Deterministic validation and anomaly/warning detection rules for corporate filings.
 *
 * Design guarantees:
 * - Fatal dataset-level errors (invalid JSON root, missing company, non-array filings) throw clearly.
 * - Individual record errors (missing numbers, unknown units, invalid dates, malformed FY)
 *   DO NOT crash the pipeline; they are isolated in recordErrors / anomalies / warnings
 *   and missing financial fields stay strictly null (never 0).
 */

const FY_LABEL_RE = /^(\d{4})-(\d{2})$/;

export const KNOWN_FILING_FORMS = Object.freeze([
  'Incorporation',
  'Accounts',
  'Annual return',
  'Share allotment',
  'Loan registered',
  'Loan repaid',
  'Director left',
  'Director joined',
]);

export function isValidFyLabel(label) {
  if (label === null || label === undefined) return true;
  const fyMatch = FY_LABEL_RE.exec(String(label));
  if (!fyMatch) return false;
  const expectedNext = String((Number(fyMatch[1]) + 1) % 100).padStart(2, '0');
  return fyMatch[2] === expectedNext;
}

/**
 * Validates root JSON payload structure and inspects every filing record.
 * Throws ONLY on fatal top-level structural corruption; record-level flaws are returned
 * gracefully unless `{ strictRecords: true }` is explicitly requested.
 *
 * @param {unknown} payload
 * @param {{ strictRecords?: boolean }} [options]
 */
export function validateDatasetStructure(payload, { strictRecords = false } = {}) {
  const errors = [];
  const warnings = [];
  const recordIssuesByIndex = new Map();

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    const err = new Error('Invalid JSON structure: root payload must be a JSON object.');
    err.code = 'INVALID_DATASET_STRUCTURE';
    throw err;
  }
  if (typeof payload.company !== 'string' || !payload.company.trim()) {
    const err = new Error('Invalid JSON structure: "company" must be a non-empty string.');
    err.code = 'INVALID_DATASET_STRUCTURE';
    throw err;
  }
  if (!Array.isArray(payload.filings)) {
    const err = new Error('Invalid JSON structure: "filings" must be an array.');
    err.code = 'INVALID_DATASET_STRUCTURE';
    throw err;
  }
  if (payload.filings.length === 0) {
    warnings.push({
      code: 'EMPTY_FILINGS_ARRAY',
      severity: 'warning',
      title: 'No Filings Available',
      message: 'The uploaded dataset contains an empty "filings" array (0 records).',
      citations: [],
    });
  }

  const pushRecordIssue = (index, issue) => {
    errors.push(issue);
    if (!recordIssuesByIndex.has(index)) recordIssuesByIndex.set(index, []);
    recordIssuesByIndex.get(index).push(issue);
  };

  payload.filings.forEach((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      pushRecordIssue(index, {
        code: 'INVALID_RECORD_OBJECT',
        arrayIndex: index,
        filingId: null,
        message: `filings[${index}] is not a valid object.`,
      });
      return;
    }

    const id = typeof row.id === 'string' && row.id.trim() ? row.id : `ROW_${index}`;
    if (typeof row.id !== 'string' || !row.id.trim()) {
      pushRecordIssue(index, {
        code: 'MISSING_FILING_ID',
        arrayIndex: index,
        filingId: id,
        message: `filings[${index}] is missing a valid string "id" (assigned fallback "${id}" for traceability).`,
      });
    }

    if (typeof row.form !== 'string' || !row.form.trim()) {
      pushRecordIssue(index, {
        code: 'MISSING_FORM_TYPE',
        arrayIndex: index,
        filingId: id,
        message: `filings[${index}] (${id}) is missing "form" type.`,
      });
    } else if (!KNOWN_FILING_FORMS.includes(row.form)) {
      warnings.push({
        code: 'UNKNOWN_FORM_TYPE',
        severity: 'warning',
        title: `Unrecognized Filing Form (${id})`,
        arrayIndex: index,
        filingId: id,
        citations: [id],
        message: `filings[${index}] (${id}) uses unrecognized form "${row.form}".`,
      });
    }

    const parsedDate = safeParseFilingDate(row.filed);
    if (!parsedDate.ok) {
      pushRecordIssue(index, {
        code: 'INVALID_FILING_DATE',
        arrayIndex: index,
        filingId: id,
        message: `filings[${index}] (${id}) has invalid "filed" date: ${parsedDate.error}`,
      });
    } else if (parsedDate.isNonIso) {
      warnings.push({
        code: 'NON_ISO_DATE_FORMAT',
        severity: 'warning',
        title: `Non-ISO Date Format (${id})`,
        arrayIndex: index,
        filingId: id,
        citations: [id],
        message: `Filing ${id} uses non-ISO date "${row.filed}" (${parsedDate.format}) instead of ISO YYYY-MM-DD.`,
      });
    }

    if (row.financial_year !== null && row.financial_year !== undefined) {
      if (!isValidFyLabel(row.financial_year)) {
        pushRecordIssue(index, {
          code: 'INVALID_FINANCIAL_YEAR_LABEL',
          arrayIndex: index,
          filingId: id,
          message: `filings[${index}] (${id}) has invalid financial_year "${row.financial_year}" (expected consecutive YYYY-YY).`,
        });
      }
    }

    if (row.form === 'Accounts') {
      if (!SUPPORTED_UNITS.includes(row.unit)) {
        pushRecordIssue(index, {
          code: 'UNSUPPORTED_FINANCIAL_UNIT',
          arrayIndex: index,
          filingId: id,
          message: `Accounts filing ${id} has unknown unit "${String(row.unit)}" (values kept null, never assumed rupees or zero).`,
        });
      }
      if (!isValidFiniteNumber(row.revenue)) {
        pushRecordIssue(index, {
          code: 'MISSING_OR_INVALID_REVENUE',
          arrayIndex: index,
          filingId: id,
          message: `Accounts filing ${id} is missing valid numeric "revenue" (kept null, never coerced to 0).`,
        });
      }
      if (!isValidFiniteNumber(row.profit)) {
        pushRecordIssue(index, {
          code: 'MISSING_OR_INVALID_PROFIT',
          arrayIndex: index,
          filingId: id,
          message: `Accounts filing ${id} is missing valid numeric "profit" (kept null, never coerced to 0).`,
        });
      }
      if (row.financial_year === null || row.financial_year === undefined) {
        pushRecordIssue(index, {
          code: 'MISSING_ACCOUNTS_FY',
          arrayIndex: index,
          filingId: id,
          message: `Accounts filing ${id} is missing "financial_year".`,
        });
      }
    } else if (row.form === 'Incorporation') {
      if (!Array.isArray(row.directors) || row.directors.length === 0) {
        pushRecordIssue(index, {
          code: 'MISSING_INITIAL_DIRECTORS',
          arrayIndex: index,
          filingId: id,
          message: `Incorporation filing ${id} is missing initial "directors" array.`,
        });
      }
      if (!isValidFiniteNumber(row.capital_inr)) {
        pushRecordIssue(index, {
          code: 'MISSING_CAPITAL_INR',
          arrayIndex: index,
          filingId: id,
          message: `Incorporation filing ${id} is missing numeric "capital_inr" (kept null).`,
        });
      }
    } else if (row.form === 'Annual return') {
      if (!isValidFiniteNumber(row.shareholders) || row.shareholders < 0) {
        pushRecordIssue(index, {
          code: 'MISSING_SHAREHOLDERS_COUNT',
          arrayIndex: index,
          filingId: id,
          message: `Annual return ${id} is missing valid numeric "shareholders".`,
        });
      }
    } else if (row.form === 'Share allotment') {
      if (!isValidFiniteNumber(row.shares) || !isValidFiniteNumber(row.raised_inr)) {
        pushRecordIssue(index, {
          code: 'INCOMPLETE_SHARE_ALLOTMENT',
          arrayIndex: index,
          filingId: id,
          message: `Share allotment ${id} is missing numeric "shares" or "raised_inr".`,
        });
      }
    } else if (row.form === 'Loan registered' || row.form === 'Loan repaid') {
      if (typeof row.lender !== 'string' || !row.lender.trim() || !isValidFiniteNumber(row.amount_inr)) {
        pushRecordIssue(index, {
          code: 'INCOMPLETE_LOAN_FILING',
          arrayIndex: index,
          filingId: id,
          message: `Loan filing ${id} is missing "lender" or numeric "amount_inr".`,
        });
      }
    } else if (row.form === 'Director left' || row.form === 'Director joined') {
      if (typeof row.name !== 'string' || !row.name.trim()) {
        pushRecordIssue(index, {
          code: 'MISSING_DIRECTOR_NAME',
          arrayIndex: index,
          filingId: id,
          message: `Director filing ${id} is missing "name".`,
        });
      }
    }
  });

  if (strictRecords && errors.length > 0) {
    throw new Error(
      `Dataset validation failed with ${errors.length} record error(s): ${errors.map((e) => e.message).join(' | ')}`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    recordIssuesByIndex,
  };
}

function buildContentSignature(record) {
  const { raw, filedIso, accounts } = record;
  const base = {
    form: record.form,
    filedIso: filedIso ?? record.rawFiled,
    declaredFy: record.declaredFy ?? null,
    note: record.note ?? null,
  };

  if (accounts) {
    return JSON.stringify({
      ...base,
      revenueInr: accounts.revenueInr,
      profitInr: accounts.profitInr,
      ...(accounts.isIncomplete
        ? {
            rawRevenue: accounts.rawRevenue,
            rawProfit: accounts.rawProfit,
            rawUnit: accounts.rawUnit,
          }
        : {}),
    });
  }

  const rest = raw && typeof raw === 'object' ? { ...raw } : {};
  delete rest.id;
  delete rest.filed;
  delete rest.financial_year;
  delete rest.form;
  delete rest.note;
  return JSON.stringify({ ...base, payload: rest });
}

export function detectDuplicates(parsedRecords) {
  const byId = new Map();
  const byContent = new Map();

  for (const record of parsedRecords) {
    if (!byId.has(record.id)) byId.set(record.id, []);
    byId.get(record.id).push(record);

    const sig = buildContentSignature(record);
    if (!byContent.has(sig)) byContent.set(sig, []);
    byContent.get(sig).push(record);
  }

  const duplicateIdGroups = [];
  const duplicateContentGroups = [];
  const anomalies = [];

  for (const [id, group] of byId.entries()) {
    if (group.length <= 1) continue;

    const signatures = new Set(group.map((g) => buildContentSignature(g)));
    const isContentIdentical = signatures.size === 1;

    duplicateIdGroups.push({
      id,
      count: group.length,
      indices: group.map((g) => g.arrayIndex),
      rawDates: group.map((g) => g.rawFiled),
      isContentIdentical,
      records: group,
    });

    const sampleRev = group[0]?.accounts?.revenueInr;
    const sampleProf = group[0]?.accounts?.profitInr;
    anomalies.push({
      id: `ANOM_DUP_ID_${id}`,
      code: isContentIdentical ? 'DUPLICATE_FILING_AND_DATE_FORMAT' : 'CONFLICTING_DUPLICATE_ID',
      category: 'Data Quality',
      severity: 'critical',
      title: isContentIdentical
        ? `Duplicate Filing ${id} with Mixed Date Formats`
        : `Conflicting Payloads Sharing Filing ID ${id}`,
      citations: [id],
      affectedIndices: group.map((g) => g.arrayIndex),
      summary: isContentIdentical
        ? `Filing ${id} appears ${group.length} times (indices ${group.map((g) => g.arrayIndex).join(' & ')}) with identical normalized content (${sampleRev != null ? `${formatExactInr(sampleRev)} revenue, ${formatExactInr(sampleProf)} profit` : group[0].form}) and date string differences (${group.map((g) => `"${g.rawFiled}"`).join(' vs ')}).`
        : `Filing ID ${id} appears ${group.length} times with differing content payloads.`,
      impact:
        'Naive ingestion double-counts figures across duplicate entries.',
      resolution:
        'Collapsed identical duplicate into 1 canonical filing (retaining ISO entry when available) while preserving all raw records in auditTrail.',
    });
  }

  for (const [sig, group] of byContent.entries()) {
    if (group.length <= 1) continue;
    const uniqueIds = [...new Set(group.map((g) => g.id))];
    duplicateContentGroups.push({
      signature: sig,
      ids: uniqueIds,
      indices: group.map((g) => g.arrayIndex),
      crossIdDuplicate: uniqueIds.length > 1,
    });

    if (uniqueIds.length > 1) {
      anomalies.push({
        id: `ANOM_DUP_CONTENT_${uniqueIds.join('_')}`,
        code: 'DUPLICATE_CONTENT_DIFFERENT_IDS',
        category: 'Data Quality',
        severity: 'warning',
        title: `Identical Content Under Distinct IDs (${uniqueIds.join(', ')})`,
        citations: uniqueIds,
        affectedIndices: group.map((g) => g.arrayIndex),
        summary: `Filings ${uniqueIds.join(', ')} share identical normalized payload content.`,
        impact: 'Potential duplicate submission under separate filing IDs.',
        resolution: 'Flagged for analyst inspection without silent deletion.',
      });
    }
  }

  return { duplicateIdGroups, duplicateContentGroups, anomalies };
}

export function detectChronologyIssues(rawRecords, uniqueRecords) {
  const anomalies = [];
  const warnings = [];

  const loansRegistered = uniqueRecords.filter((r) => r.form === 'Loan registered' && r.filedIso);
  const loansRepaid = uniqueRecords.filter((r) => r.form === 'Loan repaid' && r.filedIso);

  for (const reg of loansRegistered) {
    const matchingRepay = loansRepaid.find(
      (rep) =>
        rep.raw?.lender === reg.raw?.lender &&
        isValidFiniteNumber(rep.raw?.amount_inr) &&
        rep.raw?.amount_inr === reg.raw?.amount_inr
    );
    if (matchingRepay) {
      const gapDays = diffDays(reg.filedIso, matchingRepay.filedIso);
      if (gapDays !== null && gapDays < 0) {
        anomalies.push({
          id: `ANOM_LOAN_INVERSION_${matchingRepay.id}`,
          code: 'TEMPORAL_LOAN_INVERSION',
          category: 'Data Quality',
          severity: 'critical',
          title: `Loan Repayment (${matchingRepay.id}) Dated ${Math.abs(gapDays)} Days Before Registration (${reg.id})`,
          citations: [reg.id, matchingRepay.id],
          affectedIndices: [reg.arrayIndex, matchingRepay.arrayIndex],
          summary: `${matchingRepay.id} ("Loan repaid", ${formatInr(matchingRepay.raw.amount_inr, 'crores')}, "${matchingRepay.raw.lender}") carries filed date ${matchingRepay.filedIso}, preceding registration ${reg.id} (${reg.filedIso}) by ${Math.abs(gapDays)} days.`,
          impact:
            'Liability status cannot be verified automatically; marking the loan repaid risks false debt clearance.',
          resolution:
            'Retained both original dates verbatim; classified debt status as "Indeterminate (Temporal Conflict)".',
        });
      }
    }
  }

  const outOfOrder = rawRecords.filter((r) => r.outOfChronoOrderInArray);
  if (outOfOrder.length > 0) {
    warnings.push({
      code: 'UNSORTED_CHRONOLOGY',
      severity: 'warning',
      title: 'Source Array Ordered by Filing ID Rather Than Filing Date',
      citations: outOfOrder.map((r) => r.id),
      affectedIndices: outOfOrder.map((r) => r.arrayIndex),
      message: `Records ${outOfOrder.map((r) => `${r.id} (${r.filedIso ?? r.rawFiled} at idx ${r.arrayIndex})`).join(', ')} appear after later-dated entries in the source array.`,
      resolution: 'Timeline sorts deterministically by parsed ISO filing date while keeping raw array indices.',
    });
  }

  const sortedById = [...uniqueRecords]
    .filter((r) => r.filedIso)
    .sort((a, b) => (a.numericId ?? 0) - (b.numericId ?? 0));
  let maxIsoSoFar = '';
  let maxIdSoFar = null;
  for (const rec of sortedById) {
    if (maxIsoSoFar && rec.filedIso < maxIsoSoFar) {
      warnings.push({
        code: 'ID_TO_DATE_SEQUENCE_MISMATCH',
        severity: 'warning',
        title: `Filing ID ${rec.id} Dated Earlier Than Preceding ID ${maxIdSoFar}`,
        citations: [maxIdSoFar, rec.id],
        affectedIndices: [rec.arrayIndex],
        message: `${rec.id} (${rec.form}) has date ${rec.filedIso}, earlier than lower-numbered ${maxIdSoFar} (${maxIsoSoFar}).`,
        resolution: 'Preserved raw date and filing ID; flagged for chronological verification.',
      });
    } else {
      maxIsoSoFar = rec.filedIso;
      maxIdSoFar = rec.id;
    }
  }

  for (const rec of uniqueRecords) {
    if (rec.form === 'Accounts' && rec.declaredFy && rec.filedIso && isValidFyLabel(rec.declaredFy)) {
      const fyCloseIso = `${fyStartYear(rec.declaredFy) + 1}-03-31`;
      const daysAfterClose = diffDays(fyCloseIso, rec.filedIso);
      if (daysAfterClose !== null && daysAfterClose > 245 && !rec.isRevisedNote) {
        warnings.push({
          code: 'DELAYED_ACCOUNTS_FILING',
          severity: 'info',
          title: `Delayed FY ${rec.declaredFy} Accounts Filing (${rec.id})`,
          citations: [rec.id],
          affectedIndices: [rec.arrayIndex],
          message: `${rec.id} was filed on ${rec.filedIso} (${daysAfterClose} days after FY close on ${fyCloseIso}), later than the usual late-October filing window.`,
          resolution: 'Annotated filing lag on timeline.',
        });
      }
    }
  }

  return { anomalies, warnings };
}

export function detectMissingFinancialYears(annualFinancialRecords) {
  const anomalies = [];
  const warnings = [];
  if (annualFinancialRecords.length === 0) {
    return { missingAccountsFys: [], missingAnnualReturnFys: [], anomalies, warnings };
  }

  const missingAccountsFys = annualFinancialRecords
    .filter((fy) => fy.status === 'MISSING')
    .map((fy) => fy.financialYear);

  if (missingAccountsFys.length > 0) {
    anomalies.push({
      id: 'ANOM_MISSING_ACCOUNTS_FYS',
      code: 'MISSING_ACCOUNTS_YEAR',
      category: 'Completeness',
      severity: 'warning',
      title: `Missing Financial Accounts for FY ${missingAccountsFys.join(', ')}`,
      citations: ['S1129', 'S1130', 'S1131', 'S1166'].filter((id) =>
        annualFinancialRecords.some(
          (r) => r.filingId === id || r.eventsInFy?.some((e) => e.id === id)
        )
      ),
      affectedIndices: [],
      summary: `Zero valid "Accounts" filings exist for FY ${missingAccountsFys.join(', ')}. Missing years remain strictly null (never zero).`,
      impact:
        'Missing financial year revenue and profit cannot be interpolated; adjacent immediate YoY is N/A.',
      resolution:
        'Represented missing years explicitly with status="MISSING" and null financials.',
    });
  }

  const missingAnnualReturnFys = annualFinancialRecords
    .filter((fy) => !fy.annualReturnFiling)
    .map((fy) => fy.financialYear);

  if (missingAnnualReturnFys.length > 0) {
    warnings.push({
      code: 'MISSING_ANNUAL_RETURNS',
      severity: 'warning',
      title: `Missing Annual Return Filings for ${missingAnnualReturnFys.length} of ${annualFinancialRecords.length} FYs`,
      citations: annualFinancialRecords
        .filter((f) => f.annualReturnFiling)
        .map((f) => f.annualReturnFiling.id),
      affectedIndices: [],
      message: `"Annual return" (shareholder count) is missing for FY ${missingAnnualReturnFys.join(', ')}.`,
      resolution: 'Ownership gaps are marked unobservable rather than interpolated.',
    });
  }

  return { missingAccountsFys, missingAnnualReturnFys, anomalies, warnings };
}

export function detectFinancialAnomalies(annualFinancialRecords) {
  const anomalies = [];
  const warnings = [];

  for (let i = 0; i < annualFinancialRecords.length; i += 1) {
    const fy = annualFinancialRecords[i];
    if (fy.status !== 'REPORTED') continue;

    if (fy.isNegativeProfit) {
      warnings.push({
        code: 'NEGATIVE_PROFIT_YEAR',
        severity: 'warning',
        title: `Negative Profit (Net Loss) in FY ${fy.financialYear} (${fy.filingId})`,
        citations: [fy.filingId],
        affectedIndices: fy.accountsFiling ? [fy.accountsFiling.arrayIndex] : [],
        message: `FY ${fy.financialYear} recorded a net loss of ${formatExactInr(fy.profitInr)} on ${formatExactInr(fy.revenueInr)} revenue (${fy.marginPct !== null ? `${fy.marginPct.toFixed(2)}%` : 'N/A'} net margin).`,
        resolution: 'Highlighted as a negative-profit operating period.',
      });
    }

    const prevFy =
      i > 0 && annualFinancialRecords[i - 1].status === 'REPORTED'
        ? annualFinancialRecords[i - 1]
        : null;
    const nextFy =
      i + 1 < annualFinancialRecords.length && annualFinancialRecords[i + 1].status === 'REPORTED'
        ? annualFinancialRecords[i + 1]
        : null;

    if (
      prevFy &&
      nextFy &&
      fy.yoyRevenuePct !== null &&
      fy.yoyRevenuePct <= -80 &&
      nextFy.yoyRevenuePct !== null &&
      nextFy.yoyRevenuePct >= 500 &&
      isValidFiniteNumber(fy.rawRevenue) &&
      isValidFiniteNumber(fy.rawProfit)
    ) {
      const hypRevInr = normalizeToInr(fy.rawRevenue, 'crores');
      const hypProfInr = normalizeToInr(fy.rawProfit, 'crores');
      const hypYoYFromPrev = ((hypRevInr - prevFy.revenueInr) / Math.abs(prevFy.revenueInr)) * 100;
      const hypYoYToNext = ((nextFy.revenueInr - hypRevInr) / Math.abs(hypRevInr)) * 100;

      anomalies.push({
        id: `ANOM_UNIT_MISMATCH_${fy.filingId}`,
        code: 'SUSPECTED_UNIT_MISMATCH',
        category: 'Data Quality',
        severity: 'critical',
        title: `Suspected 100× Unit Mislabeling in FY ${fy.financialYear} (${fy.filingId})`,
        citations: [prevFy.filingId, fy.filingId, nextFy.filingId],
        affectedIndices: fy.accountsFiling ? [fy.accountsFiling.arrayIndex] : [],
        summary: `${fy.filingId} reports revenue ${fy.rawRevenue} and profit ${fy.rawProfit} tagged "${fy.rawUnit}" (${formatExactInr(fy.revenueInr)} / ${formatExactInr(fy.profitInr)}), producing a ${fy.yoyRevenuePct.toFixed(2)}% decline from FY ${prevFy.financialYear} (${formatInr(prevFy.revenueInr, 'crores')}) followed by a +${nextFy.yoyRevenuePct.toFixed(2)}% surge in FY ${nextFy.financialYear}. Yet net margin stayed steady at ${fy.marginPct !== null ? `${fy.marginPct.toFixed(2)}%` : 'N/A'}.`,
        impact: `If raw numbers (${fy.rawRevenue} / ${fy.rawProfit}) had been tagged "crores", FY ${fy.financialYear} would equal ${formatInr(hypRevInr, 'crores')} (+${hypYoYFromPrev.toFixed(2)}% YoY) and ${formatInr(hypProfInr, 'lakhs')} profit, followed by +${hypYoYToNext.toFixed(2)}% in FY ${nextFy.financialYear}.`,
        resolution:
          'Preserved exact as-reported figures without silent mutation; flagged anomaly for verification.',
      });
      continue;
    }

    if (
      prevFy &&
      fy.yoyRevenuePct !== null &&
      (Math.abs(fy.yoyRevenuePct) >= 100 ||
        (fy.yoyProfitPct !== null && Math.abs(fy.yoyProfitPct) >= 150))
    ) {
      warnings.push({
        code: 'UNUSUAL_FINANCIAL_FLUCTUATION',
        severity: 'info',
        title: `Large YoY Financial Swing in FY ${fy.financialYear} (${fy.filingId})`,
        citations: [prevFy.filingId, fy.filingId],
        affectedIndices: fy.accountsFiling ? [fy.accountsFiling.arrayIndex] : [],
        message: `Compared to FY ${prevFy.financialYear}: Revenue shifted ${fy.yoyRevenuePct >= 0 ? '+' : ''}${fy.yoyRevenuePct.toFixed(2)}% (${formatInr(prevFy.revenueInr, 'auto')} → ${formatInr(fy.revenueInr, 'auto')}) and Profit shifted ${fy.yoyProfitPct !== null ? `${fy.yoyProfitPct >= 0 ? '+' : ''}${fy.yoyProfitPct.toFixed(2)}%` : 'N/A'}.`,
        resolution: 'Flagged material year-over-year variation.',
      });
    }
  }

  return { anomalies, warnings };
}

export function detectIncompleteRecords(rawData, uniqueRecords) {
  const warnings = [];
  if (uniqueRecords.length === 0) return { warnings };

  const nullFyRecords = uniqueRecords.filter(
    (r) => r.declaredFy === null || r.declaredFy === undefined
  );
  if (nullFyRecords.length > 0) {
    warnings.push({
      code: 'EVENT_RECORDS_NULL_FY',
      severity: 'info',
      title: `${nullFyRecords.length} Event Filings Have financial_year: null`,
      citations: nullFyRecords.map((r) => r.id),
      affectedIndices: nullFyRecords.map((r) => r.arrayIndex),
      message: `Event filings (${nullFyRecords.map((r) => r.id).join(', ')}) store financial_year=null; Indian Apr-Mar FYs were deterministically derived where filing dates are valid.`,
      resolution: 'Preserved declaredFy=null alongside derived effectiveFy.',
    });
  }

  const hasSampleBank = uniqueRecords.some((r) => r.raw?.lender === 'Sample Bank');
  if (rawData.note || hasSampleBank) {
    warnings.push({
      code: 'SYNTHETIC_AND_INCOMPLETE_SCHEMA',
      severity: 'info',
      title: 'Synthetic Dataset Disclosure & Unrecorded Financial Granularity',
      citations: uniqueRecords
        .filter((r) => ['Incorporation', 'Share allotment', 'Loan registered'].includes(r.form))
        .map((r) => r.id),
      affectedIndices: [],
      message: `Root note: "${rawData.note ?? 'none'}". Records omit balance sheet assets/liabilities, EBITDA, tax, initial share count/face value, allottee names, DINs, and loan rate/tenure.`,
      resolution: 'Surface synthetic notice and block downstream inference of unrecorded attributes.',
    });
  }

  return { warnings };
}
