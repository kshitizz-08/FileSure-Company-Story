import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  BookOpenText,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  FileCode2,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import { AnomalyBadge } from '../components/AnomalyBadge.jsx';
import { Button } from '../components/Button.jsx';
import { Card, CardHeader } from '../components/Card.jsx';
import { CitationBadge } from '../components/CitationBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import {
  buildInteractiveTimelineEvents,
  buildYearByYearSimpleStory,
  filterTimelineEvents,
} from '../utils/timelineUtils.js';

/**
 * Interactive Company Timeline Page:
 * - Chronological filing history with suspicious-date visual alerts
 * - Filters: Financial Year, Filing Type, Filing ID search, Sort Order, Expand/Collapse All
 * - Year-by-year business story in simple English linked directly to FY filter
 */
export function CompanyTimelinePage({ story, onInspect }) {
  const { normalized } = story;

  const allEvents = useMemo(
    () => buildInteractiveTimelineEvents(normalized),
    [normalized]
  );

  const yearByYearStory = useMemo(
    () => buildYearByYearSimpleStory(normalized),
    [normalized]
  );

  const [fyFilter, setFyFilter] = useState('ALL');
  const [formFilter, setFormFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');
  const [expandedIds, setExpandedIds] = useState(() => new Set(['S1190', 'S1171']));
  const [visibleLimit, setVisibleLimit] = useState(25);

  const filteredEvents = useMemo(
    () =>
      filterTimelineEvents(allEvents, {
        fyFilter,
        formFilter,
        searchQuery,
        sortDirection,
      }),
    [allEvents, fyFilter, formFilter, searchQuery, sortDirection]
  );

  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, visibleLimit),
    [filteredEvents, visibleLimit]
  );

  const fyOptions = useMemo(
    () => normalized.annualFinancialRecords.map((r) => r.financialYear),
    [normalized.annualFinancialRecords]
  );

  const formOptions = useMemo(
    () => normalized.formBreakdown.map((f) => f.form),
    [normalized.formBreakdown]
  );

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAllVisible = () => {
    if (expandedIds.size >= filteredEvents.length && filteredEvents.length > 0) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredEvents.map((e) => e.id)));
    }
  };

  const resetFilters = () => {
    setFyFilter('ALL');
    setFormFilter('ALL');
    setSearchQuery('');
  };

  const hasActiveFilters = fyFilter !== 'ALL' || formFilter !== 'ALL' || searchQuery.trim() !== '';

  return (
    <div className="space-y-6">
      {/* 1. Year-by-Year Business Story in Simple English */}
      <Card>
        <CardHeader
          title="Year-by-Year Business Story (Simple English)"
          subtitle="Plain-language annual summary built from actual filings. Click any year card to filter the chronological timeline below."
          icon={BookOpenText}
          iconTone="navy"
        />

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {yearByYearStory.map((item) => {
            const isSelected = fyFilter === item.financialYear;
            const statusTone =
              item.status === 'MISSING'
                ? 'warning'
                : item.status === 'LOSS'
                  ? 'negative'
                  : item.status === 'VERIFY'
                    ? 'warning'
                    : 'positive';

            return (
              <div
                key={item.financialYear}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-[#0B1F3A] bg-[#0B1F3A]/[0.03] ring-1 ring-[#0B1F3A]'
                    : item.status === 'MISSING'
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setFyFilter((prev) =>
                          prev === item.financialYear ? 'ALL' : item.financialYear
                        )
                      }
                      className="inline-flex min-h-[36px] items-center font-mono text-sm font-extrabold text-[#0B1F3A] hover:underline cursor-pointer"
                    >
                      FY {item.financialYear}
                    </button>
                    <AnomalyBadge
                      tone={statusTone}
                      label={
                        item.status === 'MISSING'
                          ? 'Missing Accounts'
                          : item.status === 'LOSS'
                            ? 'Net Loss'
                            : item.status === 'VERIFY'
                              ? 'Verify Decline'
                              : 'Reported'
                      }
                    />
                  </div>

                  <div className="text-xs font-bold text-[#0B1F3A]">{item.headline}</div>
                  <p className="text-xs leading-relaxed text-slate-600">{item.story}</p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                  <div className="flex flex-wrap gap-1">
                    {item.citations.map((id) => (
                      <CitationBadge key={id} filingId={id} onInspect={onInspect} variant="subtle" />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFyFilter((prev) =>
                        prev === item.financialYear ? 'ALL' : item.financialYear
                      )
                    }
                    className="text-[11px] font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                  >
                    {isSelected ? 'Show All FYs' : 'Filter Timeline →'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 2. Interactive Chronological Filing Timeline */}
      <Card>
        <CardHeader
          title={`Chronological Filing Timeline (${filteredEvents.length} of ${allEvents.length} Filings)`}
          subtitle="Ordered strictly by parsed filing date. Suspicious dates and mixed formats are visually flagged without altering original records."
          icon={CalendarClock}
          iconTone="navy"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
              >
                <ArrowDownUp className="h-3.5 w-3.5" />
                <span>{sortDirection === 'asc' ? 'Oldest → Latest' : 'Latest → Oldest'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={expandAllVisible}>
                <ChevronsDownUp className="h-3.5 w-3.5" />
                <span>
                  {expandedIds.size >= filteredEvents.length && filteredEvents.length > 0
                    ? 'Collapse All'
                    : 'Expand All'}
                </span>
              </Button>
            </div>
          }
        />

        {/* Filters Toolbar */}
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search Filing ID */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID (e.g. S1190) or keyword..."
              aria-label="Search filing IDs or details"
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#0B1F3A] placeholder:text-slate-500 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          {/* Filter by Financial Year */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 min-h-[38px]">
            <Filter className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              value={fyFilter}
              onChange={(e) => setFyFilter(e.target.value)}
              aria-label="Filter by financial year"
              className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Financial Years</option>
              {fyOptions.map((fy) => (
                <option key={fy} value={fy}>
                  FY {fy}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Filing Type */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 min-h-[38px]">
            <Filter className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              value={formFilter}
              onChange={(e) => setFormFilter(e.target.value)}
              aria-label="Filter by filing type"
              className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Filing Types</option>
              {formOptions.map((form) => (
                <option key={form} value={form}>
                  {form}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            {hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters} className="w-full sm:w-auto">
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear Filters</span>
              </Button>
            ) : (
              <span className="text-xs text-slate-600">Showing all chronological filings</span>
            )}
          </div>
        </div>

        {/* Chronological Spine */}
        {filteredEvents.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No Timeline Events Match Your Filters"
              description="Adjust your financial year, filing type, or ID search filter to view matching company events."
              actionLabel="Reset Filters"
              onAction={resetFilters}
            />
          </div>
        ) : (
          <>
            <ol className="mt-6 relative space-y-4 border-l-2 border-slate-200 pl-4 sm:pl-6 ml-2 sm:ml-3">
              {visibleEvents.map((ev) => {
              const isExpanded = expandedIds.has(ev.id);
              const nodeColor = ev.hasCriticalDateAnomaly
                ? 'bg-red-600 ring-red-100'
                : ev.hasSuspiciousDate
                  ? 'bg-amber-500 ring-amber-100'
                  : 'bg-[#0B1F3A] ring-slate-100';

              const cardBorder = ev.hasCriticalDateAnomaly
                ? 'border-red-300 bg-red-50/20'
                : ev.hasSuspiciousDate
                  ? 'border-amber-300 bg-amber-50/20'
                  : 'border-slate-200 bg-white';

              return (
                <li key={ev.id} className="relative">
                  {/* Timeline Node Marker */}
                  <span
                    className={`absolute -left-[25px] sm:-left-[33px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white ring-4 ${nodeColor}`}
                    aria-hidden="true"
                  />

                  <div className={`rounded-xl border transition-colors ${cardBorder}`}>
                    {/* Header Row */}
                    <div className="p-4 space-y-2.5">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          <CitationBadge filingId={ev.id} onInspect={onInspect} />
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-[#0B1F3A]">
                            {ev.form}
                          </span>
                          <span
                            className={`font-mono text-xs font-semibold ${
                              ev.hasCriticalDateAnomaly
                                ? 'text-red-700'
                                : ev.hasSuspiciousDate
                                  ? 'text-amber-800'
                                  : 'text-slate-600'
                            }`}
                          >
                            {ev.displayDate} ({ev.rawFiled})
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                            FY: {ev.fyDisplay}
                          </span>
                          {ev.suspiciousDateFlags.map((flag) => (
                            <AnomalyBadge
                              key={flag.label}
                              tone={flag.severity}
                              label={flag.label}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                            {ev.headline}
                          </h3>
                          <p className="text-xs leading-relaxed text-slate-600">{ev.summary}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleExpand(ev.id)}
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? 'Hide' : 'Show'} source details for ${ev.id}`}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer self-start"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              <span>Hide Details</span>
                            </>
                          ) : (
                            <>
                              <ChevronRight className="h-3.5 w-3.5" />
                              <span>Source Details</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expandable Source Filing Details */}
                    {isExpanded && (
                      <div className="border-t border-slate-200/80 bg-slate-50/80 p-4 space-y-3 rounded-b-xl">
                        {ev.suspiciousDateFlags.length > 0 && (
                          <div className="space-y-1.5">
                            {ev.suspiciousDateFlags.map((flag) => (
                              <div
                                key={flag.label}
                                className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
                                  flag.severity === 'critical'
                                    ? 'border-red-200 bg-red-50 text-red-900'
                                    : 'border-amber-200 bg-amber-50 text-amber-950'
                                }`}
                              >
                                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                                <div>
                                  <strong>{flag.label}:</strong> {flag.explanation}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                            <span className="text-slate-500 block">Source Array Position</span>
                            <span className="font-mono font-bold text-[#0B1F3A]">
                              {ev.duplicateIndices.length > 1
                                ? `filings[${ev.duplicateIndices.join('] & filings[')}]`
                                : `filings[${ev.arrayIndex}]`}
                            </span>
                          </div>
                          <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                            <span className="text-slate-500 block">Date Format / Normalized ISO</span>
                            <span className="font-mono font-bold text-[#0B1F3A]">
                              {ev.dateFormat} → {ev.filedIso ?? 'Invalid Date'}
                            </span>
                          </div>
                          <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                            <span className="text-slate-500 block">Audit Disposition</span>
                            <span className="font-mono font-bold text-[#0B1F3A]">
                              {ev.disposition}
                            </span>
                          </div>
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Source Filing JSON
                            </span>
                            <Button variant="secondary" size="sm" onClick={() => onInspect(ev.id)}>
                              <FileCode2 className="h-3.5 w-3.5" />
                              <span>Open Provenance Drawer</span>
                            </Button>
                          </div>
                          <pre className="overflow-x-auto rounded-lg bg-[#0B1F3A] p-3 font-mono text-xs text-slate-100">
                            {JSON.stringify(ev.raw, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
            </ol>
            {filteredEvents.length > visibleLimit && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs">
                <span className="text-slate-600 tabular-nums">
                  Showing {visibleEvents.length} of {filteredEvents.length} timeline events
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setVisibleLimit((n) => n + 25)}
                  >
                    Load Next 25
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setVisibleLimit(filteredEvents.length)}
                  >
                    Show All ({filteredEvents.length})
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
