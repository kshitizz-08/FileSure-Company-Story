import { convertInrToScale, formatInr, formatPercent } from './financialUtils.js';

export const FY_FILTER_PRESETS = Object.freeze([
  { id: 'ALL', label: 'All FYs (2016-17 – 2024-25)' },
  { id: 'PRE_GAP', label: 'Pre-Gap (2016-17 – 2019-20)' },
  { id: 'POST_GAP', label: 'Post-Gap (2021-22 – 2024-25)' },
  { id: 'RECENT_3', label: 'Latest 3 Reported (2022-23 – 2024-25)' },
]);

/**
 * Resolves the list of selected FY labels for a given preset against annualFinancialRecords.
 * Preserves FY 2020-21 in ALL so missing-year gaps are clearly visualized.
 *
 * @param {string} presetId
 * @param {Array<object>} annualRecords
 * @returns {string[]}
 */
export function getPresetFySelection(presetId, annualRecords) {
  const allLabels = annualRecords.map((r) => r.financialYear);
  if (presetId === 'PRE_GAP') {
    return allLabels.filter((fy) => fy <= '2019-20');
  }
  if (presetId === 'POST_GAP') {
    return allLabels.filter((fy) => fy >= '2021-22');
  }
  if (presetId === 'RECENT_3') {
    return allLabels.filter((fy) => fy >= '2022-23');
  }
  return allLabels;
}

/**
 * Transforms annualFinancialRecords into Recharts-ready series data using normalized INR
 * (scaled to Lakhs or Crores for axis legibility while keeping exact INR in payload).
 * Missing FYs remain strictly null (never converted to 0).
 *
 * @param {Array<object>} annualRecords
 * @param {string[]} selectedFys
 * @param {'auto'|'crores'|'lakhs'|'exact'} unitMode
 * @param {boolean} clampExtremeGrowth
 */
export function buildAnalyticsSeries(
  annualRecords,
  selectedFys,
  unitMode = 'auto',
  clampExtremeGrowth = false
) {
  const selectedSet = new Set(selectedFys);
  const chartScale = unitMode === 'lakhs' ? 'lakhs' : 'crores';

  const rows = annualRecords
    .filter((fy) => selectedSet.has(fy.financialYear))
    .map((fy) => {
      if (fy.status !== 'REPORTED') {
        return {
          ...fy,
          axisLabel:
            fy.status === 'INCOMPLETE'
              ? `${fy.financialYear} (Incomplete)`
              : `${fy.financialYear} (Gap)`,
          revenueScaled: null,
          profitScaled: null,
          positiveProfitScaled: null,
          negativeProfitScaled: null,
          marginPctValue: null,
          yoyGrowthPlot: null,
          yoyGrowthActual: null,
          isGrowthClamped: false,
          isSuspiciousChange: false,
        };
      }

      const revenueScaled = Number(convertInrToScale(fy.revenueInr, chartScale).toFixed(3));
      const profitScaled = Number(convertInrToScale(fy.profitInr, chartScale).toFixed(3));
      const isSuspiciousChange =
        fy.isSuspectedUnitAnomaly ||
        (fy.yoyRevenuePct !== null && (fy.yoyRevenuePct <= -80 || fy.yoyRevenuePct >= 500));

      let yoyGrowthPlot = fy.yoyRevenuePct !== null ? Number(fy.yoyRevenuePct.toFixed(2)) : null;
      let isGrowthClamped = false;
      if (clampExtremeGrowth && yoyGrowthPlot !== null && Math.abs(yoyGrowthPlot) > 500) {
        yoyGrowthPlot = yoyGrowthPlot > 0 ? 500 : -500;
        isGrowthClamped = true;
      }

      return {
        ...fy,
        axisLabel: fy.financialYear,
        revenueScaled,
        profitScaled,
        positiveProfitScaled: profitScaled >= 0 ? profitScaled : null,
        negativeProfitScaled: profitScaled < 0 ? profitScaled : null,
        marginPctValue: fy.marginPct !== null ? Number(fy.marginPct.toFixed(2)) : null,
        yoyGrowthPlot,
        yoyGrowthActual: fy.yoyRevenuePct !== null ? Number(fy.yoyRevenuePct.toFixed(2)) : null,
        isGrowthClamped,
        isSuspiciousChange,
      };
    });

  return {
    chartScale,
    unitSuffix: chartScale === 'lakhs' ? 'L' : 'Cr',
    rows,
  };
}

/**
 * Extracts the FY 2022-23 vs FY 2023-24 comparison strictly from normalized annual records
 * without altering original figures or presuming cause.
 *
 * @param {Array<object>} annualRecords
 */
export function buildFy23Vs24VerificationSummary(annualRecords) {
  const fy22 = annualRecords.find((r) => r.financialYear === '2022-23') ?? null;
  const fy23 = annualRecords.find((r) => r.financialYear === '2023-24') ?? null;
  const fy24 = annualRecords.find((r) => r.financialYear === '2024-25') ?? null;

  if (!fy22 || !fy23 || fy22.status !== 'REPORTED' || fy23.status !== 'REPORTED') {
    return null;
  }

  return {
    fy22: {
      financialYear: fy22.financialYear,
      filingId: fy22.filingId,
      revenueInr: fy22.revenueInr,
      profitInr: fy22.profitInr,
      marginPct: fy22.marginPct,
      rawDisplay: `${fy22.rawRevenue} ${fy22.rawUnit}`,
    },
    fy23: {
      financialYear: fy23.financialYear,
      filingId: fy23.filingId,
      revenueInr: fy23.revenueInr,
      profitInr: fy23.profitInr,
      marginPct: fy23.marginPct,
      rawDisplay: `${fy23.rawRevenue} ${fy23.rawUnit}`,
      yoyRevenuePct: fy23.yoyRevenuePct,
      revenueAbsDiffInr: fy23.revenueInr - fy22.revenueInr,
    },
    fy24:
      fy24 && fy24.status === 'REPORTED'
        ? {
            financialYear: fy24.financialYear,
            filingId: fy24.filingId,
            revenueInr: fy24.revenueInr,
            yoyRevenuePct: fy24.yoyRevenuePct,
          }
        : null,
  };
}

/**
 * Generates dynamic, un-hardcoded explanation metadata for all 5 charts directly from annualRecords.
 * @param {Array<object>} annualRecords
 */
export function buildChartExplanations(annualRecords) {
  const reported = annualRecords.filter((r) => r.status === 'REPORTED');
  const first = reported[0] ?? null;
  const latest = reported[reported.length - 1] ?? null;
  const lossRows = reported.filter((r) => r.isNegativeProfit);
  const missingRows = annualRecords.filter((r) => r.status === 'MISSING');
  const fy22 = reported.find((r) => r.financialYear === '2022-23') ?? null;
  const fy23 = reported.find((r) => r.financialYear === '2023-24') ?? null;
  const fy17 = reported.find((r) => r.financialYear === '2017-18') ?? null;
  const fy19 = reported.find((r) => r.financialYear === '2019-20') ?? null;
  const minMargin = reported.reduce(
    (min, r) =>
      r.marginPct !== null && (min === null || r.marginPct < min.marginPct) ? r : min,
    null
  );

  const revenueHighlightFy23 =
    fy23 && fy23.status === 'REPORTED'
      ? ` The flagged FY ${fy23.financialYear} point reflects the reported ${formatInr(fy23.revenueInr, 'lakhs')} value preserved for verification;`
      : '';
  const gapSuffix = missingRows.length
    ? ` ${missingRows.map((m) => `FY ${m.financialYear}`).join(', ')} is left as a gap.`
    : '';
  const minMarginText =
    minMargin?.marginPct != null ? `${minMargin.marginPct.toFixed(2)}%` : 'N/A';
  const latestMarginText =
    latest?.marginPct != null ? `${latest.marginPct.toFixed(2)}%` : 'N/A';
  const fy23MarginText =
    fy23?.marginPct != null ? `${fy23.marginPct.toFixed(2)}%` : 'N/A';

  return {
    revenueTrend: `Revenue scaled from ${formatInr(first?.revenueInr, 'auto')} (FY ${first?.financialYear ?? 'N/A'})${fy22 ? ` to ${formatInr(fy22.revenueInr, 'auto')} (FY ${fy22.financialYear})` : ''} and ${formatInr(latest?.revenueInr, 'auto')} (FY ${latest?.financialYear ?? 'N/A'}).${revenueHighlightFy23}${gapSuffix}`,
    profitTrend: `${lossRows.length} net-loss years appear in red below zero${lossRows.length ? ` (${lossRows.map((l) => `FY ${l.financialYear}: ${formatInr(l.profitInr, 'lakhs')}`).join(' and ')})` : ''}. Profit reached ${formatInr(latest?.profitInr, 'crores')} in FY ${latest?.financialYear ?? 'N/A'}${fy23 ? `; FY ${fy23.financialYear} (${formatInr(fy23.profitInr, 'lakhs')}) is tinted amber for verification` : ''}.`,
    comparisonTrend: `Comparing profit against revenue illustrates operating leverage in FY ${latest?.financialYear ?? 'N/A'} (${formatInr(latest?.profitInr, 'crores')} profit on ${formatInr(latest?.revenueInr, 'crores')} revenue)${fy19 ? ` versus FY ${fy19.financialYear} (${formatInr(fy19.revenueInr, 'crores')} revenue yielded a ${formatInr(fy19.profitInr, 'lakhs')} loss)` : ''}.`,
    marginTrend: `Net profit margins moved from ${minMarginText} (FY ${minMargin?.financialYear ?? 'N/A'}) to ${latestMarginText} (FY ${latest?.financialYear ?? 'N/A'}).${fy23 ? ` In FY ${fy23.financialYear}, net margin held at ${fy23MarginText} alongside the reported ${formatInr(fy23.revenueInr, 'lakhs')} revenue.` : ''}`,
    yoyGrowthTrend: `${fy17 ? `FY ${fy17.financialYear} (${formatPercent(fy17.yoyRevenuePct)}) reflects expansion from a partial initial fiscal year. ` : ''}${missingRows.length ? `Missing ${missingRows.map((m) => `FY ${m.financialYear}`).join(', ')} leaves subsequent YoY intentionally blank. ` : ''}${fy23 ? `Amber bars highlight FY ${fy23.financialYear} (${formatPercent(fy23.yoyRevenuePct)}) and FY ${latest?.financialYear ?? 'N/A'} (${formatPercent(latest?.yoyRevenuePct)}) for verification.` : ''}`.trim(),
  };
}
