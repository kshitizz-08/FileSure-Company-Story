import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadFilingsJson, processFilingsDataset } from '../src/services/filingService.js';
import { runForensicAudit } from '../src/services/auditService.js';
import { buildCompanyStory } from '../src/services/storyService.js';
import { buildExplorerRows } from '../src/utils/filingExplorerUtils.js';
import { buildInteractiveTimelineEvents } from '../src/utils/timelineUtils.js';
import { buildDataQualityCatalog } from '../src/utils/dataQualityCenterUtils.js';
import { buildAnalyticsSeries } from '../src/utils/analyticsUtils.js';

describe('Reliability & Graceful Error Handling (All 12 Scenarios)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('1 & 12. Handles missing JSON file (HTTP 404) and browser network loading errors cleanly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404 })
    );
    await expect(loadFilingsJson('/filings.json')).rejects.toMatchObject({
      code: 'MISSING_JSON_FILE',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    );
    await expect(loadFilingsJson('/filings.json')).rejects.toMatchObject({
      code: 'NETWORK_LOAD_ERROR',
    });
  });

  it('2. Handles malformed JSON syntax and invalid JSON root structures cleanly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => {
          throw new SyntaxError('Unexpected token }');
        },
      })
    );
    await expect(loadFilingsJson('/filings.json')).rejects.toMatchObject({
      code: 'MALFORMED_JSON',
    });

    expect(() => processFilingsDataset({ company: 'No Array', filings: 'invalid' })).toThrow(
      /must be an array/
    );
  });

  it('3. Handles empty filings array gracefully across all services without crashing', () => {
    const emptyPayload = { company: 'Empty Entity Pvt Ltd', filings: [] };
    const processed = processFilingsDataset(emptyPayload);
    const audit = runForensicAudit(processed);
    const story = buildCompanyStory(processed, audit);

    expect(processed.hasAnyFilings).toBe(false);
    expect(processed.annualFinancialRecords).toEqual([]);
    expect(processed.warnings.some((w) => w.code === 'EMPTY_FILINGS_ARRAY')).toBe(true);
    expect(story.hasAnyFilings).toBe(false);
    expect(story.hasFinancialAccounts).toBe(false);
    expect(buildExplorerRows(processed)).toEqual([]);
    expect(buildInteractiveTimelineEvents(processed)).toEqual([]);
    expect(buildDataQualityCatalog(processed)).toEqual([]);
  });

  it('4, 5, 6. Never crashes on one incomplete record, unknown unit, or invalid date, and never coerces missing values to 0', () => {
    const mixedPayload = {
      company: 'Resilient Packaging Ltd',
      filings: [
        {
          id: 'S1001',
          form: 'Incorporation',
          filed: '2020-05-01',
          financial_year: null,
          directors: ['Asha'],
          capital_inr: 100000,
        },
        {
          id: 'S1002',
          form: 'Accounts',
          filed: '2021-10-15',
          financial_year: '2020-21',
          unit: 'lakhs',
          revenue: 50,
          profit: -5,
        },
        {
          id: 'S1003',
          form: 'Accounts',
          filed: '31/02/2022', // invalid date
          financial_year: '2021-22',
          unit: 'billions', // unknown unit
          revenue: null, // missing value
          profit: 12,
        },
        {
          id: 'S1004',
          form: 'Accounts',
          filed: '2023-10-15',
          financial_year: '2022-23',
          unit: 'crores',
          revenue: 2.5,
          profit: 0.3,
        },
      ],
    };

    const processed = processFilingsDataset(mixedPayload);
    const audit = runForensicAudit(processed);
    const story = buildCompanyStory(processed, audit);

    expect(processed.recordErrors.length).toBeGreaterThanOrEqual(3);
    expect(processed.processingStatistics.invalidOrIncompleteRecordsCount).toBe(1);

    const fy21 = processed.annualFinancialRecords.find((r) => r.financialYear === '2021-22');
    expect(fy21.status).toBe('INCOMPLETE');
    expect(fy21.revenueInr).toBeNull();
    expect(fy21.profitInr).toBeNull();

    // Valid records still normalize accurately and skip null/incomplete values
    expect(processed.reconciliation.canonicalTotals).toEqual({
      count: 2,
      revenueInr: 30_000_000, // 50L + 2.5Cr
      profitInr: 2_500_000, // -5L + 0.3Cr
    });

    const series = buildAnalyticsSeries(
      processed.annualFinancialRecords,
      processed.annualFinancialRecords.map((r) => r.financialYear),
      'lakhs',
      false
    );
    expect(series.rows.find((r) => r.financialYear === '2021-22').revenueScaled).toBeNull();
    expect(story.hasFinancialAccounts).toBe(true);
    expect(buildExplorerRows(processed)).toHaveLength(4);
    expect(buildInteractiveTimelineEvents(processed)).toHaveLength(4);
  });

  it('7, 9, 10, 11. Handles duplicates, negative profits, revised records, and missing FYs together', () => {
    const payload = {
      company: 'Edge Case Corp',
      filings: [
        { id: 'S1', form: 'Accounts', filed: '2020-10-10', financial_year: '2019-20', unit: 'lakhs', revenue: 20, profit: -4 },
        { id: 'S1', form: 'Accounts', filed: '10/10/2020', financial_year: '2019-20', unit: 'lakhs', revenue: 20, profit: -4 },
        // Missing 2020-21
        { id: 'S2', form: 'Accounts', filed: '2022-10-10', financial_year: '2021-22', unit: 'lakhs', revenue: 30, profit: 3 },
        { id: 'S3', form: 'Accounts', filed: '2022-11-20', financial_year: '2021-22', unit: 'lakhs', revenue: 35, profit: 2.5, note: 'Revised' },
      ],
    };

    const processed = processFilingsDataset(payload);
    expect(processed.processingStatistics.duplicateRecordsCollapsed).toBe(1);
    expect(processed.processingStatistics.revisedAccountsSuperseded).toBe(1);
    expect(processed.missingAccountsFys).toEqual(['2020-21']);
    expect(processed.processingStatistics.negativeProfitYearsCount).toBe(1);
    expect(processed.reconciliation.canonicalTotals).toEqual({
      count: 2,
      revenueInr: 5_500_000,
      profitInr: -150_000,
    });
  });

  it('8. Processes very long filing histories (1,000+ filings across 40+ years) quickly in O(N)', () => {
    const filings = [
      {
        id: 'S0001',
        form: 'Incorporation',
        filed: '1985-06-01',
        financial_year: null,
        directors: ['Founder A', 'Founder B'],
        capital_inr: 100000,
      },
    ];

    for (let i = 0; i < 1000; i += 1) {
      const year = 1985 + (i % 40);
      const fy = `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
      filings.push({
        id: `S${String(i + 2).padStart(4, '0')}`,
        form: i % 3 === 0 ? 'Accounts' : i % 3 === 1 ? 'Annual return' : 'Director joined',
        filed: `${year + 1}-10-15`,
        financial_year: i % 3 === 2 ? null : fy,
        ...(i % 3 === 0 ? { unit: 'lakhs', revenue: 100 + i, profit: 10 } : {}),
        ...(i % 3 === 1 ? { shareholders: 2 + (i % 10) } : {}),
        ...(i % 3 === 2 ? { name: `Director ${i}` } : {}),
      });
    }

    const startMs = performance.now();
    const processed = processFilingsDataset({ company: 'Long History Corp', filings });
    const audit = runForensicAudit(processed);
    const story = buildCompanyStory(processed, audit);
    const elapsedMs = performance.now() - startMs;

    expect(processed.rawCount).toBe(1001);
    expect(story.company).toBe('Long History Corp');
    expect(elapsedMs).toBeLessThan(1000);
  });
});
