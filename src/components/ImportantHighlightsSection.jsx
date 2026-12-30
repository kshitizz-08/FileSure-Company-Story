import { Layers } from 'lucide-react';
import { Card, CardHeader } from './Card.jsx';
import { CitationBadge } from './CitationBadge.jsx';
import { EpistemicTag } from './EpistemicTag.jsx';

/**
 * Section 4: Important Highlights covering Director Changes, Share Allotment,
 * Shareholder Changes, Loan Activity, and Important Annual Filings.
 */
export function ImportantHighlightsSection({ highlights, onInspect }) {
  return (
    <Card>
      <CardHeader
        title="4. Important Corporate & Statutory Highlights"
        subtitle="Key governance, equity, debt, and annual-filing milestones derived from verified records."
        icon={Layers}
        iconTone="navy"
      />

      <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {highlights.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-colors hover:bg-white min-w-0"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  {item.category}
                </span>
                <EpistemicTag type={item.epistemicType} />
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[#0B1F3A] leading-snug">
                  {item.title}
                </h3>
                <div className="mt-1 font-mono text-xs font-semibold text-emerald-800">
                  {item.metric}
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-600">{item.detail}</p>
            </div>

            <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-200/70 pt-2.5">
              {[...new Set(item.citations)].map((id) => (
                <CitationBadge key={id} filingId={id} onInspect={onInspect} variant="subtle" />
              ))}
            </div>
          </article>
        ))}
      </div>
    </Card>
  );
}
