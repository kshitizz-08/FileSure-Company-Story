import { ArrowRight, ShieldCheck } from 'lucide-react';
import { formatInr } from '../utils/financialUtils.js';
import { Card, CardHeader } from './Card.jsx';
import { CitationBadge } from './CitationBadge.jsx';

/**
 * Dynamic Reconciliation Bridge demonstrating prevented double-counting across
 * duplicate records and superseded filings using deterministic values from filingService.
 */
export function ReconciliationBanner({ reconciliation, unitMode, onInspect }) {
  const {
    naiveTotals,
    canonicalTotals,
    preventedOverstatement,
    duplicateExclusion = { ids: [], revenueInr: 0, profitInr: 0 },
    supersededExclusion = { ids: [], revisedIds: [], revenueInr: 0, profitInr: 0 },
  } = reconciliation;

  const citationIds = [
    ...new Set([
      ...duplicateExclusion.ids,
      ...supersededExclusion.ids,
      ...supersededExclusion.revisedIds,
    ]),
  ];

  return (
    <Card>
      <CardHeader
        title="INR Normalization & Ledger Reconciliation Bridge"
        subtitle={
          <>
            Distinguishes <strong>Reported</strong> raw totals from <strong>Calculated</strong>{' '}
            canonical totals by excluding duplicates and superseded accounts without mutating{' '}
            <code className="font-mono">S1239</code>.
          </>
        }
        icon={ShieldCheck}
        iconTone="positive"
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            {citationIds.map((id) => (
              <CitationBadge key={id} filingId={id} onInspect={onInspect} />
            ))}
          </div>
        }
      />

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
          <div className="text-xs font-semibold text-slate-600">
            Naive Raw Sum ({naiveTotals.count} rows)
          </div>
          <div className="mt-1 font-display text-lg font-extrabold text-[#0B1F3A] tabular-nums">
            {formatInr(naiveTotals.revenueInr, unitMode)}
          </div>
          <div className="text-xs text-slate-600 tabular-nums mt-0.5">
            Profit: {formatInr(naiveTotals.profitInr, unitMode)}
          </div>
        </div>

        <div className="rounded-lg bg-red-50/70 border border-red-200 p-3.5">
          <div className="text-xs font-semibold text-red-900">
            Less Duplicate ({duplicateExclusion.ids.join(', ') || 'None'})
          </div>
          <div className="mt-1 font-display text-lg font-extrabold text-red-700 tabular-nums">
            -{formatInr(duplicateExclusion.revenueInr, unitMode)}
          </div>
          <div className="text-xs text-red-700 tabular-nums mt-0.5">
            Profit: -{formatInr(duplicateExclusion.profitInr, unitMode)}
          </div>
        </div>

        <div className="rounded-lg bg-amber-50/80 border border-amber-200 p-3.5">
          <div className="text-xs font-semibold text-amber-900">
            Less Superseded ({supersededExclusion.ids.join(', ') || 'None'})
          </div>
          <div className="mt-1 font-display text-lg font-extrabold text-amber-800 tabular-nums">
            -{formatInr(supersededExclusion.revenueInr, unitMode)}
          </div>
          <div className="text-xs text-amber-800 tabular-nums mt-0.5">
            Profit: -{formatInr(supersededExclusion.profitInr, unitMode)}
          </div>
        </div>

        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5">
          <div className="flex items-center gap-1 text-xs font-bold text-emerald-900">
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            <span>Canonical ({canonicalTotals.count} Reported FYs)</span>
          </div>
          <div className="mt-1 font-display text-lg font-extrabold text-emerald-900 tabular-nums">
            {formatInr(canonicalTotals.revenueInr, unitMode)}
          </div>
          <div className="text-xs text-emerald-800 tabular-nums mt-0.5">
            Profit: {formatInr(canonicalTotals.profitInr, unitMode)} (Saved{' '}
            {formatInr(preventedOverstatement.revenueInr, unitMode)})
          </div>
        </div>
      </div>
    </Card>
  );
}
