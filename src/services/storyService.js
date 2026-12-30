import { diffDays, formatDisplayDate, fyStartYear } from '../utils/dateUtils.js';
import {
  calculateCagrPct,
  calculatePeriodChange,
  formatInr,
  formatPercent,
  isValidFiniteNumber,
} from '../utils/financialUtils.js';

export const EPISTEMIC_CATEGORIES = Object.freeze([
  'Verified Fact',
  'Calculated Trend',
  'Possible Explanation',
  'Needs Manual Verification',
]);

function ref(filingId, financialYear) {
  return { filingId, financialYear };
}

function uniqueIds(list) {
  return [...new Set(list.filter(Boolean))];
}

/**
 * Safely builds the Company Story even when filings[] is empty, lacks Accounts,
 * or contains incomplete/malformed individual records.
 *
 * @param {ReturnType<import('./filingService.js').processFilingsDataset>} processed
 * @param {ReturnType<import('./auditService.js').runForensicAudit>} audit
 */
export function buildCompanyStory(processed, audit) {
  const fyMap = new Map(processed.annualFinancialRecords.map((f) => [f.financialYear, f]));
  const reportedFys = processed.annualFinancialRecords.filter((f) => f.status === 'REPORTED');

  const inc = processed.uniqueFilings.find((f) => f.form === 'Incorporation');
  const allot = processed.uniqueFilings.find((f) => f.form === 'Share allotment');
  const loanReg = processed.uniqueFilings.find((f) => f.form === 'Loan registered');
  const loanRepaid = processed.uniqueFilings.find((f) => f.form === 'Loan repaid');
  const dirLeft = processed.uniqueFilings.find((f) => f.form === 'Director left');
  const dirJoined = processed.uniqueFilings.find((f) => f.form === 'Director joined');
  const rev21 = processed.revisionPairs[0] ?? null;
  const dupGroup = processed.duplicateGroups[0] ?? null;

  // Reconstruct board history safely
  const initialDirectors = Array.isArray(inc?.raw?.directors) ? inc.raw.directors : [];
  const activeDirectorsSet = new Set(initialDirectors);
  const boardChanges = [];

  for (const f of processed.chronologicalFilings) {
    if (f.form === 'Director left' && f.raw?.name) {
      activeDirectorsSet.delete(f.raw.name);
      boardChanges.push({ id: f.id, dateIso: f.filedIso, action: 'LEFT', name: f.raw.name });
    } else if (f.form === 'Director joined' && f.raw?.name) {
      activeDirectorsSet.add(f.raw.name);
      boardChanges.push({ id: f.id, dateIso: f.filedIso, action: 'JOINED', name: f.raw.name });
    }
  }

  const initialCapitalInr = isValidFiniteNumber(inc?.raw?.capital_inr) ? inc.raw.capital_inr : null;
  const raisedEquityInr = isValidFiniteNumber(allot?.raw?.raised_inr) ? allot.raw.raised_inr : null;
  const totalRecordedEquityInr =
    initialCapitalInr !== null || raisedEquityInr !== null
      ? (initialCapitalInr ?? 0) + (raisedEquityInr ?? 0)
      : null;

  const annualReturns = processed.annualFinancialRecords
    .filter((f) => f.annualReturnFiling && isValidFiniteNumber(f.shareholders))
    .map((f) => ({
      financialYear: f.financialYear,
      filingId: f.annualReturnFiling.id,
      filedIso: f.annualReturnFiling.filedIso,
      shareholders: f.shareholders,
    }));

  const earliestAr = annualReturns[0] ?? null;
  const secondAr = annualReturns[1] ?? null;
  const latestAr = annualReturns[annualReturns.length - 1] ?? null;

  const loanDateGapDays =
    loanReg?.filedIso && loanRepaid?.filedIso
      ? diffDays(loanReg.filedIso, loanRepaid.filedIso)
      : null;

  const loanSummary = {
    registered: loanReg
      ? {
          id: loanReg.id,
          filedIso: loanReg.filedIso ?? loanReg.rawFiled,
          lender: loanReg.raw?.lender ?? 'Unknown Lender',
          amountInr: isValidFiniteNumber(loanReg.raw?.amount_inr) ? loanReg.raw.amount_inr : null,
        }
      : null,
    repaid: loanRepaid
      ? {
          id: loanRepaid.id,
          filedIso: loanRepaid.filedIso ?? loanRepaid.rawFiled,
          lender: loanRepaid.raw?.lender ?? 'Unknown Lender',
          amountInr: isValidFiniteNumber(loanRepaid.raw?.amount_inr) ? loanRepaid.raw.amount_inr : null,
        }
      : null,
    dateGapDays: loanDateGapDays,
    status: loanDateGapDays !== null && loanDateGapDays < 0 ? 'INDETERMINATE_DATE_CONFLICT' : loanReg ? 'VERIFIED' : 'NONE',
    statusLabel:
      loanDateGapDays !== null && loanDateGapDays < 0
        ? 'Indeterminate (Temporal Conflict)'
        : loanReg
          ? loanRepaid
            ? 'Repaid'
            : 'Registered'
          : 'No Loan Filings',
  };

  const latestFy = reportedFys[reportedFys.length - 1] ?? null;
  const prevReportedFy = reportedFys.length >= 2 ? reportedFys[reportedFys.length - 2] : null;
  const prevCleanFy =
    prevReportedFy?.isSuspectedUnitAnomaly && reportedFys.length >= 3
      ? reportedFys[reportedFys.length - 3]
      : prevReportedFy;

  const firstReportedFy = reportedFys[0] ?? null;
  const firstFullFy = reportedFys[1] ?? reportedFys[0] ?? null;
  const cagrSpanYears =
    firstFullFy && latestFy && firstFullFy !== latestFy
      ? fyStartYear(latestFy.financialYear) - fyStartYear(firstFullFy.financialYear)
      : null;
  const sevenYearCagrPct =
    firstFullFy && latestFy && cagrSpanYears
      ? calculateCagrPct(firstFullFy.revenueInr, latestFy.revenueInr, cagrSpanYears)
      : null;

  const cleanBridgeChange =
    latestFy && prevCleanFy && prevCleanFy !== prevReportedFy
      ? calculatePeriodChange(latestFy.revenueInr, prevCleanFy.revenueInr)
      : null;
  const cleanBridgeSpanYears =
    latestFy && prevCleanFy
      ? fyStartYear(latestFy.financialYear) - fyStartYear(prevCleanFy.financialYear)
      : null;
  const cleanBridgeCagrPct =
    latestFy && prevCleanFy && cleanBridgeSpanYears > 1
      ? calculateCagrPct(prevCleanFy.revenueInr, latestFy.revenueInr, cleanBridgeSpanYears)
      : null;

  const fy16 = fyMap.get('2016-17');
  const fy17 = fyMap.get('2017-18');
  const fy18 = fyMap.get('2018-19');
  const fy19 = fyMap.get('2019-20');
  const fy21 = fyMap.get('2021-22');
  const fy22 = fyMap.get('2022-23');
  const fy23 = fyMap.get('2023-24');

  const twoYearRecoveryChange =
    fy19 && fy21 ? calculatePeriodChange(fy21.revenueInr, fy19.revenueInr) : null;

  const identityOverview = processed.hasAnyFilings
    ? `${processed.company} ${inc ? `was incorporated on ${formatDisplayDate(inc.filedIso)} with ${formatInr(initialCapitalInr, 'auto')} initial capital and ${initialDirectors.length} founding directors (${initialDirectors.join(', ')})` : 'has no Incorporation filing recorded'}. Across ${processed.processingStatistics.expectedFinancialYears} fiscal years (${processed.annualFinancialRecords[0]?.financialYear ?? 'N/A'} to ${processed.annualFinancialRecords[processed.annualFinancialRecords.length - 1]?.financialYear ?? 'N/A'}), filings document ${processed.processingStatistics.reportedFinancialYears} complete Accounts years, ${annualReturns.length} Annual returns, ${allot ? '1 equity share allotment' : '0 share allotments'}, ${boardChanges.length > 0 ? 'board transitions' : 'no board changes'}, and ${loanReg ? 'loan filings' : 'no loan filings'}.`
    : `${processed.company} currently has 0 filing records in the uploaded dataset. No assumptions or zero-filled financial metrics have been generated.`;

  const lossFys = reportedFys.filter((f) => f.isNegativeProfit);
  const profitableFys = reportedFys.filter((f) => f.profitInr > 0);
  const lastThreePositiveMargins =
    reportedFys.length >= 3 &&
    reportedFys.slice(-3).every((f) => f.marginPct !== null && f.marginPct > 0);

  // Empty-safe concise summary
  const businessSummary = !processed.hasAnyFilings
    ? {
        overviewParagraph: 'No filings exist in the dataset to generate an operating summary.',
        caveatNote: 'Upload or load a valid dataset with corporate filings to inspect company history.',
        citations: [],
      }
    : reportedFys.length === 0
      ? {
          overviewParagraph: `${processed.company} contains ${processed.rawCount} raw filing(s), but zero complete Accounts filings with valid INR figures.`,
          caveatNote: `${processed.processingStatistics.invalidOrIncompleteRecordsCount} incomplete or invalid record(s) were isolated without coercing missing fields to zero.`,
          citations: processed.uniqueFilings.map((f) => f.id).slice(0, 6),
        }
      : {
          overviewParagraph: `Starting with ${formatInr(firstReportedFy?.revenueInr, 'auto')} revenue and ${formatInr(firstReportedFy?.profitInr, 'auto')} profit/loss in FY ${firstReportedFy?.financialYear} [${firstReportedFy?.filingId}], ${latestFy ? `latest reported FY ${latestFy.financialYear} reached ${formatInr(latestFy.revenueInr, 'auto')} revenue and ${formatInr(latestFy.profitInr, 'auto')} profit [${latestFy.filingId}]` : 'latest figures are unavailable'}.${fy19 ? ` FY ${fy19.financialYear} recorded ${formatInr(fy19.profitInr, 'auto')} [${fy19.filingId}].` : ''}${rev21 ? ` Restated FY ${rev21.financialYear} revenue stood at ${formatInr(rev21.revised.accounts.revenueInr, 'auto')} [${rev21.revised.id}].` : ''}`,
          caveatNote: `Key verification items: ${processed.processingStatistics.anomaliesCount} detected anomaly/completeness flags${dupGroup ? ` (duplicate ${dupGroup.id})` : ''}${processed.missingAccountsFys.length ? `, missing FY ${processed.missingAccountsFys.join(', ')} Accounts` : ''}${loanDateGapDays !== null && loanDateGapDays < 0 ? `, ${Math.abs(loanDateGapDays)}-day inverted loan repayment date [${loanReg?.id}, ${loanRepaid?.id}]` : ''}${fy23?.isSuspectedUnitAnomaly ? `, and FY ${fy23.financialYear} decline [${fy23.filingId}]` : ''}.`,
          citations: uniqueIds([
            inc?.id,
            firstReportedFy?.filingId,
            allot?.id,
            fy19?.filingId,
            dirLeft?.id,
            dirJoined?.id,
            rev21?.revised.id,
            fy23?.filingId,
            latestFy?.filingId,
          ]),
        };

  // Safe Intelligent Story builder (handles full Tarangini dataset & partial/empty edge datasets)
  const buildFullSections = () => {
    const sections = [];

    if (inc || earliestAr) {
      sections.push({
        id: 'ST_1_BEGINNINGS',
        number: '01',
        title: 'Company Beginnings',
        statements: [
          ...(inc
            ? [
                {
                  epistemicCategory: 'Verified Fact',
                  text: `${processed.company} was incorporated on ${formatDisplayDate(inc.filedIso)} with ${formatInr(initialCapitalInr, 'exact')} initial capital and founding directors: ${initialDirectors.join(' and ') || 'not recorded'}.`,
                  references: [ref(inc.id, inc.effectiveFy)],
                },
              ]
            : []),
          ...(earliestAr
            ? [
                {
                  epistemicCategory: 'Verified Fact',
                  text: `The initial Annual return documented ${earliestAr.shareholders} shareholders.`,
                  references: [ref(earliestAr.filingId, earliestAr.financialYear)],
                },
              ]
            : []),
        ],
      });
    }

    if (fy16 || fy17) {
      sections.push({
        id: 'ST_2_EARLY_PERFORMANCE',
        number: '02',
        title: 'Early Financial Performance',
        statements: [
          {
            epistemicCategory: 'Verified Fact',
            text: `${fy16?.status === 'REPORTED' ? `In FY ${fy16.financialYear}, reported revenue was ${formatInr(fy16.revenueInr, 'lakhs')} with a net ${fy16.isNegativeProfit ? 'loss' : 'profit'} of ${formatInr(fy16.profitInr, 'lakhs')}.` : ''}${fy17?.status === 'REPORTED' ? ` In FY ${fy17.financialYear}, reported revenue was ${formatInr(fy17.revenueInr, 'lakhs')} with a net ${fy17.isNegativeProfit ? 'loss' : 'profit'} of ${formatInr(fy17.profitInr, 'lakhs')}.` : ''}`.trim(),
            references: [
              ...(fy16?.filingId ? [ref(fy16.filingId, fy16.financialYear)] : []),
              ...(fy17?.filingId ? [ref(fy17.filingId, fy17.financialYear)] : []),
            ],
          },
          ...(fy16?.status === 'REPORTED' && fy17?.status === 'REPORTED'
            ? [
                {
                  epistemicCategory: 'Calculated Trend',
                  text: `Reported revenue grew ${formatPercent(fy17.yoyRevenuePct)} from FY ${fy16.financialYear} to FY ${fy17.financialYear}, while net profit margin moved from ${fy16.marginPct?.toFixed(2)}% to ${formatPercent(fy17.marginPct)}.`,
                  references: [ref(fy16.filingId, fy16.financialYear), ref(fy17.filingId, fy17.financialYear)],
                },
                {
                  epistemicCategory: 'Possible Explanation',
                  text: `Because incorporation took place on ${inc ? formatDisplayDate(inc.filedIso) : 'Unknown'} (over three months into FY ${fy16.financialYear}), FY ${fy16.financialYear} reflects a shorter initial period than the full 12-month FY ${fy17.financialYear}; specific operating reasons are not recorded.`,
                  references: [
                    ...(inc ? [ref(inc.id, inc.effectiveFy)] : []),
                    ref(fy16.filingId, fy16.financialYear),
                  ],
                },
              ]
            : []),
        ],
      });
    }

    if (fy18 || fy19 || fy21 || fy22) {
      sections.push({
        id: 'ST_3_REV_PROFIT_CHANGES',
        number: '03',
        title: 'Revenue & Profitability Changes',
        statements: [
          ...(fy18?.status === 'REPORTED' || fy19?.status === 'REPORTED'
            ? [
                {
                  epistemicCategory: 'Verified Fact',
                  text: `${fy18?.status === 'REPORTED' ? `FY ${fy18.financialYear} reported ${formatInr(fy18.revenueInr, 'crores')} revenue and ${formatInr(fy18.profitInr, 'lakhs')} profit` : ''}${fy19?.status === 'REPORTED' ? `, while FY ${fy19.financialYear} reported ${formatInr(fy19.revenueInr, 'crores')} revenue and a ${formatInr(fy19.profitInr, 'lakhs')} net loss (filed late on ${formatDisplayDate(fy19.filedIso)}).` : '.'}`,
                  references: [
                    ...(fy18?.filingId ? [ref(fy18.filingId, fy18.financialYear)] : []),
                    ...(fy19?.filingId ? [ref(fy19.filingId, fy19.financialYear)] : []),
                  ],
                },
              ]
            : []),
          ...(rev21 && fy21?.status === 'REPORTED'
            ? [
                {
                  epistemicCategory: 'Verified Fact',
                  text: `For FY ${fy21.financialYear}, Accounts were initially filed at ${formatInr(rev21.original.accounts.revenueInr, 'crores')} revenue and ${formatInr(rev21.original.accounts.profitInr, 'lakhs')} profit, then revised ${rev21.daysBetween ?? '?'} days later to ${formatInr(fy21.revenueInr, 'crores')} revenue and ${formatInr(fy21.profitInr, 'lakhs')} profit.${fy22?.status === 'REPORTED' ? ` FY ${fy22.financialYear} reported ${formatInr(fy22.revenueInr, 'crores')} revenue and ${formatInr(fy22.profitInr, 'lakhs')} profit.` : ''}`,
                  references: [
                    ref(rev21.original.id, fy21.financialYear),
                    ref(rev21.revised.id, fy21.financialYear),
                    ...(fy22?.filingId ? [ref(fy22.filingId, fy22.financialYear)] : []),
                  ],
                },
              ]
            : []),
          ...(twoYearRecoveryChange && fy19?.filingId && fy21?.filingId
            ? [
                {
                  epistemicCategory: 'Calculated Trend',
                  text: `Using revised ${rev21?.revised.id ?? fy21.filingId}, revenue rose ${formatPercent(twoYearRecoveryChange.pctChange)} over the two-year span from FY ${fy19.financialYear} to FY ${fy21.financialYear}${fy22?.yoyRevenuePct != null ? ` and ${formatPercent(fy22.yoyRevenuePct)} in FY ${fy22.financialYear}` : ''}. Causes of the FY ${fy19.financialYear} loss or subsequent revenue increase are not stated.`,
                  references: [
                    ref(fy19.filingId, fy19.financialYear),
                    ref(fy21.filingId, fy21.financialYear),
                    ...(fy22?.filingId ? [ref(fy22.filingId, fy22.financialYear)] : []),
                  ],
                },
              ]
            : []),
          ...(processed.missingAccountsFys.length > 0
            ? [
                {
                  epistemicCategory: 'Needs Manual Verification',
                  text: `No Accounts filing exists for FY ${processed.missingAccountsFys.join(', ')}, creating a missing-year gap where financials are strictly null.`,
                  references: [
                    ...(fy19?.filingId ? [ref(fy19.filingId, fy19.financialYear)] : []),
                    ...(rev21?.original.id ? [ref(rev21.original.id, fy21?.financialYear)] : []),
                  ],
                },
              ]
            : []),
        ],
      });
    }

    if (dirLeft || dirJoined) {
      sections.push({
        id: 'ST_4_DIRECTORS',
        number: '04',
        title: 'Director Changes',
        statements: [
          {
            epistemicCategory: 'Verified Fact',
            text: `On ${formatDisplayDate(dirLeft?.filedIso ?? dirJoined?.filedIso)}, ${dirLeft?.raw?.name ? `director ${dirLeft.raw.name} left the board` : ''}${dirLeft && dirJoined ? ' and ' : ''}${dirJoined?.raw?.name ? `${dirJoined.raw.name} joined the board` : ''}.`,
            references: [
              ...(dirLeft ? [ref(dirLeft.id, dirLeft.effectiveFy)] : []),
              ...(dirJoined ? [ref(dirJoined.id, dirJoined.effectiveFy)] : []),
            ],
          },
          {
            epistemicCategory: 'Calculated Trend',
            text: `The documented board currently stands at ${activeDirectorsSet.size} directors (${[...activeDirectorsSet].join(' and ') || 'none'}); reasons for changes and director roles are not recorded.`,
            references: [
              ...(inc ? [ref(inc.id, inc.effectiveFy)] : []),
              ...(dirLeft ? [ref(dirLeft.id, dirLeft.effectiveFy)] : []),
              ...(dirJoined ? [ref(dirJoined.id, dirJoined.effectiveFy)] : []),
            ],
          },
        ],
      });
    }

    if (allot || annualReturns.length > 0) {
      const allotPrice =
        allot && isValidFiniteNumber(allot.raw?.shares) && allot.raw.shares > 0 && isValidFiniteNumber(allot.raw?.raised_inr)
          ? (allot.raw.raised_inr / allot.raw.shares).toLocaleString('en-IN')
          : '—';
      sections.push({
        id: 'ST_5_CAPITAL_SHARES',
        number: '05',
        title: 'Capital & Share Allotment Activity',
        statements: [
          ...(allot
            ? [
                {
                  epistemicCategory: 'Verified Fact',
                  text: `On ${formatDisplayDate(allot.filedIso)}, the company allotted ${allot.raw?.shares?.toLocaleString('en-IN') ?? '—'} shares and raised ${formatInr(allot.raw?.raised_inr, 'lakhs')}.${annualReturns.length > 0 ? ` Documented shareholders stood at ${annualReturns.map((a) => `${a.shareholders} (FY ${a.financialYear})`).join(', ')}.` : ''}`,
                  references: [
                    ref(allot.id, allot.effectiveFy),
                    ...annualReturns.map((a) => ref(a.filingId, a.financialYear)),
                  ],
                },
                {
                  epistemicCategory: 'Calculated Trend',
                  text: `Recorded equity capital totals ${formatInr(totalRecordedEquityInr, 'lakhs')} (${formatInr(initialCapitalInr, 'lakhs')} initial + ${formatInr(raisedEquityInr, 'lakhs')} raised), at an implied allotment price of ₹${allotPrice} per share.`,
                  references: [
                    ...(inc ? [ref(inc.id, inc.effectiveFy)] : []),
                    ref(allot.id, allot.effectiveFy),
                  ],
                },
              ]
            : []),
          ...(processed.missingAnnualReturnFys.length > 0
            ? [
                {
                  epistemicCategory: 'Needs Manual Verification',
                  text: `Annual returns are missing for ${processed.missingAnnualReturnFys.length} of ${processed.processingStatistics.expectedFinancialYears} FYs and allottee names are omitted, so exact ownership transition timing requires checking the Register of Members.`,
                  references: [
                    ...(secondAr ? [ref(secondAr.filingId, secondAr.financialYear)] : []),
                    ...(allot ? [ref(allot.id, allot.effectiveFy)] : []),
                    ...(latestAr ? [ref(latestAr.filingId, latestAr.financialYear)] : []),
                  ],
                },
              ]
            : []),
        ],
      });
    }

    if (loanReg || loanRepaid) {
      sections.push({
        id: 'ST_6_LOAN_ACTIVITY',
        number: '06',
        title: 'Loan Activity',
        statements: [
          {
            epistemicCategory: 'Verified Fact',
            text: `${loanReg ? `A ${formatInr(loanReg.raw?.amount_inr, 'crores')} loan from ${loanReg.raw?.lender} carries registration date ${formatDisplayDate(loanReg.filedIso)}` : ''}${loanReg && loanRepaid ? ', while ' : ''}${loanRepaid ? `a ${formatInr(loanRepaid.raw?.amount_inr, 'crores')} repayment filing with ${loanRepaid.raw?.lender} carries date ${formatDisplayDate(loanRepaid.filedIso)}` : ''}.`,
            references: [
              ...(loanReg ? [ref(loanReg.id, loanReg.effectiveFy)] : []),
              ...(loanRepaid ? [ref(loanRepaid.id, loanRepaid.effectiveFy)] : []),
            ],
          },
          ...(loanDateGapDays !== null && loanDateGapDays < 0
            ? [
                {
                  epistemicCategory: 'Needs Manual Verification',
                  text: `The repayment date precedes the registration date by ${Math.abs(loanDateGapDays)} days (while filing ID ${loanRepaid?.id} sits sequentially between 2022 and 2023 IDs). Loan closure cannot be confirmed without verifying signed bank/RoC charge records.`,
                  references: [
                    ref(loanReg.id, loanReg.effectiveFy),
                    ref(loanRepaid.id, loanRepaid.effectiveFy),
                  ],
                },
              ]
            : []),
        ],
      });
    }

    if (latestFy) {
      sections.push({
        id: 'ST_7_LATEST_POSITION',
        number: '07',
        title: 'Latest Financial Position',
        statements: [
          {
            epistemicCategory: 'Verified Fact',
            text: `${fy23?.status === 'REPORTED' && fy23 !== latestFy ? `FY ${fy23.financialYear} reported ${formatInr(fy23.revenueInr, 'lakhs')} revenue and ${formatInr(fy23.profitInr, 'lakhs')} profit. ` : ''}FY ${latestFy.financialYear} reported ${formatInr(latestFy.revenueInr, 'crores')} revenue and ${formatInr(latestFy.profitInr, 'crores')} net profit.`,
            references: [
              ...(fy23?.filingId && fy23 !== latestFy ? [ref(fy23.filingId, fy23.financialYear)] : []),
              ref(latestFy.filingId, latestFy.financialYear),
            ],
          },
          {
            epistemicCategory: 'Calculated Trend',
            text: `FY ${latestFy.financialYear} net profit margin is ${latestFy.marginPct !== null ? `${latestFy.marginPct.toFixed(2)}%` : 'N/A'}, and cumulative reconciled revenue across all ${reportedFys.length} reported years is ${formatInr(processed.reconciliation.canonicalTotals.revenueInr, 'crores')} (${formatInr(processed.reconciliation.canonicalTotals.profitInr, 'crores')} net profit).`,
            references: [ref(latestFy.filingId, latestFy.financialYear)],
          },
          ...(fy23?.isSuspectedUnitAnomaly && fy22?.status === 'REPORTED'
            ? [
                {
                  epistemicCategory: 'Possible Explanation',
                  text: `FY ${fy23.financialYear} shows a ${formatPercent(fy23.yoyRevenuePct)} drop from FY ${fy22.financialYear} (${formatInr(fy22.revenueInr, 'crores')}) followed by a ${formatPercent(latestFy.yoyRevenuePct)} increase in FY ${latestFy.financialYear}, while net margin stayed at ${fy23.marginPct?.toFixed(2)}%. This could indicate either an unusual one-year revenue contraction or a unit-reporting discrepancy ("lakhs" vs. "crores"), which remains unverified.`,
                  references: [
                    ref(fy22.filingId, fy22.financialYear),
                    ref(fy23.filingId, fy23.financialYear),
                    ref(latestFy.filingId, latestFy.financialYear),
                  ],
                },
              ]
            : []),
        ],
      });
    }

    if (processed.detectedAnomalies.length > 0 || processed.datasetNote) {
      sections.push({
        id: 'ST_8_IRREGULARITIES',
        number: String(sections.length + 1).padStart(2, '0'),
        title: 'Important Irregularities & Data Limitations',
        statements: [
          ...(dupGroup || processed.datasetNote
            ? [
                {
                  epistemicCategory: 'Verified Fact',
                  text: `${dupGroup ? `Filing ${dupGroup.id} appears ${dupGroup.count} times in raw data with identical figures and different date strings (${dupGroup.rawDates.join(' vs. ')}). ` : ''}${processed.datasetNote ? `The source file also carries the note: "${processed.datasetNote}".` : ''}`.trim(),
                  references: [
                    ...(dupGroup ? [ref(dupGroup.id, fy18?.financialYear ?? null)] : []),
                    ...(inc ? [ref(inc.id, inc.effectiveFy)] : []),
                  ],
                },
              ]
            : []),
          ...(processed.reconciliation.preventedOverstatement.revenueInr !== 0
            ? [
                {
                  epistemicCategory: 'Calculated Trend',
                  text: `Deduplication and restatement resolution prevents ${formatInr(processed.reconciliation.preventedOverstatement.revenueInr, 'crores')} in cumulative revenue overstatement and ${formatInr(processed.reconciliation.preventedOverstatement.profitInr, 'lakhs')} in profit overstatement.`,
                  references: [
                    ...(dupGroup ? [ref(dupGroup.id, fy18?.financialYear ?? null)] : []),
                    ...(rev21 ? [ref(rev21.original.id, fy21?.financialYear), ref(rev21.revised.id, fy21?.financialYear)] : []),
                  ],
                },
              ]
            : []),
          {
            epistemicCategory: 'Needs Manual Verification',
            text: `Assets, liabilities, debt balances, cash flows, EBITDA, tax, share face value, and allottee names are absent from all filings. Overall financial solvency cannot be assessed without full audited financial statements.`,
            references: [
              ...(inc ? [ref(inc.id, inc.effectiveFy)] : []),
              ...(latestFy ? [ref(latestFy.filingId, latestFy.financialYear)] : []),
            ],
          },
        ],
      });
    }

    return sections;
  };

  const intelligentStory = !processed.hasAnyFilings
    ? {
        readingTimeLabel: 'Empty dataset',
        oneMinuteBrief: [
          {
            epistemicCategory: 'Needs Manual Verification',
            text: `No filing records were found for ${processed.company}. Load or upload corporate filings to generate an evidence-based story.`,
            references: [],
          },
        ],
        sections: [],
      }
    : {
        readingTimeLabel: '~1 min business owner brief',
        oneMinuteBrief: [
          {
            epistemicCategory: 'Verified Fact',
            text: `${processed.company} ${inc ? `was incorporated on ${formatDisplayDate(inc.filedIso)} with ${formatInr(initialCapitalInr, 'lakhs')} capital` : `has ${processed.uniqueCount} unique filing(s)`}${allot ? `, allotted shares raising ${formatInr(raisedEquityInr, 'lakhs')}` : ''}${dirLeft && dirJoined ? `, and transitioned its board from ${dirLeft.raw.name} to ${dirJoined.raw.name}` : ''}.`,
            references: [
              ...(inc ? [ref(inc.id, inc.effectiveFy)] : []),
              ...(allot ? [ref(allot.id, allot.effectiveFy)] : []),
              ...(dirLeft ? [ref(dirLeft.id, dirLeft.effectiveFy)] : []),
              ...(dirJoined ? [ref(dirJoined.id, dirJoined.effectiveFy)] : []),
            ],
          },
          ...(reportedFys.length > 0 && latestFy
            ? [
                {
                  epistemicCategory: 'Calculated Trend',
                  text: `Across ${reportedFys.length} reported financial years, revenue reached ${formatInr(latestFy.revenueInr, 'crores')} (${formatInr(latestFy.profitInr, 'crores')} net profit; ${latestFy.marginPct !== null ? `${latestFy.marginPct.toFixed(2)}%` : 'N/A'} margin) in FY ${latestFy.financialYear}${sevenYearCagrPct !== null ? `—a ${sevenYearCagrPct.toFixed(2)}% compound annual growth rate from FY ${firstFullFy?.financialYear}` : ''}.`,
                  references: [
                    ...(firstFullFy && firstFullFy !== latestFy
                      ? [ref(firstFullFy.filingId, firstFullFy.financialYear)]
                      : []),
                    ref(latestFy.filingId, latestFy.financialYear),
                  ],
                },
              ]
            : []),
          {
            epistemicCategory: 'Needs Manual Verification',
            text: `${processed.detectedAnomalies.length} data-quality/verification flag(s) detected${processed.missingAccountsFys.length ? ` (including missing FY ${processed.missingAccountsFys.join(', ')} Accounts)` : ''}${loanDateGapDays !== null && loanDateGapDays < 0 ? `, ${Math.abs(loanDateGapDays)}-day loan date inversion` : ''}${fy23?.isSuspectedUnitAnomaly ? `, and FY ${fy23.financialYear} ${formatInr(fy23.revenueInr, 'lakhs')} decline` : ''}.`,
            references: [
              ...(loanReg ? [ref(loanReg.id, loanReg.effectiveFy)] : []),
              ...(loanRepaid ? [ref(loanRepaid.id, loanRepaid.effectiveFy)] : []),
              ...(fy23?.isSuspectedUnitAnomaly ? [ref(fy23.filingId, fy23.financialYear)] : []),
            ],
          },
        ],
        sections: buildFullSections(),
      };

  // Important Highlights (guarded safely for partial/empty datasets)
  const highlights = [
    {
      id: 'HL_DIRECTORS',
      category: 'Director Changes',
      epistemicType: 'Reported',
      title:
        dirLeft && dirJoined
          ? `${dirLeft.raw?.name} → ${dirJoined.raw?.name}`
          : initialDirectors.length > 0
            ? initialDirectors.join(' & ')
            : 'No Director Filings',
      metric: `${activeDirectorsSet.size} Active Directors`,
      detail:
        boardChanges.length > 0
          ? `Founded by ${initialDirectors.join(' & ') || 'N/A'} (${inc?.filedIso ?? '—'}). On ${dirLeft?.filedIso ?? dirJoined?.filedIso}, ${dirLeft?.raw?.name ?? ''} left and ${dirJoined?.raw?.name ?? ''} joined; documented board is now ${[...activeDirectorsSet].join(' & ')}.`
          : initialDirectors.length > 0
            ? `Documented founding directors: ${initialDirectors.join(' & ')}.`
            : 'No director records present in dataset.',
      citations: [inc?.id, dirLeft?.id, dirJoined?.id].filter(Boolean),
    },
    {
      id: 'HL_SHARE_ALLOTMENT',
      category: 'Share Allotment',
      epistemicType: 'Reported + Calculated',
      title: allot
        ? `${allot.raw?.shares?.toLocaleString('en-IN') ?? '—'} Shares Allotted (${formatInr(allot.raw?.raised_inr, 'auto')})`
        : 'No Share Allotments Recorded',
      metric:
        allot && isValidFiniteNumber(allot.raw?.shares) && allot.raw.shares > 0
          ? `Implied ₹${(allot.raw.raised_inr / allot.raw.shares).toLocaleString('en-IN')}/share`
          : `Initial Capital: ${formatInr(initialCapitalInr, 'auto')}`,
      detail: allot
        ? `Issued on ${allot.filedIso ?? allot.rawFiled} [${allot.id}], lifting cumulative recorded equity capital from ${formatInr(initialCapitalInr, 'auto')} to ${formatInr(totalRecordedEquityInr, 'auto')}.`
        : 'No post-incorporation share allotments recorded.',
      citations: [inc?.id, allot?.id].filter(Boolean),
    },
    {
      id: 'HL_SHAREHOLDERS',
      category: 'Shareholder Changes',
      epistemicType: 'Reported + Gap',
      title:
        earliestAr && latestAr
          ? `${earliestAr.shareholders} → ${latestAr.shareholders} Shareholders`
          : 'Shareholder Data Unavailable',
      metric: `${processed.missingAnnualReturnFys.length} of ${processed.processingStatistics.expectedFinancialYears} ARs Missing`,
      detail:
        annualReturns.length > 0
          ? `Confirmed checkpoints: ${annualReturns.map((a) => `${a.shareholders} in FY ${a.financialYear} [${a.filingId}]`).join(', ')}. Missing years are not interpolated.`
          : 'No valid Annual return filings found.',
      citations: annualReturns.map((a) => a.filingId),
    },
    {
      id: 'HL_LOAN_ACTIVITY',
      category: 'Loan Activity',
      epistemicType: loanDateGapDays !== null && loanDateGapDays < 0 ? 'Reported (Conflicted)' : 'Reported',
      title: loanReg
        ? `${formatInr(loanReg.raw?.amount_inr, 'auto')} (${loanReg.raw?.lender})`
        : 'No Loan Filings Recorded',
      metric: loanSummary.statusLabel,
      detail: loanReg
        ? `Registered ${loanReg.filedIso ?? loanReg.rawFiled} [${loanReg.id}]${loanRepaid ? `; repayment [${loanRepaid.id}] carries date ${loanRepaid.filedIso ?? loanRepaid.rawFiled}` : ''}.`
        : 'No loan registration or repayment filings present.',
      citations: [loanReg?.id, loanRepaid?.id].filter(Boolean),
    },
    {
      id: 'HL_ANNUAL_FILINGS',
      category: 'Important Annual Filings',
      epistemicType: 'Reported + Reconciled',
      title: `${processed.processingStatistics.reportedFinancialYears} Reported FYs · ${processed.processingStatistics.revisedAccountsSuperseded} Revised · ${processed.processingStatistics.missingFinancialYearsCount} Missing`,
      metric: `Saved ${formatInr(processed.reconciliation.preventedOverstatement.revenueInr, 'auto')} Overstatement`,
      detail: `Reconciled ${processed.processingStatistics.duplicateRecordsCollapsed} duplicate(s), ${processed.processingStatistics.revisedAccountsSuperseded} revision(s), ${processed.processingStatistics.invalidOrIncompleteRecordsCount} incomplete row(s), and ${processed.processingStatistics.missingFinancialYearsCount} missing FY gap(s).`,
      citations: uniqueIds([dupGroup?.id, rev21?.original.id, rev21?.revised.id, fy23?.filingId]),
    },
  ];

  const financialHealth = !processed.hasAnyFilings || reportedFys.length === 0
    ? {
        stanceLabel: 'Insufficient Data — Financial Health Cannot Be Assessed',
        stanceTone: 'warning',
        stanceExplanation:
          'No complete annual financial records are available in the dataset. Missing values are never replaced with zero.',
        positiveTrends: [],
        negativeAndRiskTrends: [
          {
            id: 'NEG_NO_ACCOUNTS',
            epistemicType: 'Reported Schema Gap',
            title: 'No Complete Accounts Filings Available',
            detail: 'At least one complete Accounts filing with valid unit, revenue, and profit is required to compute financial health indicators.',
            citations: [],
          },
        ],
      }
    : {
        stanceLabel: 'Mixed / Inconclusive — Evidence Precludes Unqualified Health Claim',
        stanceTone: 'warning',
        stanceExplanation:
          'While reported revenue and net profit margins expanded across recent reported filings, overall financial health cannot be verified as sound from these filings alone: balance-sheet liabilities/cash flows are absent, missing years exist, and anomalies require verification.',
        positiveTrends: [
          {
            id: 'POS_PROFITABILITY_RATIO',
            epistemicType: 'Calculated',
            title: `Profitable in ${profitableFys.length} of ${reportedFys.length} Reported FYs`,
            detail: `Latest reported period (FY ${latestFy.financialYear}) posted ${formatInr(latestFy.profitInr, 'auto')} [${latestFy.filingId}].`,
            citations: [latestFy.filingId].filter(Boolean),
          },
          ...(latestFy.marginPct !== null
            ? [
                {
                  id: 'POS_MARGIN_EXPANSION',
                  epistemicType: 'Calculated',
                  title: `Latest Margin ${latestFy.marginPct.toFixed(2)}%${firstReportedFy && firstReportedFy !== latestFy && firstReportedFy.marginPct !== null ? ` (vs ${firstReportedFy.marginPct.toFixed(2)}% in FY ${firstReportedFy.financialYear})` : ''}`,
                  detail: `${lastThreePositiveMargins ? 'Latest 3 reported years maintained positive margins (' + reportedFys.slice(-3).map((f) => `${f.marginPct.toFixed(2)}%`).join(' → ') + ').' : 'Margin computed strictly as profit ÷ revenue.'}`,
                  citations: uniqueIds([firstReportedFy?.filingId, latestFy.filingId]),
                },
              ]
            : []),
          ...(sevenYearCagrPct !== null
            ? [
                {
                  id: 'POS_MULTI_YEAR_GROWTH',
                  epistemicType: 'Calculated',
                  title: `Multi-Year Revenue Scale (${sevenYearCagrPct.toFixed(2)}% ${cagrSpanYears}-Yr CAGR)`,
                  detail: `Revenue grew from ${formatInr(firstFullFy.revenueInr, 'auto')} in FY ${firstFullFy.financialYear} to ${formatInr(latestFy.revenueInr, 'auto')} in FY ${latestFy.financialYear}${cleanBridgeChange?.pctChange != null ? ` (+${cleanBridgeChange.pctChange.toFixed(2)}% over clean bridge from FY ${prevCleanFy.financialYear})` : ''}.`,
                  citations: uniqueIds([firstFullFy.filingId, prevCleanFy?.filingId, latestFy.filingId]),
                },
              ]
            : []),
          ...(totalRecordedEquityInr !== null
            ? [
                {
                  id: 'POS_EQUITY_BUFFER',
                  epistemicType: 'Reported',
                  title: `${formatInr(totalRecordedEquityInr, 'auto')} Recorded Equity Capital`,
                  detail: `Initial ${formatInr(initialCapitalInr, 'auto')} capital${raisedEquityInr !== null ? ` plus ${formatInr(raisedEquityInr, 'auto')} share allotment` : ''}.`,
                  citations: uniqueIds([inc?.id, allot?.id]),
                },
              ]
            : []),
        ],
        negativeAndRiskTrends: [
          ...(lossFys.length > 0
            ? [
                {
                  id: 'NEG_LOSS_YEARS',
                  epistemicType: 'Reported',
                  title: `${lossFys.length} Net-Loss Years (${lossFys.map((f) => `FY ${f.financialYear}`).join(' & ')})`,
                  detail: lossFys.map((l) => `FY ${l.financialYear}: ${formatInr(l.profitInr, 'auto')} [${l.filingId}]`).join(' · '),
                  citations: uniqueIds(lossFys.map((f) => f.filingId)),
                },
              ]
            : []),
          ...(loanDateGapDays !== null && loanDateGapDays < 0
            ? [
                {
                  id: 'NEG_DEBT_UNCERTAINTY',
                  epistemicType: 'Interpretation',
                  title: `Unverified Debt Liability (${formatInr(loanReg?.raw?.amount_inr, 'auto')} ${loanReg?.raw?.lender})`,
                  detail: `Because repayment ${loanRepaid?.id} precedes registration ${loanReg?.id} by ${Math.abs(loanDateGapDays)} days, ongoing debt obligation cannot be ruled out.`,
                  citations: uniqueIds([loanReg?.id, loanRepaid?.id]),
                },
              ]
            : []),
          ...(processed.missingAccountsFys.length > 0 || fy23?.isSuspectedUnitAnomaly
            ? [
                {
                  id: 'NEG_DATA_GAPS_AND_ANOMALY',
                  epistemicType: 'Interpretation',
                  title: `Missing FY ${processed.missingAccountsFys.join(', ') || 'None'} & Verification Flags`,
                  detail: `Missing years stay null; ${fy23?.isSuspectedUnitAnomaly ? `${fy23.filingId} decline (${formatPercent(fy23.yoyRevenuePct)}) requires manual verification.` : 'incomplete records excluded from averages.'}`,
                  citations: uniqueIds([fy19?.filingId, fy21?.filingId, fy23?.filingId, latestFy?.filingId]),
                },
              ]
            : []),
          {
            id: 'NEG_MISSING_STATEMENTS',
            epistemicType: 'Reported Schema Gap',
            title: 'No Balance Sheet, Cash Flow, EBITDA, or Tax Data',
            detail: 'Accounts filings report only revenue and profit; liquidity, leverage, and working capital health are unobservable.',
            citations: [latestFy?.filingId].filter(Boolean),
          },
        ],
      };

  const chapters = !processed.hasAnyFilings || reportedFys.length === 0
    ? []
    : intelligentStory.sections.map((s) => ({
        id: s.id,
        era: `Section ${s.number}`,
        title: s.title,
        tag: s.statements[0]?.epistemicCategory ?? 'Verified Fact',
        tagTone: 'indigo',
        citations: [...new Set(s.statements.flatMap((st) => st.references.map((r) => r.filingId)))],
        narrative: s.statements.map((st) => st.text).join(' '),
      }));

  const kpis = {
    latestRevenue: {
      valueInr: latestFy?.revenueInr ?? null,
      fy: latestFy?.financialYear ?? 'N/A',
      filingId: latestFy?.filingId ?? null,
      rawDisplay: latestFy ? `${latestFy.rawRevenue} ${latestFy.rawUnit}` : 'Unavailable',
    },
    latestProfit: {
      valueInr: latestFy?.profitInr ?? null,
      fy: latestFy?.financialYear ?? 'N/A',
      filingId: latestFy?.filingId ?? null,
      isLoss: latestFy ? latestFy.profitInr < 0 : false,
      profitableYearsCount: profitableFys.length,
      lossYearsCount: lossFys.length,
    },
    profitMargin: {
      marginPct: latestFy?.marginPct ?? null,
      fy: latestFy?.financialYear ?? 'N/A',
      filingId: latestFy?.filingId ?? null,
      prevMarginPct: prevCleanFy?.marginPct ?? null,
    },
    revenueGrowth: {
      reportedYoYPct: latestFy?.yoyRevenuePct ?? null,
      isDistortedByUnitAnomaly: Boolean(prevReportedFy?.isSuspectedUnitAnomaly),
      distortedSourceId: prevReportedFy?.isSuspectedUnitAnomaly ? prevReportedFy.filingId : null,
      cleanBridgeGrowthPct: cleanBridgeChange?.pctChange ?? null,
      cleanBridgeFromFy: prevCleanFy?.financialYear ?? 'N/A',
      cleanBridgeToFy: latestFy?.financialYear ?? 'N/A',
      cleanBridgeCagrPct,
      multiYearCagrPct: sevenYearCagrPct,
      multiYearStartFy: firstFullFy?.financialYear ?? 'N/A',
      citations: uniqueIds([
        firstFullFy?.filingId,
        prevCleanFy?.filingId,
        prevReportedFy?.filingId,
        latestFy?.filingId,
      ]),
    },
    totalFilings: {
      rawCount: processed.processingStatistics.rawRecordCount,
      uniqueCount: processed.processingStatistics.uniqueFilingCount,
      duplicatesCollapsed: processed.processingStatistics.duplicateRecordsCollapsed,
      revisionsSuperseded: processed.processingStatistics.revisedAccountsSuperseded,
      reportedFys: processed.processingStatistics.reportedFinancialYears,
      expectedFys: processed.processingStatistics.expectedFinancialYears,
    },
    dataQualityIssues: {
      totalIssues: audit.summaryCounts.totalIssues,
      criticalIssues: audit.summaryCounts.criticalIssues,
      warningIssues: audit.summaryCounts.warningIssues,
      missingFys: processed.missingAccountsFys,
    },
  };

  return {
    company: processed.company,
    datasetNote: processed.datasetNote,
    hasAnyFilings: processed.hasAnyFilings,
    hasFinancialAccounts: reportedFys.length > 0,
    incorporationDateIso: inc?.filedIso ?? null,
    incorporationFilingId: inc?.id ?? null,
    latestFy: latestFy?.financialYear ?? null,
    latestFilingId: latestFy?.filingId ?? null,
    latestRevenueInr: latestFy?.revenueInr ?? null,
    latestProfitInr: latestFy?.profitInr ?? null,
    latestMarginPct: latestFy?.marginPct ?? null,
    sevenYearCagrPct,
    identityOverview,
    kpis,
    businessSummary,
    intelligentStory,
    highlights,
    financialHealth,
    governance: {
      incorporationFilingId: inc?.id ?? null,
      incorporationDateIso: inc?.filedIso ?? null,
      initialDirectors,
      currentDirectors: [...activeDirectorsSet],
      boardChanges,
      annualReturns,
      initialCapitalInr,
      raisedEquityInr,
      totalRecordedEquityInr,
      shareAllotment: allot
        ? {
            id: allot.id,
            filedIso: allot.filedIso ?? allot.rawFiled,
            shares: allot.raw?.shares ?? null,
            raisedInr: allot.raw?.raised_inr ?? null,
            impliedPriceInr:
              isValidFiniteNumber(allot.raw?.raised_inr) &&
              isValidFiniteNumber(allot.raw?.shares) &&
              allot.raw.shares > 0
                ? allot.raw.raised_inr / allot.raw.shares
                : null,
          }
        : null,
    },
    loanSummary,
    chapters,
    normalized: processed,
    audit,
  };
}
