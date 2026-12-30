import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { processFilingsDataset } from '../src/services/filingService.js';
import {
  buildAnalyticsSeries,
  buildChartExplanations,
  buildFy23Vs24VerificationSummary,
  getPresetFySelection,
} from '../src/utils/analyticsUtils.js';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);
const processed = processFilingsDataset(rawJson);
const annualRecords = processed.annualFinancialRecords;

describe('Financial Analytics Series & Filter Utilities', () => {
  it('supports FY selection presets cleanly', () => {
    expect(getPresetFySelection('ALL', annualRecords)).toHaveLength(9);
    expect(getPresetFySelection('PRE_GAP', annualRecords)).toEqual([
      '2016-17',
      '2017-18',
      '2018-19',
      '2019-20',
    ]);
    expect(getPresetFySelection('POST_GAP', annualRecords)).toEqual([
      '2021-22',
      '2022-23',
      '2023-24',
      '2024-25',
    ]);
    expect(getPresetFySelection('RECENT_3', annualRecords)).toEqual([
      '2022-23',
      '2023-24',
      '2024-25',
    ]);
  });

  it('preserves missing FY 2020-21 strictly as null and routes losses separately', () => {
    const { rows } = buildAnalyticsSeries(
      annualRecords,
      getPresetFySelection('ALL', annualRecords),
      'lakhs',
      false
    );

    const fy20 = rows.find((r) => r.financialYear === '2020-21');
    expect(fy20.revenueScaled).toBeNull();
    expect(fy20.profitScaled).toBeNull();
    expect(fy20.positiveProfitScaled).toBeNull();
    expect(fy20.negativeProfitScaled).toBeNull();
    expect(fy20.marginPctValue).toBeNull();
    expect(fy20.yoyGrowthPlot).toBeNull();

    const fy16 = rows.find((r) => r.financialYear === '2016-17');
    expect(fy16.negativeProfitScaled).toBe(-3.1);
    expect(fy16.positiveProfitScaled).toBeNull();

    const fy19 = rows.find((r) => r.financialYear === '2019-20');
    expect(fy19.negativeProfitScaled).toBe(-22.6);
    expect(fy19.positiveProfitScaled).toBeNull();
  });

  it('retains FY 2023-24 reported ₹8.91 L and flags verification against FY 2022-23 ₹6.38 Cr', () => {
    const summary = buildFy23Vs24VerificationSummary(annualRecords);
    expect(summary.fy22.revenueInr).toBe(63_800_000);
    expect(summary.fy23.revenueInr).toBe(891_000);
    expect(summary.fy23.yoyRevenuePct).toBeCloseTo(-98.6034, 3);
    expect(summary.fy23.revenueAbsDiffInr).toBe(-62_909_000);

    const clamped = buildAnalyticsSeries(
      annualRecords,
      getPresetFySelection('ALL', annualRecords),
      'crores',
      true
    );
    const fy24Row = clamped.rows.find((r) => r.financialYear === '2024-25');
    expect(fy24Row.yoyGrowthPlot).toBe(500);
    expect(fy24Row.yoyGrowthActual).toBeCloseTo(12521.77, 2);
    expect(fy24Row.isGrowthClamped).toBe(true);

    const explanations = buildChartExplanations(annualRecords);
    expect(explanations.revenueTrend).toContain('₹8.91 L');
    expect(explanations.revenueTrend).toContain('₹6.38 Cr');
  });
});
