import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  FileText,
  IndianRupee,
  Percent,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { Card, CardHeader } from '../components/Card.jsx';
import { CitationBadge } from '../components/CitationBadge.jsx';
import { CompanyIdentityCard } from '../components/CompanyIdentityCard.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { EpistemicTag } from '../components/EpistemicTag.jsx';
import { FinancialCharts } from '../components/FinancialCharts.jsx';
import { FinancialHealthIndicators } from '../components/FinancialHealthIndicators.jsx';
import { GovernancePanel } from '../components/GovernancePanel.jsx';
import { ImportantHighlightsSection } from '../components/ImportantHighlightsSection.jsx';
import { MetricCard } from '../components/MetricCard.jsx';
import { ReconciliationBanner } from '../components/ReconciliationBanner.jsx';
import { StoryTimeline } from '../components/StoryTimeline.jsx';
import { formatInr, formatPercent } from '../utils/financialUtils.js';

/**
 * Main Company Overview Page for FileSure:
 * 1. Company Identity
 * 2. Six Financial & Audit KPI Cards
 * 3. Concise Evidence-Based Business Summary (+ Reconciliation & Charts)
 * 4. Important Corporate Highlights
 * 5. Financial Health Indicators (Balanced Positive vs Negative/Inconclusive)
 */
export function StoryOverviewPage({
  story,
  unitMode,
  showDiagnosticOverlay,
  onToggleDiagnostic,
  onInspect,
}) {
  const { normalized, kpis, businessSummary } = story;

  return (
    <div className="space-y-6">
      {/* 1. Company Identity */}
      <CompanyIdentityCard story={story} unitMode={unitMode} onInspect={onInspect} />

      {/* 2. Financial KPI Cards (6 cards in clean 3x2 desktop / 2x3 tablet / 1x6 mobile grid) */}
      <section aria-label="Key Financial and Filing KPIs" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0B1F3A]">
            2. Financial &amp; Registry KPIs (Latest Reported FY {story.latestFy ?? 'N/A'})
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <EpistemicTag type="Reported" />
            <span>From filings</span>
            <span className="text-slate-300">·</span>
            <EpistemicTag type="Calculated" />
            <span>Engine derived</span>
            <span className="text-slate-300">·</span>
            <EpistemicTag type="Interpretation" />
            <span>Analyst context</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* KPI 1: Latest Revenue */}
          <MetricCard
            label={`Latest Revenue (FY ${kpis.latestRevenue.fy})`}
            epistemicType="Reported"
            value={formatInr(kpis.latestRevenue.valueInr, unitMode)}
            subtext={`Raw filing unit: ${kpis.latestRevenue.rawDisplay} · Canonical cumulative: ${formatInr(normalized.reconciliation.canonicalTotals.revenueInr, unitMode)}`}
            icon={TrendingUp}
            accent={kpis.latestRevenue.valueInr !== null ? 'positive' : 'navy'}
            badge={{ tone: kpis.latestRevenue.valueInr !== null ? 'positive' : 'warning', label: 'Reported INR' }}
            citations={[kpis.latestRevenue.filingId].filter(Boolean)}
            onInspect={onInspect}
          />

          {/* KPI 2: Latest Profit or Loss */}
          <MetricCard
            label={`Latest ${kpis.latestProfit.isLoss ? 'Net Loss' : 'Net Profit'} (FY ${kpis.latestProfit.fy})`}
            epistemicType="Reported"
            value={formatInr(kpis.latestProfit.valueInr, unitMode)}
            subtext={`Track record: ${kpis.latestProfit.profitableYearsCount} profitable FYs vs ${kpis.latestProfit.lossYearsCount} loss FYs`}
            icon={IndianRupee}
            accent={kpis.latestProfit.isLoss ? 'negative' : 'positive'}
            badge={{
              tone: kpis.latestProfit.isLoss ? 'negative' : 'positive',
              label: kpis.latestProfit.isLoss ? 'Loss Period' : 'Net Profit',
            }}
            citations={[kpis.latestProfit.filingId].filter(Boolean)}
            onInspect={onInspect}
          />

          {/* KPI 3: Profit Margin */}
          <MetricCard
            label={`Net Profit Margin (FY ${kpis.profitMargin.fy})`}
            epistemicType="Calculated"
            value={
              kpis.profitMargin.marginPct !== null
                ? `${kpis.profitMargin.marginPct.toFixed(2)}%`
                : 'N/A'
            }
            subtext={
              kpis.profitMargin.prevMarginPct != null
                ? `Calculated as profit ÷ revenue (vs ${kpis.profitMargin.prevMarginPct.toFixed(2)}% in FY ${kpis.revenueGrowth.cleanBridgeFromFy})`
                : 'Calculated strictly as profit ÷ revenue'
            }
            icon={Percent}
            accent={
              kpis.profitMargin.marginPct !== null && kpis.profitMargin.marginPct < 0
                ? 'negative'
                : 'positive'
            }
            badge={{ tone: 'navy', label: 'Profit ÷ Revenue' }}
            citations={[kpis.profitMargin.filingId].filter(Boolean)}
            onInspect={onInspect}
          />

          {/* KPI 4: Revenue Growth */}
          <MetricCard
            label={`Revenue Growth (FY ${kpis.latestRevenue.fy})`}
            epistemicType="Calculated"
            value={formatPercent(kpis.revenueGrowth.reportedYoYPct)}
            subtext={
              kpis.revenueGrowth.isDistortedByUnitAnomaly
                ? `YoY distorted by ${kpis.revenueGrowth.distortedSourceId} unit anomaly. Clean ${kpis.revenueGrowth.cleanBridgeFromFy}→${kpis.revenueGrowth.cleanBridgeToFy} span: ${formatPercent(kpis.revenueGrowth.cleanBridgeGrowthPct)} · Multi-yr CAGR (${kpis.revenueGrowth.multiYearStartFy}): ${kpis.revenueGrowth.multiYearCagrPct?.toFixed(2)}%`
                : `YoY growth vs prior FY · Multi-yr CAGR: ${kpis.revenueGrowth.multiYearCagrPct?.toFixed(2)}%`
            }
            icon={TrendingUp}
            accent={kpis.revenueGrowth.isDistortedByUnitAnomaly ? 'warning' : 'positive'}
            badge={
              kpis.revenueGrowth.isDistortedByUnitAnomaly
                ? { tone: 'warning', label: `Distorted by ${kpis.revenueGrowth.distortedSourceId}` }
                : { tone: 'positive', label: 'YoY Growth' }
            }
            citations={kpis.revenueGrowth.citations}
            onInspect={onInspect}
          />

          {/* KPI 5: Total Filings */}
          <MetricCard
            label="Total Statutory Filings"
            epistemicType="Reported + Reconciled"
            value={`${kpis.totalFilings.uniqueCount} Unique (${kpis.totalFilings.rawCount} Raw)`}
            subtext={`${kpis.totalFilings.duplicatesCollapsed} duplicate collapsed · ${kpis.totalFilings.revisionsSuperseded} revised superseded · ${kpis.totalFilings.reportedFys}/${kpis.totalFilings.expectedFys} FYs covered`}
            icon={FileText}
            accent="navy"
            badge={{ tone: 'navy', label: '100% Provenance' }}
            citations={[
              ...new Set([
                ...normalized.duplicateGroups.map((d) => d.id),
                ...normalized.revisionPairs.flatMap((p) => [p.original.id, p.revised.id]),
              ]),
            ]}
            onInspect={onInspect}
          />

          {/* KPI 6: Data-Quality Issues */}
          <MetricCard
            label="Data-Quality Issues Detected"
            epistemicType="Interpretation"
            value={`${kpis.dataQualityIssues.totalIssues} Issues (${kpis.dataQualityIssues.criticalIssues} Critical)`}
            subtext={
              kpis.dataQualityIssues.totalIssues > 0
                ? `${kpis.dataQualityIssues.warningIssues} warnings · Missing FYs: ${kpis.dataQualityIssues.missingFys.join(', ') || 'None'}`
                : 'No data-quality anomalies detected'
            }
            icon={ShieldAlert}
            accent={kpis.dataQualityIssues.criticalIssues > 0 ? 'negative' : 'navy'}
            badge={{
              tone: kpis.dataQualityIssues.criticalIssues > 0 ? 'critical' : 'navy',
              label: `${kpis.dataQualityIssues.criticalIssues} Critical Flags`,
            }}
            citations={[
              ...new Set(
                story.audit.dataQualityIssues.flatMap((i) => i.citations ?? []).slice(0, 4)
              ),
            ]}
            onInspect={onInspect}
          />
        </div>
      </section>

      {/* 3. Concise Evidence-Based Business Summary */}
      <Card>
        <CardHeader
          title="3. Evidence-Based Business Summary"
          subtitle="Concise corporate narrative generated dynamically from reconciled filings, separated from data-quality caveats."
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <EpistemicTag type="Reported + Calculated" />
              <Link
                to="/filings"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50"
              >
                <span>Full Ledger</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          }
        />

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B1F3A]">
                Operating Trajectory (Filing-Backed Summary)
              </span>
              <EpistemicTag type="Reported + Calculated" />
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
              {businessSummary.overviewParagraph}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                Analytical Caveats & Audit Context
              </span>
              <EpistemicTag type="Interpretation" />
            </div>
            <p className="text-xs leading-relaxed text-amber-950">{businessSummary.caveatNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 mr-1">
              Cited Filings:
            </span>
            {businessSummary.citations.map((id) => (
              <CitationBadge key={id} filingId={id} onInspect={onInspect} variant="subtle" />
            ))}
          </div>
        </div>
      </Card>

      {story.hasFinancialAccounts ? (
        <>
          <ReconciliationBanner
            reconciliation={normalized.reconciliation}
            unitMode={unitMode}
            onInspect={onInspect}
          />

          <FinancialCharts
            fiscalYears={normalized.fiscalYears}
            unitMode={unitMode}
            showDiagnosticOverlay={showDiagnosticOverlay}
            onToggleDiagnostic={onToggleDiagnostic}
          />
        </>
      ) : (
        <EmptyState
          title="No Complete Financial Accounts Available"
          description="This dataset contains no complete Accounts filings with valid units, revenue, and profit. Missing or invalid financial figures are never replaced with zero."
        />
      )}

      {/* 4. Important Highlights */}
      <ImportantHighlightsSection highlights={story.highlights} onInspect={onInspect} />

      {/* 5. Financial Health Indicators */}
      <FinancialHealthIndicators
        financialHealth={story.financialHealth}
        onInspect={onInspect}
      />

      {/* Intelligent Company Story & Chronological Era View */}
      <StoryTimeline
        intelligentStory={story.intelligentStory}
        chapters={story.chapters}
        onInspect={onInspect}
      />

      <GovernancePanel
        governance={story.governance}
        loanSummary={story.loanSummary}
        missingAnnualReturnFys={normalized.missingAnnualReturnFys}
        unitMode={unitMode}
        onInspect={onInspect}
      />
    </div>
  );
}
