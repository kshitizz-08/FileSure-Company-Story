import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { AnomalyBadge } from './AnomalyBadge.jsx';
import { Card, CardHeader } from './Card.jsx';
import { CitationBadge } from './CitationBadge.jsx';
import { EpistemicTag } from './EpistemicTag.jsx';

/**
 * Section 5: Evidence-Based Financial Health Indicators.
 * Explicitly balances positive trends against negative trends, missing statements,
 * and unresolved anomalies without making an unsupported overall health claim.
 */
export function FinancialHealthIndicators({ financialHealth, onInspect }) {
  return (
    <Card>
      <CardHeader
        title="5. Financial Health Indicators & Evidence Assessment"
        subtitle="Balanced evaluation separating observed profitability trends from unresolved balance-sheet, debt, and data-quality risks."
        icon={AlertTriangle}
        iconTone="warning"
        action={<EpistemicTag type="Interpretation" />}
      />

      {/* Explicit Stance Banner — Never claims unconditional health */}
      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>Assessment Stance: {financialHealth.stanceLabel}</span>
          </div>
          <AnomalyBadge tone="warning" label="Inconclusive Without Balance Sheet" />
        </div>
        <p className="text-xs leading-relaxed text-amber-950/90">
          {financialHealth.stanceExplanation}
        </p>
      </div>

      {/* Positive vs Negative / Risk Trends Grid */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Positive Indicators */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-200/70 pb-2.5">
            <div className="flex items-center gap-2 text-emerald-900 font-display text-sm font-bold">
              <TrendingUp className="h-4 w-4 text-emerald-700" />
              <span>Positive Financial Trends Observed</span>
            </div>
            <AnomalyBadge tone="positive" label={`${financialHealth.positiveTrends.length} Signals`} />
          </div>

          <div className="space-y-2.5">
            {financialHealth.positiveTrends.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-emerald-200/80 bg-white p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-xs font-bold text-[#0B1F3A]">{item.title}</h4>
                  <EpistemicTag type={item.epistemicType} />
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {item.citations.map((id) => (
                    <CitationBadge key={id} filingId={id} onInspect={onInspect} variant="subtle" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Negative Trends & Unresolved Risks */}
        <div className="rounded-xl border border-red-200 bg-red-50/30 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-red-200/70 pb-2.5">
            <div className="flex items-center gap-2 text-red-950 font-display text-sm font-bold">
              <TrendingDown className="h-4 w-4 text-red-700" />
              <span>Negative Trends, Gaps & Unresolved Risks</span>
            </div>
            <AnomalyBadge
              tone="critical"
              label={`${financialHealth.negativeAndRiskTrends.length} Risks`}
            />
          </div>

          <div className="space-y-2.5">
            {financialHealth.negativeAndRiskTrends.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-red-200/80 bg-white p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-xs font-bold text-[#0B1F3A]">{item.title}</h4>
                  <EpistemicTag type={item.epistemicType} />
                </div>
                <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {item.citations.map((id) => (
                    <CitationBadge key={id} filingId={id} onInspect={onInspect} variant="subtle" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
