import {
  deriveFinancialYear,
  diffDays,
  enumerateFinancialYears,
  fyStartYear,
  safeParseFilingDate,
} from '../utils/dateUtils.js';
import {
  calculateCagrPct,
  calculateNetMarginPct,
  calculatePeriodChange,
  formatInr,
  isValidFiniteNumber,
  safeNormalizeToInr,
} from '../utils/financialUtils.js';
import {
  detectChronologyIssues,
  detectDuplicates,
  detectFinancialAnomalies,
  detectIncompleteRecords,
  detectMissingFinancialYears,
  isValidFyLabel,
  validateDatasetStructure,
} from '../utils/dataValidation.js';

function deepFreeze(value) {
  if (!value || typeof value !== 'object') return value;
  Object.freeze(value);
  for (const key of Object.keys(value)) {
    deepFreeze(value[key]);
  }
  return value;
}

function createCodedError(code, message, cause) {
  const err = new Error(message, cause ? { cause } : undefined);
  err.code = code;
  return err;
}

/**
 * Safely fetches and validates public/filings.json without altering the source file.
 * Distinguishes missing file (404), network failures, malformed JSON, and invalid schema.
 *
 * @param {string} [url='/filings.json']
 */
export async function loadFilingsJson(url = '/filings.json') {
  let response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch (err) {
    throw createCodedError(
      'NETWORK_LOAD_ERROR',
      `Unable to reach "${url}". Please check your network or local server and retry.`,
      err
    );
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw createCodedError(
        'MISSING_JSON_FILE',
        `Dataset file "${url}" was not found (HTTP 404). Ensure public/filings.json exists.`
      );
    }
    throw createCodedError(
      'HTTP_LOAD_ERROR',
      `Failed to load filings dataset from "${url}" (HTTP ${response.status}).`
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch (err) {
    throw createCodedError(
      'MALFORMED_JSON',
      `Dataset "${url}" contains invalid JSON syntax and could not be parsed.`,
      err
    );
  }

  validateDatasetStructure(payload);
  return deepFreeze(structuredClone(payload));
}

/**
 * Executes the complete deterministic validation, normalization, deduplication,
 * restatement resolution, gap detection, and O(N) audit-trail generation pipeline.
 *
 * Resilience guarantees:
 * - Never crashes due to one incomplete or malformed filing inside `filings[]`.
 * - Handles empty `filings: []` arrays and very long histories (thousands of rows).
 * - Never coerces missing/invalid financial figures to 0.
 * - Never silently mutates suspicious values.
 *
 * @param {{ company: string, note?: string, filings: Array<object> }} rawPayload
 */
export function processFilingsDataset(rawPayload) {
  const validation = validateDatasetStructure(rawPayload);
  const frozenInput = deepFreeze(structuredClone(rawPayload));
  const originalRecords = frozenInput.filings;
  const auditTrail = [];
  const recordAnomalies = [];

  // 1. Parse and isolate per-record defects safely
  const rawRecords = originalRecords.map((raw, arrayIndex) => {
    const isObjectRecord = Boolean(raw && typeof raw === 'object' && !Array.isArray(raw));
    const id =
      isObjectRecord && typeof raw.id === 'string' && raw.id.trim()
        ? raw.id
        : `ROW_${arrayIndex}`;
    const form =
      isObjectRecord && typeof raw.form === 'string' && raw.form.trim()
        ? raw.form
        : 'Unknown Form';
    const rawFiled = isObjectRecord && raw.filed !== undefined ? raw.filed : null;
    const parsedDate = safeParseFilingDate(rawFiled);
    const declaredFy =
      isObjectRecord && raw.financial_year !== undefined ? raw.financial_year : null;
    const validDeclaredFy =
      declaredFy && isValidFyLabel(declaredFy) ? String(declaredFy) : null;
    const effectiveFy =
      validDeclaredFy ?? (parsedDate.ok ? deriveFinancialYear(parsedDate.isoDate) : null);
    const numericId = Number(String(id).replace(/\D+/g, '')) || null;
    const rowIssues = validation.recordIssuesByIndex.get(arrayIndex) ?? [];

    let accounts = null;
    if (form === 'Accounts' && isObjectRecord) {
      const revNorm = safeNormalizeToInr(raw.revenue, raw.unit);
      const profNorm = safeNormalizeToInr(raw.profit, raw.unit);
      const revenueInr = revNorm.ok ? revNorm.valueInr : null;
      const profitInr = profNorm.ok ? profNorm.valueInr : null;
      const marginPct = calculateNetMarginPct(profitInr, revenueInr);
      const isIncomplete = !revNorm.ok || !profNorm.ok;

      accounts = {
        rawUnit: raw.unit ?? 'unknown',
        rawRevenue: raw.revenue ?? null,
        rawProfit: raw.profit ?? null,
        revenueInr,
        profitInr,
        marginPct,
        isIncomplete,
        conversionErrors: [revNorm.error, profNorm.error].filter(Boolean),
      };
    }

    const hasRecordError = rowIssues.length > 0;
    if (hasRecordError) {
      rowIssues.forEach((issue) => {
        auditTrail.push({
          step: 'RECORD_WARNING',
          filingId: id,
          arrayIndex,
          form,
          filedRaw: rawFiled == null ? null : String(rawFiled),
          filedIso: parsedDate.isoDate,
          detail: `${issue.code}: ${issue.message}`,
        });
      });

      recordAnomalies.push({
        id: `ANOM_RECORD_${id}_${arrayIndex}`,
        code: rowIssues[0].code,
        category: 'Data Quality',
        severity: 'critical',
        title: `Incomplete or Invalid Record ${id} (filings[${arrayIndex}])`,
        citations: [id],
        affectedIndices: [arrayIndex],
        summary: rowIssues.map((i) => i.message).join(' '),
        impact:
          'Isolated from numerical totals so missing/invalid fields remain null and never corrupt valid filings or coerce to 0.',
        resolution:
          'Retained original record for transparency while excluding invalid fields from INR aggregation.',
      });
    } else {
      auditTrail.push({
        step: 'INGESTED',
        filingId: id,
        arrayIndex,
        form,
        filedRaw: String(rawFiled),
        filedIso: parsedDate.isoDate,
        detail: `Parsed date (${parsedDate.format}) and preserved raw payload verbatim.${
          accounts
            ? ` Normalized ${accounts.rawUnit} -> Revenue ₹${accounts.revenueInr}, Profit ₹${accounts.profitInr}.`
            : ''
        }`,
      });
    }

    return {
      arrayIndex,
      id,
      numericId,
      form,
      rawFiled: rawFiled == null ? 'null' : String(rawFiled),
      filedIso: parsedDate.isoDate,
      filedTimestampMs: parsedDate.timestampMs,
      dateFormat: parsedDate.format,
      isNonIsoDate: parsedDate.isNonIso,
      hasInvalidDate: !parsedDate.ok,
      declaredFy,
      effectiveFy,
      isRevisedNote:
        isObjectRecord &&
        typeof raw.note === 'string' &&
        raw.note.toLowerCase().includes('revised'),
      note: isObjectRecord ? (raw.note ?? null) : null,
      accounts,
      raw: isObjectRecord ? raw : { rawValue: raw },
      recordIssues: rowIssues,
      hasRecordError,
      disposition: hasRecordError && accounts?.isIncomplete ? 'INCOMPLETE_EXCLUDED' : 'CANONICAL',
      dispositionReason: hasRecordError ? rowIssues.map((i) => i.message).join(' ') : null,
      supersededBy: null,
      duplicateIndices: [arrayIndex],
      outOfChronoOrderInArray: false,
    };
  });

  // Track array chronological order only across valid timestamps
  let maxTimestamp = -Infinity;
  for (const record of rawRecords) {
    if (record.filedTimestampMs === null) continue;
    if (record.filedTimestampMs < maxTimestamp) {
      record.outOfChronoOrderInArray = true;
    } else {
      maxTimestamp = record.filedTimestampMs;
    }
  }

  // 2. Collapse exact duplicate IDs cleanly
  const duplicateCheck = detectDuplicates(rawRecords);
  const byId = new Map();
  for (const record of rawRecords) {
    if (!byId.has(record.id)) byId.set(record.id, []);
    byId.get(record.id).push(record);
  }

  const duplicateGroups = [];
  const uniqueFilings = [];

  for (const [id, group] of byId.entries()) {
    if (group.length === 1) {
      uniqueFilings.push(group[0]);
      continue;
    }

    const preferred =
      group.find((g) => !g.isNonIsoDate && !g.hasRecordError) ??
      group.find((g) => !g.isNonIsoDate) ??
      group[0];
    const indices = group.map((g) => g.arrayIndex);
    const dupMeta = duplicateCheck.duplicateIdGroups.find((d) => d.id === id);
    const isExactContent = dupMeta ? dupMeta.isContentIdentical : true;

    for (const item of group) {
      item.duplicateIndices = indices;
      if (item !== preferred) {
        item.disposition = 'DUPLICATE_EXCLUDED';
        item.dispositionReason = isExactContent
          ? `Exact duplicate of ${id} (kept idx ${preferred.arrayIndex} "${preferred.rawFiled}", excluded idx ${item.arrayIndex} "${item.rawFiled}").`
          : `Conflicting payload sharing duplicate ID ${id} (retained idx ${preferred.arrayIndex} "${preferred.rawFiled}", flagged idx ${item.arrayIndex} "${item.rawFiled}").`;

        auditTrail.push({
          step: 'DEDUPLICATED',
          filingId: item.id,
          arrayIndex: item.arrayIndex,
          form: item.form,
          filedRaw: item.rawFiled,
          filedIso: item.filedIso,
          detail: item.dispositionReason,
        });
      }
    }

    duplicateGroups.push({
      id,
      count: group.length,
      indices,
      rawDates: group.map((g) => itemRawDate(g)),
      resolvedIsoDate: preferred.filedIso,
      preferredIndex: preferred.arrayIndex,
    });

    uniqueFilings.push(preferred);
  }

  // 3. Resolve Accounts by FY (preferring valid revised filings; handling incomplete Accounts safely)
  const accountsByFy = new Map();
  for (const filing of uniqueFilings) {
    if (filing.form === 'Accounts' && isValidFyLabel(filing.declaredFy) && filing.declaredFy) {
      if (!accountsByFy.has(filing.declaredFy)) accountsByFy.set(filing.declaredFy, []);
      accountsByFy.get(filing.declaredFy).push(filing);
    }
  }

  const canonicalAccountsByFy = new Map();
  const revisionPairs = [];

  for (const [fy, list] of accountsByFy.entries()) {
    const completeList = list.filter((f) => f.accounts && !f.accounts.isIncomplete);
    if (completeList.length === 0) {
      // All accounts for this FY are incomplete -> retain first for inspection without numbers
      canonicalAccountsByFy.set(fy, list[0]);
      continue;
    }

    if (completeList.length === 1 && list.length === 1) {
      canonicalAccountsByFy.set(fy, completeList[0]);
      continue;
    }

    const sorted = [...completeList].sort((a, b) => {
      if (a.isRevisedNote !== b.isRevisedNote) return a.isRevisedNote ? 1 : -1;
      const ta = a.filedTimestampMs ?? 0;
      const tb = b.filedTimestampMs ?? 0;
      if (ta !== tb) return ta - tb;
      return (a.numericId ?? 0) - (b.numericId ?? 0);
    });

    const active = sorted[sorted.length - 1];
    canonicalAccountsByFy.set(fy, active);

    for (let i = 0; i < sorted.length - 1; i += 1) {
      const earlier = sorted[i];
      earlier.disposition = 'SUPERSEDED';
      earlier.supersededBy = active.id;
      earlier.dispositionReason = `Superseded by ${active.note ? `"${active.note}" ` : ''}filing ${active.id} (${active.filedIso ?? active.rawFiled}).`;

      const revDiff = calculatePeriodChange(active.accounts.revenueInr, earlier.accounts.revenueInr);
      const profDiff = calculatePeriodChange(active.accounts.profitInr, earlier.accounts.profitInr);

      auditTrail.push({
        step: 'SUPERSEDED',
        filingId: earlier.id,
        arrayIndex: earlier.arrayIndex,
        form: earlier.form,
        filedRaw: earlier.rawFiled,
        filedIso: earlier.filedIso,
        detail: `FY ${fy} original ${earlier.id} (${formatInr(earlier.accounts.revenueInr, 'crores')} rev / ${formatInr(earlier.accounts.profitInr, 'lakhs')} prof) superseded by ${active.id} (${formatInr(active.accounts.revenueInr, 'crores')} rev / ${formatInr(active.accounts.profitInr, 'lakhs')} prof).`,
      });

      revisionPairs.push({
        financialYear: fy,
        original: earlier,
        revised: active,
        daysBetween: diffDays(earlier.filedIso, active.filedIso),
        revenueDeltaInr: revDiff?.absoluteDiff ?? null,
        profitDeltaInr: profDiff?.absoluteDiff ?? null,
        revenueDeltaPct: revDiff?.pctChange ?? null,
        profitDeltaPct: profDiff?.pctChange ?? null,
        marginDeltaBps:
          active.accounts.marginPct !== null && earlier.accounts.marginPct !== null
            ? Math.round((active.accounts.marginPct - earlier.accounts.marginPct) * 100)
            : null,
      });
    }
  }

  // 4. Sort unique filings chronologically (invalid dates placed at end in array order)
  const normalizedFilings = [...uniqueFilings].sort((a, b) => {
    if (a.filedTimestampMs === null && b.filedTimestampMs === null) {
      return a.arrayIndex - b.arrayIndex;
    }
    if (a.filedTimestampMs === null) return 1;
    if (b.filedTimestampMs === null) return -1;
    if (a.filedTimestampMs !== b.filedTimestampMs) {
      return a.filedTimestampMs - b.filedTimestampMs;
    }
    return a.arrayIndex - b.arrayIndex;
  });

  // 5. Index events & Annual returns in O(N) Maps for long histories
  const annualReturnsByFy = new Map();
  const eventsByFy = new Map();

  for (const filing of normalizedFilings) {
    if (filing.form === 'Annual return' && filing.declaredFy && isValidFyLabel(filing.declaredFy)) {
      annualReturnsByFy.set(filing.declaredFy, filing);
    } else if (
      filing.effectiveFy &&
      filing.form !== 'Accounts' &&
      filing.form !== 'Annual return'
    ) {
      if (!eventsByFy.has(filing.effectiveFy)) eventsByFy.set(filing.effectiveFy, []);
      eventsByFy.get(filing.effectiveFy).push(filing);
    }
  }

  // 6. Enumerate FY range safely (handles empty filings array gracefully!)
  const incorporation = normalizedFilings.find((f) => f.form === 'Incorporation');
  const fyCandidates = [
    ...(incorporation?.effectiveFy ? [incorporation.effectiveFy] : []),
    ...[...accountsByFy.keys()],
    ...[...annualReturnsByFy.keys()],
    ...[...eventsByFy.keys()],
  ].filter(Boolean);

  let allFys = [];
  if (fyCandidates.length > 0) {
    fyCandidates.sort((a, b) => fyStartYear(a) - fyStartYear(b));
    allFys = enumerateFinancialYears(fyCandidates[0], fyCandidates[fyCandidates.length - 1]);
  }

  let prevPresentRow = null;
  let lastAvailableRow = null;

  const annualFinancialRecords = allFys.map((fy) => {
    const accountsFiling = canonicalAccountsByFy.get(fy) ?? null;
    const annualReturnFiling = annualReturnsByFy.get(fy) ?? null;
    const eventsInFy = eventsByFy.get(fy) ?? [];

    if (!accountsFiling || accountsFiling.accounts?.isIncomplete) {
      const isIncompleteRecord = Boolean(accountsFiling?.accounts?.isIncomplete);
      auditTrail.push({
        step: isIncompleteRecord ? 'INCOMPLETE_ACCOUNTS' : 'GAP_DETECTED',
        filingId: accountsFiling?.id ?? null,
        arrayIndex: accountsFiling?.arrayIndex ?? null,
        form: 'Accounts',
        filedRaw: accountsFiling?.rawFiled ?? null,
        filedIso: accountsFiling?.filedIso ?? null,
        detail: isIncompleteRecord
          ? `FY ${fy} Accounts (${accountsFiling.id}) has missing/invalid values or unknown unit; kept revenueInr=null, profitInr=null (never defaulted to 0).`
          : `No Accounts filing exists for FY ${fy}; preserved revenueInr=null, profitInr=null (never defaulted to 0).`,
      });
      prevPresentRow = null;
      return {
        financialYear: fy,
        status: isIncompleteRecord ? 'INCOMPLETE' : 'MISSING',
        filingId: accountsFiling?.id ?? null,
        filedIso: accountsFiling?.filedIso ?? null,
        rawUnit: accountsFiling?.accounts?.rawUnit ?? null,
        rawRevenue: accountsFiling?.accounts?.rawRevenue ?? null,
        rawProfit: accountsFiling?.accounts?.rawProfit ?? null,
        revenueInr: null,
        profitInr: null,
        marginPct: null,
        yoyRevenuePct: null,
        yoyProfitAbsInr: null,
        yoyProfitPct: null,
        bridgeNote: isIncompleteRecord
          ? `Incomplete or unsupported unit in Accounts filing ${accountsFiling.id}; values preserved as null.`
          : 'No Accounts filing recorded in dataset for this FY.',
        isNegativeProfit: false,
        isRevised: false,
        isSuspectedUnitAnomaly: false,
        hypotheticalCroresRevenueInr: null,
        hypotheticalCroresProfitInr: null,
        annualReturnFiling,
        shareholders: isValidFiniteNumber(annualReturnFiling?.raw?.shareholders)
          ? annualReturnFiling.raw.shareholders
          : null,
        eventsInFy,
        accountsFiling,
        supersededAccounts: [],
      };
    }

    const { revenueInr, profitInr, marginPct, rawUnit, rawRevenue, rawProfit } =
      accountsFiling.accounts;

    let yoyRevenuePct = null;
    let yoyProfitAbsInr = null;
    let yoyProfitPct = null;
    let bridgeNote = null;

    if (prevPresentRow) {
      const revChange = calculatePeriodChange(revenueInr, prevPresentRow.revenueInr);
      const profChange = calculatePeriodChange(profitInr, prevPresentRow.profitInr);
      yoyRevenuePct = revChange?.pctChange ?? null;
      yoyProfitAbsInr = profChange?.absoluteDiff ?? null;
      yoyProfitPct = profChange?.pctChange ?? null;
    } else if (lastAvailableRow) {
      const spanYears = fyStartYear(fy) - fyStartYear(lastAvailableRow.financialYear);
      const spanChange = calculatePeriodChange(revenueInr, lastAvailableRow.revenueInr);
      const spanCagr = calculateCagrPct(lastAvailableRow.revenueInr, revenueInr, spanYears);
      if (spanChange?.pctChange !== null && spanChange?.pctChange !== undefined) {
        bridgeNote = `${spanYears}-yr span vs FY ${lastAvailableRow.financialYear}: ${spanChange.pctChange >= 0 ? '+' : ''}${spanChange.pctChange.toFixed(2)}% cumulative${spanCagr !== null ? ` (${spanCagr.toFixed(2)}% CAGR)` : ''}; immediate YoY N/A due to missing prior FY.`;
      }
    }

    const row = {
      financialYear: fy,
      status: 'REPORTED',
      filingId: accountsFiling.id,
      filedIso: accountsFiling.filedIso,
      rawUnit,
      rawRevenue,
      rawProfit,
      revenueInr,
      profitInr,
      marginPct,
      yoyRevenuePct,
      yoyProfitAbsInr,
      yoyProfitPct,
      bridgeNote,
      isNegativeProfit: profitInr < 0,
      isRevised: accountsFiling.isRevisedNote,
      isSuspectedUnitAnomaly: false,
      hypotheticalCroresRevenueInr: null,
      hypotheticalCroresProfitInr: null,
      annualReturnFiling,
      shareholders: isValidFiniteNumber(annualReturnFiling?.raw?.shareholders)
        ? annualReturnFiling.raw.shareholders
        : null,
      eventsInFy,
      accountsFiling,
      supersededAccounts: (accountsByFy.get(fy) ?? []).filter(
        (item) => item.disposition === 'SUPERSEDED'
      ),
    };

    prevPresentRow = row;
    lastAvailableRow = row;
    return row;
  });

  // 7. Run all anomaly & warning checks
  const chronologyCheck = detectChronologyIssues(rawRecords, normalizedFilings);
  const missingCheck = detectMissingFinancialYears(annualFinancialRecords);
  const financialCheck = detectFinancialAnomalies(annualFinancialRecords);
  const completenessCheck = detectIncompleteRecords(frozenInput, normalizedFilings);

  const fyByFilingId = new Map(
    annualFinancialRecords.filter((f) => f.filingId).map((f) => [f.filingId, f])
  );

  for (const anom of financialCheck.anomalies) {
    if (anom.code === 'SUSPECTED_UNIT_MISMATCH') {
      const targetId = anom.citations[1];
      const targetFy = fyByFilingId.get(targetId);
      if (targetFy) {
        targetFy.isSuspectedUnitAnomaly = true;
        const hypRev = safeNormalizeToInr(targetFy.rawRevenue, 'crores');
        const hypProf = safeNormalizeToInr(targetFy.rawProfit, 'crores');
        targetFy.hypotheticalCroresRevenueInr = hypRev.valueInr;
        targetFy.hypotheticalCroresProfitInr = hypProf.valueInr;
        auditTrail.push({
          step: 'RETAINED_WITH_ANOMALY',
          filingId: targetFy.filingId,
          arrayIndex: targetFy.accountsFiling.arrayIndex,
          form: 'Accounts',
          filedRaw: targetFy.accountsFiling.rawFiled,
          filedIso: targetFy.filedIso,
          detail: `Preserved strict as-reported ${targetFy.rawUnit} figures (${targetFy.revenueInr} / ${targetFy.profitInr} INR) without silent mutation despite suspected 100x unit mismatch.`,
        });
      }
    }
  }

  const detectedAnomalies = [
    ...recordAnomalies,
    ...duplicateCheck.anomalies,
    ...chronologyCheck.anomalies,
    ...missingCheck.anomalies,
    ...financialCheck.anomalies,
  ];

  const warnings = [
    ...validation.warnings,
    ...chronologyCheck.warnings,
    ...missingCheck.warnings,
    ...financialCheck.warnings,
    ...completenessCheck.warnings,
  ];

  // 8. Build chronological timelineEvents safely
  const timelineEvents = [
    ...normalizedFilings.map((f) => ({
      eventType: f.form,
      filingId: f.id,
      dateIso: f.filedIso,
      financialYear: f.effectiveFy,
      disposition: f.disposition,
      summary: f.accounts
        ? f.accounts.isIncomplete
          ? `FY ${f.declaredFy ?? 'unknown'}: Incomplete financial values (${f.accounts.conversionErrors.join('; ')})`
          : `FY ${f.declaredFy}: Revenue ${formatInr(f.accounts.revenueInr, 'auto')}, Profit ${formatInr(f.accounts.profitInr, 'auto')} (${f.accounts.rawUnit})`
        : f.form,
      raw: f.raw,
    })),
    ...missingCheck.missingAccountsFys.map((fy) => ({
      eventType: 'Missing Accounts Gap',
      filingId: null,
      dateIso: `${fyStartYear(fy) + 1}-03-31`,
      financialYear: fy,
      disposition: 'MISSING',
      summary: `No Accounts filing recorded for FY ${fy}.`,
      raw: null,
    })),
  ].sort((a, b) => {
    if (!a.dateIso && !b.dateIso) return 0;
    if (!a.dateIso) return 1;
    if (!b.dateIso) return -1;
    return a.dateIso < b.dateIso ? -1 : a.dateIso > b.dateIso ? 1 : 0;
  });

  // 9. Compute naive vs canonical reconciliation safely (skipping null/incomplete records)
  const validRawAccounts = rawRecords.filter(
    (r) => r.form === 'Accounts' && r.accounts && !r.accounts.isIncomplete
  );
  const naiveTotals = validRawAccounts.reduce(
    (acc, r) => ({
      count: acc.count + 1,
      revenueInr: acc.revenueInr + r.accounts.revenueInr,
      profitInr: acc.profitInr + r.accounts.profitInr,
    }),
    { count: 0, revenueInr: 0, profitInr: 0 }
  );

  const reportedFys = annualFinancialRecords.filter((fy) => fy.status === 'REPORTED');
  const canonicalTotals = reportedFys.reduce(
    (acc, fy) => ({
      count: acc.count + 1,
      revenueInr: acc.revenueInr + fy.revenueInr,
      profitInr: acc.profitInr + fy.profitInr,
    }),
    { count: 0, revenueInr: 0, profitInr: 0 }
  );

  const preventedOverstatement = {
    revenueInr: naiveTotals.revenueInr - canonicalTotals.revenueInr,
    profitInr: naiveTotals.profitInr - canonicalTotals.profitInr,
  };

  const duplicateExclusion = rawRecords
    .filter((r) => r.disposition === 'DUPLICATE_EXCLUDED' && r.accounts && !r.accounts.isIncomplete)
    .reduce(
      (acc, r) => ({
        ids: acc.ids.includes(r.id) ? acc.ids : [...acc.ids, r.id],
        revenueInr: acc.revenueInr + r.accounts.revenueInr,
        profitInr: acc.profitInr + r.accounts.profitInr,
      }),
      { ids: [], revenueInr: 0, profitInr: 0 }
    );

  const supersededExclusion = revisionPairs.reduce(
    (acc, pair) => ({
      ids: [...acc.ids, pair.original.id],
      revisedIds: [...acc.revisedIds, pair.revised.id],
      revenueInr: acc.revenueInr + (pair.original.accounts?.revenueInr ?? 0),
      profitInr: acc.profitInr + (pair.original.accounts?.profitInr ?? 0),
    }),
    { ids: [], revisedIds: [], revenueInr: 0, profitInr: 0 }
  );

  const formSummary = {};
  for (const r of rawRecords) {
    if (!formSummary[r.form]) {
      formSummary[r.form] = { form: r.form, rawCount: 0, uniqueIds: new Set() };
    }
    formSummary[r.form].rawCount += 1;
    formSummary[r.form].uniqueIds.add(r.id);
  }
  const formBreakdown = Object.values(formSummary).map((item) => ({
    form: item.form,
    rawCount: item.rawCount,
    uniqueCount: item.uniqueIds.size,
    filingIds: [...item.uniqueIds],
  }));

  const processingStatistics = {
    rawRecordCount: rawRecords.length,
    uniqueFilingCount: uniqueFilings.length,
    activeCanonicalCount: normalizedFilings.filter((f) => f.disposition === 'CANONICAL').length,
    duplicateRecordsCollapsed: duplicateGroups.reduce((s, g) => s + (g.count - 1), 0),
    revisedAccountsSuperseded: revisionPairs.length,
    invalidOrIncompleteRecordsCount: rawRecords.filter((r) => r.hasRecordError).length,
    expectedFinancialYears: annualFinancialRecords.length,
    reportedFinancialYears: reportedFys.length,
    missingFinancialYearsCount: missingCheck.missingAccountsFys.length,
    missingAnnualReturnYearsCount: missingCheck.missingAnnualReturnFys.length,
    negativeProfitYearsCount: reportedFys.filter((f) => f.isNegativeProfit).length,
    profitableYearsCount: reportedFys.filter((f) => f.profitInr > 0).length,
    anomaliesCount: detectedAnomalies.length,
    warningsCount: warnings.length,
    auditTrailEntriesCount: auditTrail.length,
    naiveTotals,
    canonicalTotals,
    preventedOverstatement,
  };

  return {
    normalizedFilings,
    annualFinancialRecords,
    timelineEvents,
    detectedAnomalies,
    warnings,
    processingStatistics,
    auditTrail,

    company: frozenInput.company,
    datasetNote: frozenInput.note ?? null,
    hasAnyFilings: rawRecords.length > 0,
    recordErrors: validation.errors,
    originalRecords,
    rawRecords,
    rawCount: rawRecords.length,
    uniqueCount: uniqueFilings.length,
    uniqueFilings,
    chronologicalFilings: normalizedFilings,
    fiscalYears: annualFinancialRecords,
    duplicateGroups,
    revisionPairs,
    formBreakdown,
    reconciliation: {
      naiveTotals,
      canonicalTotals,
      preventedOverstatement,
      duplicateExclusion,
      supersededExclusion,
    },
    missingAccountsFys: missingCheck.missingAccountsFys,
    missingAnnualReturnFys: missingCheck.missingAnnualReturnFys,
  };
}

function itemRawDate(record) {
  return record.rawFiled;
}

export async function loadAndProcessFilings(url = '/filings.json') {
  const payload = await loadFilingsJson(url);
  return processFilingsDataset(payload);
}
