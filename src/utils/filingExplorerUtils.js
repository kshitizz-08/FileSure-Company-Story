import { formatDisplayDate } from './dateUtils.js';
import { formatExactInr, formatInr, UNIT_MULTIPLIERS } from './financialUtils.js';

/**
 * Computes per-row anomaly warnings, normalized interpretation lines, and arithmetic provenance
 * for every original record in public/filings.json without mutating raw data.
 */
function collectRowWarnings(row, processed) {
  const warnings = [];

  if (row.disposition === 'DUPLICATE_EXCLUDED') {
    warnings.push({
      severity: 'critical',
      label: 'Duplicate Record (Excluded)',
      detail: row.dispositionReason,
    });
  } else if (row.duplicateIndices.length > 1) {
    warnings.push({
      severity: 'warning',
      label: `Duplicate Pair (${row.duplicateIndices.length} rows)`,
      detail: `Filing ID ${row.id} appears at raw indices ${row.duplicateIndices.join(' & ')} with identical figures; this ISO entry is retained as canonical.`,
    });
  }

  if (row.isNonIsoDate) {
    warnings.push({
      severity: 'warning',
      label: `Non-ISO Date (${row.dateFormat})`,
      detail: `Raw filed "${row.rawFiled}" uses ${row.dateFormat} rather than ISO YYYY-MM-DD.`,
    });
  }

  if (row.disposition === 'SUPERSEDED') {
    warnings.push({
      severity: 'warning',
      label: `Superseded by ${row.supersededBy}`,
      detail: row.dispositionReason,
    });
  }

  if (row.isRevisedNote) {
    const revPair = processed.revisionPairs.find((p) => p.revised.id === row.id);
    if (revPair) {
      warnings.push({
        severity: 'navy',
        label: `Revised Filing (Active)`,
        detail: `Supersedes ${revPair.original.id} (+${revPair.daysBetween} days): revenue ${formatInr(revPair.revenueDeltaInr, 'lakhs')}, profit ${formatInr(revPair.profitDeltaInr, 'lakhs')}.`,
      });
    }
  }

  for (const anom of processed.detectedAnomalies) {
    if (anom.affectedIndices?.includes(row.arrayIndex)) {
      if (anom.code === 'TEMPORAL_LOAN_INVERSION' && row.form === 'Loan repaid') {
        warnings.push({
          severity: 'critical',
          label: 'Loan Date Inversion (-204d)',
          detail: anom.summary,
        });
      } else if (anom.code === 'SUSPECTED_UNIT_MISMATCH') {
        warnings.push({
          severity: 'critical',
          label: 'Verify Scale Change (-98.60%)',
          detail: anom.summary,
        });
      }
    }
  }

  const delayWarn = processed.warnings.find(
    (w) => w.code === 'DELAYED_ACCOUNTS_FILING' && w.citations?.includes(row.id)
  );
  if (delayWarn) {
    warnings.push({
      severity: 'warning',
      label: 'Delayed Statutory Filing',
      detail: delayWarn.message,
    });
  }

  if (row.outOfChronoOrderInArray && row.form !== 'Loan repaid') {
    warnings.push({
      severity: 'warning',
      label: 'Out-of-Order Source Array Index',
      detail: `Appears at filings[${row.arrayIndex}] after an earlier entry with a later filing date.`,
    });
  }

  if (row.hasRecordError && row.recordIssues?.length) {
    row.recordIssues.forEach((issue) => {
      warnings.push({
        severity: 'critical',
        label: issue.code.replace(/_/g, ' '),
        detail: issue.message,
      });
    });
  }

  if (row.accounts && row.accounts.profitInr !== null && row.accounts.profitInr < 0) {
    warnings.push({
      severity: 'negative',
      label: 'Negative Profit (Net Loss)',
      detail: `Normalized profit is ${formatExactInr(row.accounts.profitInr)} (${row.accounts.marginPct !== null ? `${row.accounts.marginPct.toFixed(2)}%` : 'N/A'} margin).`,
    });
  }

  return warnings;
}

/**
 * Builds transparent calculation & interpretation details for a raw filing row
 * so every displayed financial figure traces cleanly to its source filing.
 */
function buildNormalizedInterpretation(row, processed, unitMode) {
  const { raw, accounts } = row;

  if (accounts) {
    if (accounts.isIncomplete) {
      return {
        keyInformation: `Incomplete Accounts (${accounts.conversionErrors.join('; ')})`,
        fields: [
          { label: 'Raw Unit', value: String(accounts.rawUnit) },
          { label: 'Raw Revenue / Profit', value: `${String(accounts.rawRevenue)} / ${String(accounts.rawProfit)}` },
          { label: 'Normalized INR', value: 'Null — skipped conversion (never defaulted to 0)' },
        ],
      };
    }
    const mult = UNIT_MULTIPLIERS[accounts.rawUnit];
    const multStr = mult.toLocaleString('en-IN');
    const marginTxt = accounts.marginPct !== null ? `${accounts.marginPct.toFixed(2)}%` : 'N/A';
    return {
      keyInformation: `Rev ${formatInr(accounts.revenueInr, unitMode)} · Prof ${formatInr(accounts.profitInr, unitMode)} (${marginTxt})`,
      fields: [
        {
          label: 'Source Multiplier',
          value: `1 ${accounts.rawUnit} = ₹${multStr}`,
        },
        {
          label: 'Normalized Revenue (INR)',
          value: `${raw.revenue} × ₹${multStr} = ${formatExactInr(accounts.revenueInr)} (${formatInr(accounts.revenueInr, 'auto')})`,
        },
        {
          label: 'Normalized Profit / Loss (INR)',
          value: `${raw.profit} × ₹${multStr} = ${formatExactInr(accounts.profitInr)} (${formatInr(accounts.profitInr, 'auto')})`,
        },
        {
          label: 'Calculated Net Margin',
          value: marginTxt,
        },
      ],
    };
  }

  if (row.form === 'Incorporation') {
    const dirs = Array.isArray(raw.directors) ? raw.directors.join(', ') : 'Not recorded';
    return {
      keyInformation: `Capital ${formatInr(raw.capital_inr, unitMode)} · Directors: ${dirs}`,
      fields: [
        { label: 'Initial Capital (INR)', value: `${formatExactInr(raw.capital_inr)} (${formatInr(raw.capital_inr, 'lakhs')})` },
        { label: 'Initial Directors', value: dirs },
        { label: 'Derived Indian FY', value: row.effectiveFy ? `FY ${row.effectiveFy} (declared null)` : 'Unavailable' },
      ],
    };
  }

  if (row.form === 'Annual return') {
    return {
      keyInformation: `Shareholders: ${raw.shareholders ?? '—'}`,
      fields: [
        { label: 'Reported Shareholders', value: `${raw.shareholders ?? '—'} shareholders` },
        { label: 'Financial Year', value: row.declaredFy ? `FY ${row.declaredFy}` : 'Unavailable' },
      ],
    };
  }

  if (row.form === 'Share allotment') {
    const hasNumbers = typeof raw.shares === 'number' && raw.shares > 0 && typeof raw.raised_inr === 'number';
    const impliedPrice = hasNumbers ? raw.raised_inr / raw.shares : null;
    return {
      keyInformation: `${typeof raw.shares === 'number' ? raw.shares.toLocaleString('en-IN') : '—'} shares · Raised ${formatInr(raw.raised_inr, unitMode)}`,
      fields: [
        { label: 'Shares Allotted', value: typeof raw.shares === 'number' ? raw.shares.toLocaleString('en-IN') : 'Missing' },
        { label: 'Capital Raised (INR)', value: `${formatExactInr(raw.raised_inr)} (${formatInr(raw.raised_inr, 'lakhs')})` },
        { label: 'Calculated Issue Price', value: impliedPrice !== null ? `₹${impliedPrice.toLocaleString('en-IN')}/share` : 'Unavailable' },
        { label: 'Derived Indian FY', value: row.effectiveFy ? `FY ${row.effectiveFy} (declared null)` : 'Unavailable' },
      ],
    };
  }

  if (row.form === 'Loan registered' || row.form === 'Loan repaid') {
    const isRepaid = row.form === 'Loan repaid';
    return {
      keyInformation: `${raw.lender ?? 'Unknown'} · ${formatInr(raw.amount_inr, unitMode)}`,
      fields: [
        { label: 'Lender', value: raw.lender ?? 'Missing' },
        { label: 'Loan Principal (INR)', value: `${formatExactInr(raw.amount_inr)} (${formatInr(raw.amount_inr, 'crores')})` },
        { label: 'Derived Indian FY', value: row.effectiveFy ? `FY ${row.effectiveFy} (declared null)` : 'Unavailable' },
        ...(isRepaid
          ? [
              {
                label: 'Chronology Check',
                value: processed.detectedAnomalies.find((a) => a.code === 'TEMPORAL_LOAN_INVERSION')?.title ?? 'Verified',
              },
            ]
          : []),
      ],
    };
  }

  if (row.form === 'Director left' || row.form === 'Director joined') {
    return {
      keyInformation: `${row.form === 'Director left' ? 'Exited' : 'Appointed'}: ${raw.name}`,
      fields: [
        { label: 'Director Name', value: raw.name },
        { label: 'Governance Action', value: row.form },
        { label: 'Derived Indian FY', value: `FY ${row.effectiveFy} (declared null)` },
      ],
    };
  }

  return {
    keyInformation: row.form,
    fields: [],
  };
}

/**
 * Enriches all 19 raw filings for the Filing Explorer table without omitting or altering originals.
 *
 * @param {ReturnType<import('../services/filingService.js').processFilingsDataset>} processed
 * @param {'auto'|'crores'|'lakhs'|'exact'} unitMode
 */
export function buildExplorerRows(processed, unitMode = 'auto') {
  return processed.rawRecords.map((row) => {
    const warnings = collectRowWarnings(row, processed);
    const interpretation = buildNormalizedInterpretation(row, processed, unitMode);

    let processingStatusLabel = 'Canonical Active';
    let processingStatusTone = 'positive';

    if (row.disposition === 'DUPLICATE_EXCLUDED') {
      processingStatusLabel = 'Duplicate Excluded';
      processingStatusTone = 'critical';
    } else if (row.disposition === 'INCOMPLETE_EXCLUDED') {
      processingStatusLabel = 'Incomplete (Excluded)';
      processingStatusTone = 'critical';
    } else if (row.disposition === 'SUPERSEDED') {
      processingStatusLabel = `Superseded (${row.supersededBy})`;
      processingStatusTone = 'warning';
    } else if (row.isRevisedNote) {
      processingStatusLabel = 'Revised (Active)';
      processingStatusTone = 'navy';
    } else if (row.duplicateIndices.length > 1) {
      processingStatusLabel = 'Canonical (Dedup Kept)';
      processingStatusTone = 'warning';
    }

    return {
      rowKey: `${row.id}-${row.arrayIndex}`,
      arrayIndex: row.arrayIndex,
      id: row.id,
      form: row.form,
      rawFiled: row.rawFiled,
      filedIso: row.filedIso,
      displayDate: formatDisplayDate(row.filedIso),
      filedTimestampMs: row.filedTimestampMs,
      dateFormat: row.dateFormat,
      isNonIsoDate: row.isNonIsoDate,
      declaredFy: row.declaredFy,
      effectiveFy: row.effectiveFy,
      fyDisplay: row.declaredFy
        ? `FY ${row.declaredFy}`
        : row.effectiveFy
          ? `FY ${row.effectiveFy} (Derived)`
          : 'Unavailable',
      disposition: row.disposition,
      processingStatusLabel,
      processingStatusTone,
      isDuplicateRelated: row.disposition === 'DUPLICATE_EXCLUDED' || row.duplicateIndices.length > 1,
      isRevisionRelated: row.disposition === 'SUPERSEDED' || row.isRevisedNote,
      warnings,
      hasAnomalies: row.hasRecordError || warnings.some((w) => w.severity === 'critical' || w.severity === 'warning'),
      keyInformation: interpretation.keyInformation,
      normalizedFields: interpretation.fields,
      raw: row.raw,
    };
  });
}

/**
 * Filters and sorts Filing Explorer rows by ID search, filing type search/filter,
 * financial year, disposition/anomaly category, and filing date sort order.
 */
export function filterAndSortExplorerRows(
  rows,
  { idSearch, typeSearch, fyFilter, statusFilter, sortMode }
) {
  const idQ = (idSearch || '').trim().toLowerCase();
  const typeQ = (typeSearch || '').trim().toLowerCase();

  const filtered = rows.filter((row) => {
    if (idQ && !row.id.toLowerCase().includes(idQ)) return false;
    if (typeQ && !row.form.toLowerCase().includes(typeQ)) return false;
    if (fyFilter !== 'ALL' && row.effectiveFy !== fyFilter && row.declaredFy !== fyFilter) {
      return false;
    }
    if (statusFilter === 'DUPLICATES' && !row.isDuplicateRelated) return false;
    if (statusFilter === 'REVISED' && !row.isRevisionRelated) return false;
    if (statusFilter === 'ANOMALIES' && !row.hasAnomalies) return false;
    return true;
  });

  const sorted = [...filtered];
  if (sortMode === 'date_asc') {
    sorted.sort((a, b) => {
      if (a.filedTimestampMs === null && b.filedTimestampMs === null) {
        return a.arrayIndex - b.arrayIndex;
      }
      if (a.filedTimestampMs === null) return 1;
      if (b.filedTimestampMs === null) return -1;
      return a.filedTimestampMs !== b.filedTimestampMs
        ? a.filedTimestampMs - b.filedTimestampMs
        : a.arrayIndex - b.arrayIndex;
    });
  } else if (sortMode === 'date_desc') {
    sorted.sort((a, b) => {
      if (a.filedTimestampMs === null && b.filedTimestampMs === null) {
        return b.arrayIndex - a.arrayIndex;
      }
      if (a.filedTimestampMs === null) return 1;
      if (b.filedTimestampMs === null) return -1;
      return a.filedTimestampMs !== b.filedTimestampMs
        ? b.filedTimestampMs - a.filedTimestampMs
        : b.arrayIndex - a.arrayIndex;
    });
  } else {
    sorted.sort((a, b) => a.arrayIndex - b.arrayIndex);
  }
  return sorted;
}
