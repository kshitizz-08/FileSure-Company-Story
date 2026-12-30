import { Building2, Calendar, FileCheck2 } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateUtils.js';
import { formatInr } from '../utils/financialUtils.js';
import { Card, CardHeader } from './Card.jsx';
import { CitationBadge } from './CitationBadge.jsx';
import { EpistemicTag } from './EpistemicTag.jsx';

/**
 * Section 1: Company Identity & Filings Scope card.
 * Displays Company Name, Incorporation Date, Evidence-Based Overview, and Latest Available FY
 * with explicit Reported vs Calculated labels.
 */
export function CompanyIdentityCard({ story, unitMode, onInspect }) {
  const { kpis, governance } = story;

  return (
    <Card>
      <CardHeader
        title="1. Company Identity & Filing Profile"
        subtitle="Entity metadata and statutory coverage derived strictly from uploaded records."
        icon={Building2}
        iconTone="navy"
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <EpistemicTag type="Reported" />
            {story.incorporationFilingId && (
              <CitationBadge filingId={story.incorporationFilingId} onInspect={onInspect} />
            )}
            {story.latestFilingId && (
              <CitationBadge filingId={story.latestFilingId} onInspect={onInspect} />
            )}
          </div>
        }
      />

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Identity Fields */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Registered Entity Name
              </span>
              <EpistemicTag type="Reported" />
            </div>
            <div className="mt-1 font-display text-base font-extrabold text-[#0B1F3A]">
              {story.company}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Calendar className="h-3 w-3" />
                Incorporated
              </span>
              <EpistemicTag type="Reported" />
            </div>
            <div className="mt-1 font-display text-sm font-bold text-[#0B1F3A]">
              {story.incorporationDateIso
                ? formatDisplayDate(story.incorporationDateIso)
                : '—'}
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-500">
              {story.incorporationDateIso}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <FileCheck2 className="h-3 w-3" />
                Latest Available FY
              </span>
              <EpistemicTag type="Reported" />
            </div>
            <div className="mt-1 font-display text-sm font-bold text-[#0B1F3A]">
              FY {story.latestFy ?? '—'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {kpis.totalFilings.reportedFys} of {kpis.totalFilings.expectedFys} FYs reported
            </div>
          </div>
        </div>

        {/* Company Overview Summary */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Company Overview
              </span>
              <EpistemicTag type="Calculated" />
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
              {story.identityOverview}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-slate-100 pt-3 text-xs">
            <div>
              <span className="text-slate-500 block">Active Directors</span>
              <span className="font-semibold text-[#0B1F3A]">
                {governance.currentDirectors.join(', ')}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Recorded Equity</span>
              <span className="font-semibold text-[#0B1F3A] tabular-nums">
                {formatInr(governance.totalRecordedEquityInr, unitMode)}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-slate-500 block">Latest Shareholders</span>
              <span className="font-semibold text-[#0B1F3A]">
                {governance.annualReturns[governance.annualReturns.length - 1]?.shareholders ?? '—'}{' '}
                (FY {governance.annualReturns[governance.annualReturns.length - 1]?.financialYear ?? '—'})
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
