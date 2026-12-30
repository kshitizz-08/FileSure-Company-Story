import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Clock, FileCode2 } from 'lucide-react';
import { EPISTEMIC_CATEGORIES } from '../services/storyService.js';
import { AnomalyBadge } from './AnomalyBadge.jsx';
import { Button } from './Button.jsx';
import { Card, CardHeader } from './Card.jsx';
import { CitationBadge } from './CitationBadge.jsx';
import { EpistemicTag } from './EpistemicTag.jsx';

const TAG_TONE = {
  emerald: 'positive',
  indigo: 'navy',
  amber: 'warning',
  rose: 'negative',
};

function ReferencePill({ item, onInspect }) {
  if (!item?.filingId) return null;
  return (
    <button
      type="button"
      onClick={() => onInspect?.(item.filingId)}
      title={`Inspect source filing ${item.filingId} (FY ${item.financialYear ?? 'N/A'})`}
      className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[#0B1F3A]/20 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0B1F3A] transition-colors hover:bg-[#0B1F3A] hover:text-white cursor-pointer"
    >
      <FileCode2 className="h-3 w-3 shrink-0 opacity-75" />
      <span>
        {item.filingId}
        {item.financialYear ? ` · FY ${item.financialYear}` : ''}
      </span>
    </button>
  );
}

/**
 * Intelligent Company Story section:
 * - 1-Minute Executive Business Brief
 * - 8 evidence-based sections (beginnings -> irregularities) in plain business English
 * - Strict 4-way epistemic filter: Verified Fact | Calculated Trend | Possible Explanation | Needs Manual Verification
 * - Inline [Filing ID · FY] traceability on every statement
 * - Optional collapsible 5-era chronological chapters
 */
export function StoryTimeline({ intelligentStory, chapters, onInspect }) {
  const [epistemicFilter, setEpistemicFilter] = useState('ALL');
  const [showEraChapters, setShowEraChapters] = useState(false);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Intelligent Company Story (Plain-English Filing Narrative)"
          subtitle="Evidence-based summary written for business owners. Every claim cites its filing ID & FY and distinguishes verified MCA facts from calculations, possible explanations, and unverified items."
          icon={BookOpen}
          iconTone="navy"
          action={
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-[#0B1F3A]">
              <Clock className="h-3.5 w-3.5 text-emerald-700" />
              <span>{intelligentStory.readingTimeLabel}</span>
            </span>
          }
        />

        {/* One-Minute Brief Box */}
        <div className="mt-4 rounded-xl border border-[#0B1F3A]/15 bg-[#0B1F3A]/[0.025] p-4 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B1F3A]">
            One-Minute Executive Brief
          </div>
          <div className="space-y-2">
            {intelligentStory.oneMinuteBrief.map((item, idx) => (
              <div
                key={`brief-${idx}`}
                className="flex flex-col gap-1.5 rounded-lg border border-slate-200/80 bg-white p-3 text-xs sm:text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EpistemicTag type={item.epistemicCategory} />
                  <div className="flex flex-wrap gap-1">
                    {item.references.map((r, rIdx) => (
                      <ReferencePill key={`${r.filingId}-${rIdx}`} item={r} onInspect={onInspect} />
                    ))}
                  </div>
                </div>
                <p className="text-slate-700 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 4-Category Epistemic Filter Strip */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2 border-y border-slate-100 py-3"
          role="group"
          aria-label="Filter story statements by evidence type"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mr-1">
            Filter Evidence Layer:
          </span>
          <button
            type="button"
            aria-pressed={epistemicFilter === 'ALL'}
            onClick={() => setEpistemicFilter('ALL')}
            className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              epistemicFilter === 'ALL'
                ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            All Layers
          </button>
          {EPISTEMIC_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={epistemicFilter === cat}
              onClick={() => setEpistemicFilter((prev) => (prev === cat ? 'ALL' : cat))}
              className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                epistemicFilter === cat
                  ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* 8 Concise Structured Story Sections */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {intelligentStory.sections.map((section) => {
            const visibleStatements =
              epistemicFilter === 'ALL'
                ? section.statements
                : section.statements.filter((s) => s.epistemicCategory === epistemicFilter);

            if (visibleStatements.length === 0) return null;

            return (
              <section
                key={section.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
              >
                <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2">
                  <span className="rounded bg-[#0B1F3A] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                    {section.number}
                  </span>
                  <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                    {section.title}
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {visibleStatements.map((stmt, idx) => (
                    <div
                      key={`${section.id}-st-${idx}`}
                      className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <EpistemicTag type={stmt.epistemicCategory} />
                        <div className="flex flex-wrap gap-1">
                          {stmt.references.map((r, rIdx) => (
                            <ReferencePill
                              key={`${r.filingId}-${r.financialYear}-${rIdx}`}
                              item={r}
                              onInspect={onInspect}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700">{stmt.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Collapsible Chronological Era View */}
        {chapters?.length > 0 && (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">
                Chronological Era Breakdown ({chapters.length} Eras)
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowEraChapters((v) => !v)}
              >
                <span>{showEraChapters ? 'Hide Era View' : 'Show Chronological Era View'}</span>
                {showEraChapters ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>

            {showEraChapters && (
              <ol className="mt-4 relative space-y-4 border-l-2 border-slate-200 pl-5 ml-2">
                {chapters.map((chapter, index) => (
                  <li key={chapter.id} className="relative">
                    <span className="absolute -left-[28px] top-4 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#0B1F3A] text-[10px] font-bold text-white shadow-xs">
                      {index + 1}
                    </span>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[11px] font-semibold text-slate-500">
                            {chapter.era}
                          </span>
                          <h4 className="font-display text-sm font-bold text-[#0B1F3A] mt-0.5">
                            {chapter.title}
                          </h4>
                        </div>
                        <AnomalyBadge
                          tone={TAG_TONE[chapter.tagTone] ?? 'navy'}
                          label={chapter.tag}
                          showIcon={false}
                        />
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-slate-700">
                        {chapter.narrative}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {[...new Set(chapter.citations)].map((id) => (
                          <CitationBadge key={id} filingId={id} onInspect={onInspect} />
                        ))}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
