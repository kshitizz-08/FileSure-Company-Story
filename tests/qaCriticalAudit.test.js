import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { processFilingsDataset, loadAndProcessFilings } from '../src/services/filingService.js';
import { runForensicAudit } from '../src/services/auditService.js';
import { buildCompanyStory } from '../src/services/storyService.js';
import { answerAnalystQuestion } from '../src/services/analystService.js';
import {
  calculateCagrPct,
  calculateNetMarginPct,
  calculatePeriodChange,
  formatInr,
  safeNormalizeToInr,
} from '../src/utils/financialUtils.js';
import { deriveFinancialYear, enumerateFinancialYears, diffDays } from '../src/utils/dateUtils.js';
import { buildYearByYearSimpleStory } from '../src/utils/timelineUtils.js';
import { buildDataQualityCatalog } from '../src/utils/dataQualityCenterUtils.js';
import { buildChartExplanations } from '../src/utils/analyticsUtils.js';
import { Layout } from '../src/components/Layout.jsx';
import { StoryOverviewPage } from '../src/pages/StoryOverviewPage.jsx';
import { CompanyTimelinePage } from '../src/pages/CompanyTimelinePage.jsx';
import { FinancialAnalyticsPage } from '../src/pages/FinancialAnalyticsPage.jsx';
import { FilingsLedgerPage } from '../src/pages/FilingsLedgerPage.jsx';
import { DataQualityPage } from '../src/pages/DataQualityPage.jsx';
import { AnalystPage } from '../src/pages/AnalystPage.jsx';
import { FilingProvenanceDrawer } from '../src/components/FilingProvenanceDrawer.jsx';
import { LoadingSkeleton } from '../src/components/LoadingSkeleton.jsx';
import { EmptyState } from '../src/components/EmptyState.jsx';
import { ErrorBoundary } from '../src/components/ErrorBoundary.jsx';

const rawJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/filings.json'), 'utf-8')
);

function buildFullStory(payload = rawJson) {
  const normalized = processFilingsDataset(payload);
  const audit = runForensicAudit(normalized);
  return buildCompanyStory(normalized, audit);
}

describe('QA Critical Financial & Validation Suite', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads original JSON cleanly via loadAndProcessFilings and computes deterministic totals', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => structuredClone(rawJson),
      })
    );

    const processed = await loadAndProcessFilings('/filings.json');
    expect(processed.company).toBe('Tarangini Packaging Private Limited');
    expect(processed.rawCount).toBe(19);
    expect(processed.uniqueCount).toBe(18);
    expect(processed.reconciliation.canonicalTotals).toEqual({
      count: 8,
      revenueInr: 271_221_000,
      profitInr: 18_347_000,
    });
  });

  it('handles unit conversions, zero/negative edge cases, margins, and CAGR precisely', () => {
    expect(safeNormalizeToInr(0, 'crores')).toEqual({ ok: true, valueInr: 0, error: null });
    expect(safeNormalizeToInr(-22.6, 'lakhs')).toEqual({
      ok: true,
      valueInr: -2_260_000,
      error: null,
    });
    expect(safeNormalizeToInr(NaN, 'lakhs').ok).toBe(false);
    expect(safeNormalizeToInr(null, 'rupees').valueInr).toBeNull();
    expect(safeNormalizeToInr(10, 'usd').ok).toBe(false);

    // Zero denominator margin stays null (never NaN/Infinity); turnaround growth uses |prev|
    expect(calculateNetMarginPct(500_000, 0)).toBeNull();
    expect(calculatePeriodChange(100, 0)).toEqual({ absoluteDiff: 100, pctChange: null });
    expect(calculatePeriodChange(-100, -400)).toEqual({
      absoluteDiff: 300,
      pctChange: 75,
    });
    expect(calculateCagrPct(-100, 200, 3)).toBeNull();
    expect(formatInr(1_000_000, 'auto')).toBe('₹10.00 L');
    expect(formatInr(10_000_000, 'auto')).toBe('₹1.00 Cr');
  });

  it('enforces leap-year date validation, FY boundary Apr 1 / Mar 31, and 200-year range cap', () => {
    expect(deriveFinancialYear('2024-02-29')).toBe('2023-24');
    expect(deriveFinancialYear('2024-03-31')).toBe('2023-24');
    expect(deriveFinancialYear('2024-04-01')).toBe('2024-25');
    expect(diffDays('2020-01-20', '2019-06-30')).toBe(-204);
    expect(() => enumerateFinancialYears('1700-71', '2025-26')).toThrow(/200-year safety limit/);
  });

  it('answers specific filing ID lookups (S1001, S1077, S1266, S9999) without crashing', () => {
    const story = buildFullStory(rawJson);

    const inc = answerAnalystQuestion('Tell me about filing S1001', story);
    expect(inc.groundingStatus).toBe('VERIFIED');
    expect(inc.citations).toEqual(['S1001']);
    expect(inc.answer).toContain('Meera Joshi');

    const latest = answerAnalystQuestion('Inspect S1266', story);
    expect(latest.groundingStatus).toBe('VERIFIED');
    expect(latest.citations).toEqual(['S1266']);
    expect(latest.answer).toContain('9.10%');

    const missingId = answerAnalystQuestion('What is S9999?', story);
    expect(missingId.groundingStatus).toBe('UNAVAILABLE_IN_DATASET');
    expect(missingId.citations).toEqual([]);
  });

  it('survives incomplete, zero-revenue, partial-incorporation, and loan-free datasets across all utilities', () => {
    const weirdPayload = {
      company: 'Edge Diagnostics Pvt Ltd',
      filings: [
        {
          id: 'E101',
          form: 'Incorporation',
          filed: '2022-05-10',
          financial_year: null,
          directors: null,
          capital_inr: null,
        },
        {
          id: 'E102',
          form: 'Accounts',
          filed: '2023-10-20',
          financial_year: '2022-23',
          unit: 'lakhs',
          revenue: 0,
          profit: -2.5,
        },
        {
          id: 'E103',
          form: 'Accounts',
          filed: '2024-10-20',
          financial_year: '2023-24',
          unit: 'unknown_unit',
          revenue: null,
          profit: 5,
        },
      ],
    };

    const story = buildFullStory(weirdPayload);
    const fyStory = buildYearByYearSimpleStory(story.normalized);
    const catalog = buildDataQualityCatalog(story.normalized);
    const explanations = buildChartExplanations(story.normalized.annualFinancialRecords);

    expect(fyStory.find((s) => s.financialYear === '2023-24').headline).toMatch(/Incomplete FY/);
    expect(catalog.length).toBeGreaterThan(0);
    expect(explanations.marginTrend).toContain('N/A');

    // Analyst handles missing FY 2023-24/2021-22/loan gracefully
    expect(answerAnalystQuestion('Tell me about E103', story).groundingStatus).toBe('ANOMALY_CONFLICT');
    expect(answerAnalystQuestion('Was the loan repaid?', story).groundingStatus).toBe('UNAVAILABLE_IN_DATASET');
    expect(answerAnalystQuestion('What about FY 2023-24?', story).groundingStatus).toBe('MISSING_DATA_FLAGGED');
  });

  it('renders every React page, drawer, empty state, and skeleton with zero React console errors or warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const story = buildFullStory(rawJson);
    const chatMock = {
      messages: [
        {
          id: 'welcome',
          role: 'assistant',
          text: 'Ready.',
          citations: ['S1001', 'S1001'], // deliberately test citation key deduplication
          groundingStatus: 'VERIFIED',
        },
      ],
      suggestedQuestions: ['What happened in FY 2020-21?'],
      askQuestion: () => {},
      clearChat: () => {},
      exportMarkdown: () => '# Export',
    };

    const routes = [
      ['/', createElement(StoryOverviewPage, { story, unitMode: 'auto', showDiagnosticOverlay: false, onToggleDiagnostic: () => {}, onInspect: () => {} })],
      ['/timeline', createElement(CompanyTimelinePage, { story, onInspect: () => {} })],
      ['/analytics', createElement(FinancialAnalyticsPage, { story, unitMode: 'auto', onInspect: () => {} })],
      ['/filings', createElement(FilingsLedgerPage, { story, unitMode: 'auto', showDiagnosticOverlay: false, onToggleDiagnostic: () => {}, onInspect: () => {} })],
      ['/data-quality', createElement(DataQualityPage, { story, onInspect: () => {} })],
      ['/analyst', createElement(AnalystPage, { chat: chatMock, onInspect: () => {} })],
    ];

    for (const [path, element] of routes) {
      const html = renderToString(
        createElement(
          MemoryRouter,
          { initialEntries: [path] },
          createElement(Layout, { story, unitMode: 'auto', onUnitModeChange: () => {} }, element)
        )
      );
      expect(html).toContain('Tarangini Packaging Private Limited');
    }

    // Drawer & Skeleton & Empty-dataset overview
    const drawerHtml = renderToString(
      createElement(FilingProvenanceDrawer, {
        filingId: 'S1081',
        records: story.normalized.rawRecords.filter((r) => r.id === 'S1081'),
        onClose: () => {},
      })
    );
    expect(drawerHtml).toContain('S1081');

    const emptyStory = buildFullStory({ company: 'Zero Filings Co', filings: [] });
    const emptyOverviewHtml = renderToString(
      createElement(
        MemoryRouter,
        null,
        createElement(StoryOverviewPage, {
          story: emptyStory,
          unitMode: 'auto',
          showDiagnosticOverlay: false,
          onToggleDiagnostic: () => {},
          onInspect: () => {},
        })
      )
    );
    expect(emptyOverviewHtml).toContain('Zero Filings Co');
    expect(renderToString(createElement(LoadingSkeleton))).toContain('Loading');
    expect(renderToString(createElement(EmptyState, { title: 'Empty', description: 'None' }))).toContain('Empty');
    expect(
      renderToString(createElement(ErrorBoundary, null, createElement('div', null, 'OK')))
    ).toContain('OK');
    expect(ErrorBoundary.getDerivedStateFromError(new Error('Boom'))).toEqual({
      hasError: true,
      errorMessage: 'Boom',
    });

    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
