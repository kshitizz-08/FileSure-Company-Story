import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const readSource = (relativePath) =>
  readFileSync(resolve(process.cwd(), relativePath), 'utf8');

describe('Responsive Design & Accessibility Guardrails', () => {
  it('enforces horizontal overflow clipping, global focus-visible ring, and reduced-motion rules in CSS', () => {
    const css = readSource('src/styles/index.css');
    expect(css).toContain('overflow-x: clip');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion: reduce');
  });

  it('provides keyboard skip navigation, lg+ desktop nav breakpoint, and toggle state in Layout', () => {
    const layout = readSource('src/components/Layout.jsx');
    expect(layout).toContain('Skip to main content');
    expect(layout).toContain('id="main-content"');
    expect(layout).toContain('aria-pressed={unitMode === opt.value}');
    expect(layout).toContain('lg:flex');
    expect(layout).toContain('h-11 w-11');
  });

  it('supports Escape key closing and focus restoration in FilingProvenanceDrawer', () => {
    const drawer = readSource('src/components/FilingProvenanceDrawer.jsx');
    expect(drawer).toContain('Escape');
    expect(drawer).toContain('closeButtonRef');
    expect(drawer).toContain('previousFocusRef');
    expect(drawer).toContain('h-11 w-11');
  });

  it('exposes accessible live-region log and labeled controls in AnalystPanel', () => {
    const panel = readSource('src/components/AnalystPanel.jsx');
    expect(panel).toContain('role="log"');
    expect(panel).toContain('aria-live="polite"');
    expect(panel).toContain('aria-label=');
  });

  it('provides accessible chart regions, compact mobile ticks, and toggle aria-pressed states', () => {
    const charts = readSource('src/components/FinancialCharts.jsx');
    const analytics = readSource('src/pages/FinancialAnalyticsPage.jsx');

    expect(charts).toContain('aria-pressed={showDiagnosticOverlay}');
    expect(charts).toContain('role="img"');
    expect(charts).toContain('width={54}');
    expect(charts).toContain('width={46}');
    expect(charts).toContain('angle={-25}');

    const chartImgs = analytics.match(/role="img"/g) ?? [];
    expect(chartImgs.length).toBe(5);
    expect(analytics).toContain('aria-pressed={selectedPreset === preset.id}');
    expect(analytics).toContain('aria-pressed={active}');
    expect(analytics).toContain('aria-pressed={clampExtremeGrowth}');
    expect(analytics).toContain('min-h-[38px]');
    expect(analytics).not.toContain('text-slate-400');
  });

  it('ensures accessible toggle/expand semantics, tablet grids, and >=4.5:1 label contrast across pages', () => {
    const dq = readSource('src/pages/DataQualityPage.jsx');
    const ledger = readSource('src/pages/FilingsLedgerPage.jsx');
    const timeline = readSource('src/pages/CompanyTimelinePage.jsx');
    const storyTimeline = readSource('src/components/StoryTimeline.jsx');
    const highlights = readSource('src/components/ImportantHighlightsSection.jsx');
    const overview = readSource('src/pages/StoryOverviewPage.jsx');
    const citation = readSource('src/components/CitationBadge.jsx');
    const button = readSource('src/components/Button.jsx');
    const metric = readSource('src/components/MetricCard.jsx');

    expect(highlights).toContain('lg:grid-cols-3 xl:grid-cols-5');
    expect(storyTimeline).toContain('role="group"');
    expect(storyTimeline).toContain('aria-pressed={epistemicFilter');

    expect(dq).toContain('aria-pressed={active}');
    expect(dq).toContain('aria-pressed={manualOnly}');
    expect(dq).toContain('aria-expanded={showScoreFormula}');
    expect(dq).toContain('aria-expanded={showAuditTrail}');
    expect(dq).toContain('md:grid-cols-3 lg:grid-cols-5');
    expect(dq).not.toContain('text-slate-400');

    expect(ledger).toContain('md:grid-cols-3 lg:grid-cols-5');
    expect(ledger).toContain('aria-label={`${isExpanded ? \'Hide\' : \'Expand\'} details for filing ${row.id}`}');
    expect(ledger).toContain('aria-label={`${isExpanded ? \'Hide\' : \'Compare\'} details for filing ${row.id}`}');
    expect(ledger).toContain('min-h-[36px]');

    expect(timeline).toContain('aria-pressed={isSelected}');
    expect(timeline).toContain('aria-label={`${isExpanded ? \'Hide\' : \'Show\'} source details for ${ev.id}`}');
    expect(timeline).toContain('min-h-[36px]');
    expect(timeline).not.toContain('text-slate-400');

    expect(overview).toContain('min-h-[36px]');
    expect(overview).not.toContain('text-slate-400');

    expect(citation).toContain('min-h-[32px]');
    expect(citation).toContain('aria-label={`Inspect raw JSON provenance for ${filingId}`}');
    expect(button).toContain('min-h-[38px]');
    expect(button).toContain('min-h-[44px]');
    expect(metric).toContain('text-slate-600');
  });
});
