import { AnomalyBadge } from './AnomalyBadge.jsx';
import { CitationBadge } from './CitationBadge.jsx';
import { EpistemicTag } from './EpistemicTag.jsx';

/**
 * Financial KPI card supporting Reported vs Calculated epistemic tags,
 * semantic colors (emerald positive, red negative, amber warning, deep navy neutral),
 * and source citations.
 */
export function MetricCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'navy',
  epistemicType,
  badge,
  citations = [],
  onInspect,
}) {
  const accentStyle = {
    navy: 'bg-[#0B1F3A]/8 text-[#0B1F3A]',
    positive: 'bg-emerald-50 text-emerald-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    negative: 'bg-red-50 text-red-700',
    rose: 'bg-red-50 text-red-700',
    warning: 'bg-amber-50 text-amber-700',
    amber: 'bg-amber-50 text-amber-700',
  }[accent] ?? 'bg-[#0B1F3A]/8 text-[#0B1F3A]';

  const valueColor =
    accent === 'negative' || accent === 'rose'
      ? 'text-red-700'
      : accent === 'positive' || accent === 'emerald'
        ? 'text-emerald-800'
        : 'text-[#0B1F3A]';

  return (
    <div className="fs-card fs-card-hover flex flex-col justify-between p-4 sm:p-5 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <span className="block text-[11px] font-bold tracking-wider text-slate-600 uppercase">
            {label}
          </span>
          {epistemicType && <EpistemicTag type={epistemicType} />}
        </div>
        {Icon && (
          <span className={`rounded-lg p-1.5 shrink-0 ${accentStyle}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>

      <div className="mt-3">
        <div
          className={`font-display text-2xl font-extrabold tracking-tight tabular-nums ${valueColor}`}
        >
          {value}
        </div>
        {subtext && <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{subtext}</p>}
      </div>

      {(badge || citations.length > 0) && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div>{badge && <AnomalyBadge tone={badge.tone} label={badge.label} />}</div>
          <div className="flex flex-wrap gap-1">
            {[...new Set(citations)].map((id) => (
              <CitationBadge key={id} filingId={id} onInspect={onInspect} variant="subtle" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
