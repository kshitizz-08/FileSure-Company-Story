import { formatInr, isValidFiniteNumber } from '../utils/financialUtils.js';

const INCLUDED_WARNING_CODES = new Set([
  'MISSING_ANNUAL_RETURNS',
  'UNSORTED_CHRONOLOGY',
  'SYNTHETIC_AND_INCOMPLETE_SCHEMA',
  'EMPTY_FILINGS_ARRAY',
]);

/**
 * Organizes validated anomalies & warnings safely (handles empty arrays & incomplete records).
 *
 * @param {ReturnType<import('./filingService.js').processFilingsDataset>} processed
 */
export function runForensicAudit(processed) {
  const selectedWarnings = processed.warnings
    .filter((w) => INCLUDED_WARNING_CODES.has(w.code))
    .map((w, idx) => ({
      id: `DQ_WARN_${w.code}_${idx}`,
      code: w.code,
      severity: w.severity,
      title: w.title,
      citations: w.citations ?? [],
      affectedIndices: w.affectedIndices ?? [],
      summary: w.message,
      impact:
        w.code === 'MISSING_ANNUAL_RETURNS'
          ? 'Exact timing of shareholder expansion (and post-last-AR ownership) is unobservable.'
          : w.code === 'UNSORTED_CHRONOLOGY'
            ? 'Rendering filings in raw JSON index order scrambles the corporate timeline.'
            : w.code === 'EMPTY_FILINGS_ARRAY'
              ? 'No filing history is available for analysis.'
              : 'Precludes balance-sheet, EBITDA, interest-coverage, or cap-table attribution.',
      resolution: w.resolution ?? 'Displayed safely without fabricating values.',
    }));

  const dataQualityIssues = [...processed.detectedAnomalies, ...selectedWarnings];
  const businessEvents = [];

  const inc = processed.uniqueFilings.find((f) => f.form === 'Incorporation');
  if (inc && Array.isArray(inc.raw?.directors) && isValidFiniteNumber(inc.raw?.capital_inr)) {
    businessEvents.push({
      id: 'BE_INCORPORATION',
      category: 'Corporate Birth',
      dateIso: inc.filedIso ?? inc.rawFiled,
      fy: inc.effectiveFy ?? 'Unknown',
      title: `Incorporated with ${formatInr(inc.raw.capital_inr, 'lakhs')} Initial Capital`,
      citations: [inc.id],
      summary: `${processed.company} incorporated on ${inc.filedIso ?? inc.rawFiled} with founding directors ${inc.raw.directors.join(' and ')} and initial capital of ${formatInr(inc.raw.capital_inr, 'exact')}.`,
    });
  }

  for (const fy of processed.annualFinancialRecords) {
    if (fy.isNegativeProfit) {
      const isInitialFy = fy.financialYear === processed.annualFinancialRecords[0]?.financialYear;
      const marginTxt = fy.marginPct !== null ? `${fy.marginPct.toFixed(2)}%` : 'N/A';
      businessEvents.push({
        id: `BE_LOSS_${fy.filingId}`,
        category: 'Financial Performance',
        dateIso: fy.filedIso ?? '',
        fy: fy.financialYear,
        title: `Operating Loss in FY ${fy.financialYear} (${formatInr(fy.profitInr, 'auto')})`,
        citations: [fy.filingId],
        summary: isInitialFy
          ? `Initial fiscal period generated ${formatInr(fy.revenueInr, 'auto')} revenue and a net loss of ${formatInr(fy.profitInr, 'auto')} (${marginTxt} margin).`
          : `Revenue moved ${fy.yoyRevenuePct !== null ? `${fy.yoyRevenuePct.toFixed(2)}%` : 'N/A'} to ${formatInr(fy.revenueInr, 'auto')} while profit moved to ${formatInr(fy.profitInr, 'auto')} (${marginTxt} margin); Accounts filed on ${fy.filedIso ?? 'Unknown'}.`,
      });
    }
  }

  const allot = processed.uniqueFilings.find((f) => f.form === 'Share allotment');
  if (
    allot &&
    isValidFiniteNumber(allot.raw?.shares) &&
    allot.raw.shares > 0 &&
    isValidFiniteNumber(allot.raw?.raised_inr)
  ) {
    const impliedPrice = allot.raw.raised_inr / allot.raw.shares;
    const initCap = isValidFiniteNumber(inc?.raw?.capital_inr) ? inc.raw.capital_inr : 0;
    const totalEquity = initCap + allot.raw.raised_inr;
    businessEvents.push({
      id: `BE_ALLOTMENT_${allot.id}`,
      category: 'Capital Raise',
      dateIso: allot.filedIso ?? allot.rawFiled,
      fy: allot.effectiveFy ?? 'Unknown',
      title: `Equity Raise of ${formatInr(allot.raw.raised_inr, 'auto')} (${allot.raw.shares.toLocaleString('en-IN')} Shares)`,
      citations: [allot.id],
      summary: `Issued ${allot.raw.shares.toLocaleString('en-IN')} shares at an implied price of ₹${impliedPrice.toLocaleString('en-IN')}/share on ${allot.filedIso ?? allot.rawFiled}, lifting cumulative recorded equity capital from ${formatInr(initCap, 'auto')} to ${formatInr(totalEquity, 'auto')}.`,
    });
  }

  const loanReg = processed.uniqueFilings.find((f) => f.form === 'Loan registered');
  const loanRepaid = processed.uniqueFilings.find((f) => f.form === 'Loan repaid');
  if (loanReg && isValidFiniteNumber(loanReg.raw?.amount_inr) && loanReg.raw?.lender) {
    businessEvents.push({
      id: `BE_LOAN_${loanReg.id}`,
      category: 'Debt Financing',
      dateIso: loanReg.filedIso ?? loanReg.rawFiled,
      fy: loanReg.effectiveFy ?? 'Unknown',
      title: `${formatInr(loanReg.raw.amount_inr, 'auto')} Debt Facility (${loanReg.raw.lender})`,
      citations: loanRepaid ? [loanReg.id, loanRepaid.id] : [loanReg.id],
      summary: `Registered ${formatInr(loanReg.raw.amount_inr, 'auto')} loan from ${loanReg.raw.lender} on ${loanReg.filedIso ?? loanReg.rawFiled}.${loanRepaid ? ` Repayment filing ${loanRepaid.id} exists for ${formatInr(loanRepaid.raw?.amount_inr, 'auto')}, with date ${loanRepaid.filedIso ?? loanRepaid.rawFiled}.` : ''}`,
    });
  }

  const dirLeft = processed.uniqueFilings.find((f) => f.form === 'Director left');
  const dirJoined = processed.uniqueFilings.find((f) => f.form === 'Director joined');
  if (dirLeft && dirJoined && dirLeft.raw?.name && dirJoined.raw?.name) {
    businessEvents.push({
      id: 'BE_BOARD_TRANSITION',
      category: 'Governance',
      dateIso: dirLeft.filedIso ?? dirLeft.rawFiled,
      fy: dirLeft.effectiveFy ?? 'Unknown',
      title: `Board Transition: ${dirLeft.raw.name} Exited, ${dirJoined.raw.name} Joined`,
      citations: [dirLeft.id, dirJoined.id],
      summary: `${dirLeft.raw.name} stepped down and ${dirJoined.raw.name} was appointed on ${dirLeft.filedIso ?? dirLeft.rawFiled}.`,
    });
  }

  for (const rev of processed.revisionPairs) {
    const revPctStr =
      rev.revenueDeltaPct !== null
        ? ` (${rev.revenueDeltaPct >= 0 ? '+' : ''}${rev.revenueDeltaPct.toFixed(2)}%)`
        : '';
    const profPctStr =
      rev.profitDeltaPct !== null
        ? ` (${rev.profitDeltaPct >= 0 ? '+' : ''}${rev.profitDeltaPct.toFixed(2)}%)`
        : '';
    businessEvents.push({
      id: `BE_REVISED_${rev.revised.id}`,
      category: 'Statutory Restatement',
      dateIso: rev.revised.filedIso ?? rev.revised.rawFiled,
      fy: rev.financialYear,
      title: `FY ${rev.financialYear} Accounts Restated (${rev.original.id} → ${rev.revised.id})`,
      citations: [rev.original.id, rev.revised.id],
      summary: `Filed ${rev.daysBetween ?? '?'} days after initial FY ${rev.financialYear} Accounts: revenue revised by ${formatInr(rev.revenueDeltaInr, 'auto')}${revPctStr} to ${formatInr(rev.revised.accounts.revenueInr, 'auto')}, while profit revised by ${formatInr(rev.profitDeltaInr, 'auto')}${profPctStr} to ${formatInr(rev.revised.accounts.profitInr, 'auto')}.`,
    });
  }

  const annualReturns = processed.uniqueFilings
    .filter((f) => f.form === 'Annual return' && isValidFiniteNumber(f.raw?.shareholders))
    .sort((a, b) => ((a.filedIso ?? '') < (b.filedIso ?? '') ? -1 : 1));
  if (annualReturns.length >= 2) {
    const firstAr = annualReturns[0];
    const latestAr = annualReturns[annualReturns.length - 1];
    if (latestAr.raw.shareholders !== firstAr.raw.shareholders) {
      businessEvents.push({
        id: `BE_SHAREHOLDERS_${latestAr.id}`,
        category: 'Ownership',
        dateIso: latestAr.filedIso ?? latestAr.rawFiled,
        fy: latestAr.effectiveFy ?? 'Unknown',
        title: `Shareholder Base Expanded from ${firstAr.raw.shareholders} to ${latestAr.raw.shareholders}`,
        citations: [firstAr.id, latestAr.id],
        summary: `FY ${latestAr.declaredFy} Annual return confirms ${latestAr.raw.shareholders} shareholders (up from ${firstAr.raw.shareholders} in FY ${firstAr.declaredFy}); exact year of expansion is unobserved across missing Annual returns.`,
      });
    }
  }

  const reportedFys = processed.annualFinancialRecords.filter((f) => f.status === 'REPORTED');
  const latestFy = reportedFys[reportedFys.length - 1];
  const firstFullFy = reportedFys[1] ?? reportedFys[0];
  if (latestFy) {
    businessEvents.push({
      id: `BE_SCALE_${latestFy.filingId}`,
      category: 'Growth Milestone',
      dateIso: latestFy.filedIso ?? '',
      fy: latestFy.financialYear,
      title: `FY ${latestFy.financialYear} Scale: ${formatInr(latestFy.revenueInr, 'auto')} Revenue & ${formatInr(latestFy.profitInr, 'auto')} Profit`,
      citations: [latestFy.filingId],
      summary: `Reached ${formatInr(latestFy.revenueInr, 'auto')} revenue and ${formatInr(latestFy.profitInr, 'auto')} net profit (${latestFy.marginPct !== null ? `${latestFy.marginPct.toFixed(2)}%` : 'N/A'} net margin) in the latest reported period${firstFullFy && firstFullFy !== latestFy ? ` (vs ${formatInr(firstFullFy.revenueInr, 'auto')} in FY ${firstFullFy.financialYear})` : ''}.`,
    });
  }

  businessEvents.sort((a, b) => (a.dateIso < b.dateIso ? -1 : a.dateIso > b.dateIso ? 1 : 0));

  return {
    dataQualityIssues,
    businessEvents,
    warnings: processed.warnings,
    auditTrail: processed.auditTrail,
    summaryCounts: {
      totalIssues: dataQualityIssues.length,
      criticalIssues: dataQualityIssues.filter((i) => i.severity === 'critical').length,
      warningIssues: dataQualityIssues.filter((i) => i.severity === 'warning').length,
      businessEventsCount: businessEvents.length,
    },
  };
}
