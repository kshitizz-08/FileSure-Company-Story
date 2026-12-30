import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { processFilingsDataset } from '../src/services/filingService.js';
import { runForensicAudit } from '../src/services/auditService.js';
import { buildCompanyStory } from '../src/services/storyService.js';
import { parseFilingDate, deriveFinancialYear } from '../src/utils/dateUtils.js';
import {
  calculateCagrPct,
  calculateNetMarginPct,
  calculatePeriodChange,
  convertInrToScale,
  formatExactInr,
  formatInr,
  normalizeToInr,
} from '../src/utils/financialUtils.js';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);

describe('Date & Financial Calculation Utilities', () => {
  it('parses ISO YYYY-MM-DD and DD/MM/YYYY formats strictly', () => {
    expect(parseFilingDate('2019-10-29')).toMatchObject({
      isoDate: '2019-10-29',
      format: 'YYYY-MM-DD',
      isNonIso: false,
    });
    expect(parseFilingDate('29/10/2019')).toMatchObject({
      isoDate: '2019-10-29',
      format: 'DD/MM/YYYY',
      isNonIso: true,
    });
    expect(() => parseFilingDate('31/02/2019')).toThrow();
    expect(() => parseFilingDate('2019-13-01')).toThrow();
  });

  it('derives Indian Financial Year (Apr-Mar) accurately', () => {
    expect(deriveFinancialYear('2016-07-11')).toBe('2016-17');
    expect(deriveFinancialYear('2019-02-15')).toBe('2018-19');
    expect(deriveFinancialYear('2020-03-31')).toBe('2019-20');
    expect(deriveFinancialYear('2020-04-01')).toBe('2020-21');
  });

  it('normalizes rupees, lakhs, and crores deterministically without coercing null to 0', () => {
    expect(normalizeToInr(1840000, 'rupees')).toBe(1_840_000);
    expect(normalizeToInr(96.4, 'lakhs')).toBe(9_640_000);
    expect(normalizeToInr(402.9, 'lakhs')).toBe(40_290_000);
    expect(normalizeToInr(6.38, 'crores')).toBe(63_800_000);
    expect(normalizeToInr(-22.6, 'lakhs')).toBe(-2_260_000);

    // Missing values must stay null, never become 0
    expect(normalizeToInr(null, 'lakhs')).toBeNull();
    expect(normalizeToInr(undefined, 'crores')).toBeNull();
    expect(convertInrToScale(null, 'crores')).toBeNull();
    expect(() => normalizeToInr(10, 'millions')).toThrow();
  });

  it('computes net margin, YoY changes, and CAGR cleanly with null safety', () => {
    expect(calculateNetMarginPct(-310_000, 1_840_000)).toBeCloseTo(-16.8478, 3);
    expect(calculateNetMarginPct(null, 1_840_000)).toBeNull();
    expect(calculateNetMarginPct(100, 0)).toBeNull();

    // Loss-to-profit turnaround uses |previous|
    expect(calculatePeriodChange(410_000, -310_000)).toEqual({
      absoluteDiff: 720_000,
      pctChange: 232.2581,
    });
    expect(calculatePeriodChange(null, 100)).toBeNull();
    expect(calculateCagrPct(9_640_000, 112_460_000, 7)).toBeCloseTo(42.0422, 3);
  });

  it('formats INR using Indian numbering system', () => {
    expect(formatExactInr(112460000)).toBe('₹11,24,60,000');
    expect(formatExactInr(-2260000)).toBe('-₹22,60,000');
    expect(formatExactInr(null)).toBe('—');
    expect(formatInr(1840000, 'lakhs')).toBe('₹18.40 L');
    expect(formatInr(63800000, 'crores')).toBe('₹6.38 Cr');
  });
});

describe('filingService Pipeline on Actual public/filings.json', () => {
  const processed = processFilingsDataset(rawJson);
  const audit = runForensicAudit(processed);
  const story = buildCompanyStory(processed, audit);

  it('returns the complete required output contract', () => {
    expect(processed).toHaveProperty('normalizedFilings');
    expect(processed).toHaveProperty('annualFinancialRecords');
    expect(processed).toHaveProperty('timelineEvents');
    expect(processed).toHaveProperty('detectedAnomalies');
    expect(processed).toHaveProperty('warnings');
    expect(processed).toHaveProperty('processingStatistics');
    expect(processed).toHaveProperty('auditTrail');
  });

  it('preserves immutable original records & IDs without mutating inputs', () => {
    expect(Object.isFrozen(processed.originalRecords)).toBe(true);
    expect(Object.isFrozen(processed.originalRecords[6])).toBe(true);
    expect(processed.originalRecords[6].filed).toBe('29/10/2019');
    expect(processed.originalRecords[17].unit).toBe('lakhs');
    expect(processed.originalRecords[14].filed).toBe('2019-06-30');
  });

  it('deduplicates S1081 while retaining original rows in auditTrail', () => {
    expect(processed.processingStatistics.rawRecordCount).toBe(19);
    expect(processed.processingStatistics.uniqueFilingCount).toBe(18);
    expect(processed.processingStatistics.duplicateRecordsCollapsed).toBe(1);

    const dupAudit = processed.auditTrail.filter((a) => a.step === 'DEDUPLICATED');
    expect(dupAudit).toHaveLength(1);
    expect(dupAudit[0].filingId).toBe('S1081');
    expect(dupAudit[0].arrayIndex).toBe(6);
  });

  it('uses revised S1171 for FY 2021-22 and keeps S1166 in auditTrail', () => {
    const fy21 = processed.annualFinancialRecords.find((f) => f.financialYear === '2021-22');
    expect(fy21.filingId).toBe('S1171');
    expect(fy21.revenueInr).toBe(41_290_000);
    expect(fy21.profitInr).toBe(2_980_000);
    expect(fy21.supersededAccounts).toHaveLength(1);
    expect(fy21.supersededAccounts[0].id).toBe('S1166');

    const supAudit = processed.auditTrail.filter((a) => a.step === 'SUPERSEDED');
    expect(supAudit).toHaveLength(1);
    expect(supAudit[0].filingId).toBe('S1166');
  });

  it('computes exact naive vs canonical reconciliation totals and retains S1239 without silent correction', () => {
    expect(processed.processingStatistics.naiveTotals).toEqual({
      count: 10,
      revenueInr: 332_981_000,
      profitInr: 23_317_000,
    });
    expect(processed.processingStatistics.canonicalTotals).toEqual({
      count: 8,
      revenueInr: 271_221_000,
      profitInr: 18_347_000,
    });
    expect(processed.processingStatistics.preventedOverstatement).toEqual({
      revenueInr: 61_760_000,
      profitInr: 4_970_000,
    });

    const fy23 = processed.annualFinancialRecords.find((f) => f.financialYear === '2023-24');
    expect(fy23.revenueInr).toBe(891_000);
    expect(fy23.profitInr).toBe(77_000);
    expect(fy23.isSuspectedUnitAnomaly).toBe(true);
    expect(fy23.hypotheticalCroresRevenueInr).toBe(89_100_000);
  });

  it('keeps FY 2020-21 explicitly MISSING with null values (never 0)', () => {
    const fy20 = processed.annualFinancialRecords.find((f) => f.financialYear === '2020-21');
    expect(fy20.status).toBe('MISSING');
    expect(fy20.revenueInr).toBeNull();
    expect(fy20.profitInr).toBeNull();
    expect(fy20.marginPct).toBeNull();
    expect(fy20.yoyRevenuePct).toBeNull();

    const fy21 = processed.annualFinancialRecords.find((f) => f.financialYear === '2021-22');
    expect(fy21.yoyRevenuePct).toBeNull();

    const gapAudit = processed.auditTrail.filter((a) => a.step === 'GAP_DETECTED');
    expect(gapAudit.map((g) => g.detail.includes('FY 2020-21'))).toEqual([true]);
  });

  it('detects negative profit years, loan date inversion, chronology warnings, and governance', () => {
    const lossYears = processed.annualFinancialRecords
      .filter((f) => f.isNegativeProfit)
      .map((f) => f.financialYear);
    expect(lossYears).toEqual(['2016-17', '2019-20']);

    const anomCodes = processed.detectedAnomalies.map((a) => a.code);
    expect(anomCodes).toContain('DUPLICATE_FILING_AND_DATE_FORMAT');
    expect(anomCodes).toContain('TEMPORAL_LOAN_INVERSION');
    expect(anomCodes).toContain('SUSPECTED_UNIT_MISMATCH');
    expect(anomCodes).toContain('MISSING_ACCOUNTS_YEAR');

    const warnCodes = processed.warnings.map((w) => w.code);
    expect(warnCodes).toContain('NON_ISO_DATE_FORMAT');
    expect(warnCodes).toContain('UNSORTED_CHRONOLOGY');
    expect(warnCodes).toContain('ID_TO_DATE_SEQUENCE_MISMATCH');
    expect(warnCodes).toContain('DELAYED_ACCOUNTS_FILING');
    expect(warnCodes).toContain('MISSING_ANNUAL_RETURNS');
    expect(warnCodes).toContain('NEGATIVE_PROFIT_YEAR');
    expect(warnCodes).toContain('UNUSUAL_FINANCIAL_FLUCTUATION');

    expect(story.loanSummary.dateGapDays).toBe(-204);
    expect(story.governance.currentDirectors).toEqual(['Meera Joshi', 'Farah Khan']);
    expect(story.governance.totalRecordedEquityInr).toBe(4_600_000);
  });

  it('builds dynamic Company Overview KPIs, highlights, and inconclusive health stance without hardcoding', () => {
    expect(story.kpis.latestRevenue.valueInr).toBe(112_460_000);
    expect(story.kpis.latestRevenue.fy).toBe('2024-25');
    expect(story.kpis.latestProfit.valueInr).toBe(10_230_000);
    expect(story.kpis.latestProfit.isLoss).toBe(false);
    expect(story.kpis.profitMargin.marginPct).toBeCloseTo(9.0966, 3);
    expect(story.kpis.revenueGrowth.isDistortedByUnitAnomaly).toBe(true);
    expect(story.kpis.revenueGrowth.cleanBridgeGrowthPct).toBeCloseTo(76.2696, 3);
    expect(story.kpis.totalFilings.rawCount).toBe(19);
    expect(story.kpis.totalFilings.uniqueCount).toBe(18);
    expect(story.kpis.dataQualityIssues.totalIssues).toBeGreaterThanOrEqual(7);

    expect(story.highlights).toHaveLength(5);
    expect(story.highlights.map((h) => h.category)).toEqual([
      'Director Changes',
      'Share Allotment',
      'Shareholder Changes',
      'Loan Activity',
      'Important Annual Filings',
    ]);

    expect(story.financialHealth.stanceLabel).toMatch(/Mixed \/ Inconclusive/i);
    expect(story.financialHealth.positiveTrends.length).toBeGreaterThanOrEqual(3);
    expect(story.financialHealth.negativeAndRiskTrends.length).toBeGreaterThanOrEqual(3);
  });
});
