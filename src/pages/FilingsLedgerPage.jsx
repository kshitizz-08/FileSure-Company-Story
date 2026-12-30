import { Fragment, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  FileCode2,
  FileSpreadsheet,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import { AnomalyBadge } from '../components/AnomalyBadge.jsx';
import { Button } from '../components/Button.jsx';
import { Card, CardHeader } from '../components/Card.jsx';
import { CitationBadge } from '../components/CitationBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { EpistemicTag } from '../components/EpistemicTag.jsx';
import {
  buildExplorerRows,
  filterAndSortExplorerRows,
} from '../utils/filingExplorerUtils.js';
import { formatExactInr, formatInr, formatPercent } from '../utils/financialUtils.js';

function ExpandableComparisonPanel({ row, onInspect }) {
  return (
    <div className="space-y-4">
      {/* Warnings Banner if any */}
      {row.warnings.length > 0 && (
        <div className="space-y-1.5">
          {row.warnings.map((w) => (
            <div
              key={w.label}
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                w.severity === 'critical'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : w.severity === 'negative'
                    ? 'border-red-200 bg-red-50/70 text-red-900'
                    : w.severity === 'navy'
                      ? 'border-slate-300 bg-white text-[#0B1F3A]'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <div>
                <strong>{w.label}:</strong> {w.detail}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Side-by-Side Original JSON vs Normalized Interpretation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Original Preserved JSON */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <span className="font-display text-xs font-bold text-[#0B1F3A]">
                Original Filing JSON (filings[{row.arrayIndex}])
              </span>
              <EpistemicTag type="Reported" />
            </div>
            <Button variant="secondary" size="sm" onClick={() => onInspect(row.id)}>
              <FileCode2 className="h-3.5 w-3.5" />
              <span>Full Provenance</span>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded bg-slate-50 border border-slate-200/80 p-2">
              <span className="text-slate-500 block">Raw Filed String</span>
              <span className="font-mono font-bold text-[#0B1F3A]">
                "{row.rawFiled}" ({row.dateFormat})
              </span>
            </div>
            <div className="rounded bg-slate-50 border border-slate-200/80 p-2">
              <span className="text-slate-500 block">Declared FY Field</span>
              <span className="font-mono font-bold text-[#0B1F3A]">
                {row.declaredFy ?? 'null'}
              </span>
            </div>
          </div>

          <pre className="overflow-x-auto rounded-lg bg-[#0B1F3A] p-3 font-mono text-xs text-slate-100">
            {JSON.stringify(row.raw, null, 2)}
          </pre>
        </div>

        {/* Right: Normalized Interpretation & Calculation Trace */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <span className="font-display text-xs font-bold text-[#0B1F3A]">
                Normalized Interpretation & Source Trace
              </span>
              <EpistemicTag type="Calculated" />
            </div>
            <AnomalyBadge tone={row.processingStatusTone} label={row.processingStatusLabel} />
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between gap-4 rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
              <span className="text-slate-500">Normalized ISO Date</span>
              <span className="font-mono font-bold text-[#0B1F3A]">
                {row.filedIso} ({row.displayDate})
              </span>
            </div>
            <div className="flex justify-between gap-4 rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2">
              <span className="text-slate-500">Effective Indian FY</span>
              <span className="font-mono font-bold text-[#0B1F3A]">{row.fyDisplay}</span>
            </div>
            {row.normalizedFields.map((field) => (
              <div
                key={field.label}
                className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4 rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2"
              >
                <span className="text-slate-500">{field.label}</span>
                <span className="font-mono font-semibold text-[#0B1F3A] sm:text-right tabular-nums">
                  {field.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Filing Explorer Page:
 * - Searchable, filterable, sortable table displaying all 19 original filings
 * - Inline expandable Original JSON vs Normalized Interpretation panel for every row
 * - Traceable Canonical Financial Years summary table
 * - Responsive mobile stacked cards with identical expandable panels
 */
export function FilingsLedgerPage({
  story,
  unitMode,
  showDiagnosticOverlay,
  onToggleDiagnostic,
  onInspect,
}) {
  const { normalized } = story;

  const explorerRows = useMemo(
    () => buildExplorerRows(normalized, unitMode),
    [normalized, unitMode]
  );

  const [idSearch, setIdSearch] = useState('');
  const [typeSearch, setTypeSearch] = useState('');
  const [fyFilter, setFyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const PAGE_SIZE = 25;
  const [sortMode, setSortMode] = useState('date_asc');
  const [expandedKeys, setExpandedKeys] = useState(() => new Set(['S1081-6', 'S1171-13']));
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllRows, setShowAllRows] = useState(false);

  const filteredRows = useMemo(
    () =>
      filterAndSortExplorerRows(explorerRows, {
        idSearch,
        typeSearch,
        fyFilter,
        statusFilter,
        sortMode,
      }),
    [explorerRows, idSearch, typeSearch, fyFilter, statusFilter, sortMode]
  );

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    if (showAllRows || filteredRows.length <= PAGE_SIZE) return filteredRows;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage, showAllRows]);

  const fyOptions = useMemo(
    () => normalized.annualFinancialRecords.map((r) => r.financialYear),
    [normalized.annualFinancialRecords]
  );

  const toggleExpand = (rowKey) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) {
        next.delete(rowKey);
      } else {
        next.add(rowKey);
      }
      return next;
    });
  };

  const toggleExpandAll = () => {
    if (expandedKeys.size >= filteredRows.length && filteredRows.length > 0) {
      setExpandedKeys(new Set());
    } else {
      setExpandedKeys(new Set(filteredRows.map((r) => r.rowKey)));
    }
  };

  const cycleDateSort = () => {
    setSortMode((prev) =>
      prev === 'date_asc' ? 'date_desc' : prev === 'date_desc' ? 'array' : 'date_asc'
    );
  };

  const resetFilters = () => {
    setIdSearch('');
    setTypeSearch('');
    setFyFilter('ALL');
    setStatusFilter('ALL');
  };

  const hasFilters =
    idSearch.trim() !== '' ||
    typeSearch.trim() !== '' ||
    fyFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const sortLabel =
    sortMode === 'date_asc'
      ? 'Date: Oldest → Latest'
      : sortMode === 'date_desc'
        ? 'Date: Latest → Oldest'
        : 'Original JSON Order';

  return (
    <div className="space-y-6">
      {/* 1. Primary Filing Explorer Table (All 19 Original Filings) */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 space-y-4">
          <CardHeader
            title={`Filing Explorer (${filteredRows.length} of ${normalized.rawCount} Original Filings)`}
            subtitle="Every original record preserved verbatim. Expand any row to compare the original JSON record alongside its normalized INR interpretation."
            icon={FileSpreadsheet}
            iconTone="navy"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={cycleDateSort}>
                  <ArrowDownUp className="h-3.5 w-3.5" />
                  <span>{sortLabel}</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={toggleExpandAll}>
                  <ChevronsDownUp className="h-3.5 w-3.5" />
                  <span>
                    {expandedKeys.size >= filteredRows.length && filteredRows.length > 0
                      ? 'Collapse All'
                      : 'Expand All'}
                  </span>
                </Button>
              </div>
            }
          />

          {/* Search & Filter Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {/* Search by Filing ID */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={idSearch}
                onChange={(e) => setIdSearch(e.target.value)}
                placeholder="Search Filing ID (e.g. S1081)"
                aria-label="Search by filing ID"
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#0B1F3A] placeholder:text-slate-500 focus:border-[#0B1F3A] focus:outline-none"
              />
            </div>

            {/* Search by Filing Type */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={typeSearch}
                onChange={(e) => setTypeSearch(e.target.value)}
                placeholder="Search Filing Type (e.g. Loan)"
                aria-label="Search by filing type"
                list="filing-form-options"
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#0B1F3A] placeholder:text-slate-500 focus:border-[#0B1F3A] focus:outline-none"
              />
              <datalist id="filing-form-options">
                {normalized.formBreakdown.map((f) => (
                  <option key={f.form} value={f.form} />
                ))}
              </datalist>
            </div>

            {/* Filter by Financial Year */}
            <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 min-h-[38px]">
              <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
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

            {/* Filter Duplicates / Revised / Anomalies */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status or anomaly"
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Filings ({normalized.rawCount})</option>
              <option value="DUPLICATES">Duplicate Records (S1081)</option>
              <option value="REVISED">Revised / Superseded (S1166/S1171)</option>
              <option value="ANOMALIES">Anomaly Warnings Only</option>
            </select>

            {/* Clear Filters */}
            <div className="flex items-center justify-end">
              {hasFilters ? (
                <Button variant="secondary" size="sm" onClick={resetFilters} className="w-full">
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Filters</span>
                </Button>
              ) : (
                <span className="text-xs text-slate-500">
                  {normalized.duplicateGroups.length} duplicate · {normalized.revisionPairs.length} revised
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Desktop 6-Column Table + Expandable Comparison Panel */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">Filing ID</th>
                <th className="px-4 py-3">Filing Type</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={cycleDateSort}
                    className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <span>Filing Date</span>
                    <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Financial Year</th>
                <th className="px-4 py-3">Key Information</th>
                <th className="px-4 py-3">Processing Status & Warnings</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRows.map((row) => {
                const isExpanded = expandedKeys.has(row.rowKey);
                return (
                  <Fragment key={row.rowKey}>
                    <tr
                      onClick={() => toggleExpand(row.rowKey)}
                      className={`cursor-pointer transition-colors ${
                        row.disposition === 'DUPLICATE_EXCLUDED'
                          ? 'bg-red-50/30 hover:bg-red-50/50'
                          : row.disposition === 'SUPERSEDED'
                            ? 'bg-amber-50/30 hover:bg-amber-50/50'
                            : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#0B1F3A]">{row.id}</span>
                          <span className="font-mono text-[10px] text-slate-600">
                            [{row.arrayIndex}]
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 font-semibold text-[#0B1F3A] whitespace-nowrap">
                        {row.form}
                      </td>

                      <td className="px-4 py-3 font-mono whitespace-nowrap">
                        <div className={row.isNonIsoDate ? 'font-bold text-red-700' : 'text-[#0B1F3A]'}>
                          {row.rawFiled}
                        </div>
                        {row.isNonIsoDate && (
                          <div className="text-[10px] text-slate-500">ISO: {row.filedIso}</div>
                        )}
                      </td>

                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {row.declaredFy ? (
                          <span className="font-semibold text-[#0B1F3A]">{row.declaredFy}</span>
                        ) : (
                          <span className="text-slate-500">null ({row.effectiveFy})</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-slate-700 tabular-nums">
                        {row.keyInformation}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <AnomalyBadge
                            tone={row.processingStatusTone}
                            label={row.processingStatusLabel}
                          />
                          {row.warnings
                            .filter(
                              (w) =>
                                w.label !== 'Duplicate Record (Excluded)' &&
                                !w.label.startsWith('Superseded') &&
                                w.label !== 'Revised Filing (Active)'
                            )
                            .map((w) => (
                              <AnomalyBadge key={w.label} tone={w.severity} label={w.label} />
                            ))}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpand(row.rowKey);
                          }}
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? 'Hide' : 'Expand'} details for filing ${row.id}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-100 cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              <span>Hide</span>
                            </>
                          ) : (
                            <>
                              <ChevronRight className="h-3.5 w-3.5" />
                              <span>Expand</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/90">
                        <td colSpan={7} className="p-4 sm:p-5 border-b border-slate-200">
                          <ExpandableComparisonPanel row={row} onInspect={onInspect} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Friendly Single-Column Cards + Expandable Comparison Panel */}
        <div className="divide-y divide-slate-200 md:hidden">
          {paginatedRows.map((row) => {
            const isExpanded = expandedKeys.has(row.rowKey);
            return (
              <div
                key={row.rowKey}
                className={`p-4 space-y-2.5 ${
                  row.disposition !== 'CANONICAL' ? 'bg-amber-50/30' : 'bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-sm font-extrabold text-[#0B1F3A]">
                        {row.id}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        filings[{row.arrayIndex}]
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-700 mt-0.5">{row.form}</div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toggleExpand(row.rowKey)}
                    aria-expanded={isExpanded}
                    aria-label={`${isExpanded ? 'Hide' : 'Compare'} details for filing ${row.id}`}
                  >
                    {isExpanded ? (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <ChevronRight className="h-3.5 w-3.5" />
                        <span>Compare</span>
                      </>
                    )}
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded bg-slate-50 border border-slate-200/80 p-2">
                    <span className="text-[10px] font-bold uppercase text-slate-600 block">
                      Filing Date
                    </span>
                    <span className={`font-mono font-semibold ${row.isNonIsoDate ? 'text-red-700' : 'text-[#0B1F3A]'}`}>
                      {row.rawFiled}
                    </span>
                  </div>
                  <div className="rounded bg-slate-50 border border-slate-200/80 p-2">
                    <span className="text-[10px] font-bold uppercase text-slate-600 block">
                      Financial Year
                    </span>
                    <span className="font-mono font-semibold text-[#0B1F3A]">{row.fyDisplay}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-700 tabular-nums">{row.keyInformation}</div>

                <div className="flex flex-wrap gap-1">
                  <AnomalyBadge tone={row.processingStatusTone} label={row.processingStatusLabel} />
                  {row.warnings
                    .filter(
                      (w) =>
                        w.label !== 'Duplicate Record (Excluded)' &&
                        !w.label.startsWith('Superseded') &&
                        w.label !== 'Revised Filing (Active)'
                    )
                    .map((w) => (
                      <AnomalyBadge key={w.label} tone={w.severity} label={w.label} />
                    ))}
                </div>

                {isExpanded && (
                  <div className="pt-2 border-t border-slate-200">
                    <ExpandableComparisonPanel row={row} onInspect={onInspect} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filteredRows.length === 0 && (
          <div className="p-4">
            <EmptyState
              title="No Filings Match Your Filters"
              description="No original filings match your current ID search, filing type, financial year, or status filter."
              actionLabel="Reset Search & Filters"
              onAction={resetFilters}
            />
          </div>
        )}

        {filteredRows.length > PAGE_SIZE && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs">
            <span className="text-slate-600 tabular-nums">
              {showAllRows
                ? `Showing all ${filteredRows.length} filings`
                : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(safePage * PAGE_SIZE, filteredRows.length)} of ${filteredRows.length} filings`}
            </span>
            <div className="flex items-center gap-2">
              {!showAllRows && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowAllRows((v) => !v)}
              >
                {showAllRows ? `Paginate (${PAGE_SIZE}/page)` : 'Show All'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* 2. Source-Traceable Canonical Financial Year Summary */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200">
          <CardHeader
            title="Source-Traceable Canonical Financial Year Summary"
            subtitle="Every displayed financial figure links directly to its active source filing ID (deduplicating S1081 and using revised S1171 over S1166)."
            action={
              normalized.fiscalYears.some((f) => f.isSuspectedUnitAnomaly) ? (
                <Button
                  variant={showDiagnosticOverlay ? 'amber' : 'secondary'}
                  size="sm"
                  aria-pressed={showDiagnosticOverlay}
                  onClick={onToggleDiagnostic}
                >
                  {showDiagnosticOverlay ? 'Hide S1239 Crores Check' : 'Show S1239 Crores Check'}
                </Button>
              ) : null
            }
          />
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3">FY</th>
                <th className="px-4 py-3">Source ID</th>
                <th className="px-4 py-3">Raw Value & Unit</th>
                <th className="px-4 py-3 text-right">Normalized Revenue</th>
                <th className="px-4 py-3 text-right">Normalized Profit</th>
                <th className="px-4 py-3 text-right">Margin</th>
                <th className="px-4 py-3 text-right">Rev YoY</th>
                <th className="px-4 py-3">Shareholders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {normalized.fiscalYears.map((fy) => {
                if (fy.status !== 'REPORTED') {
                  return (
                    <tr key={fy.financialYear} className="bg-amber-50/50">
                      <td className="px-4 py-3 font-mono font-bold text-[#0B1F3A]">
                        {fy.financialYear}
                      </td>
                      <td className="px-4 py-3">
                        {fy.filingId ? (
                          <CitationBadge filingId={fy.filingId} onInspect={onInspect} />
                        ) : (
                          <span className="font-mono text-slate-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-amber-900 font-medium" colSpan={6}>
                        {fy.status === 'INCOMPLETE'
                          ? `Incomplete / Unknown Unit in ${fy.filingId} — values preserved strictly as null, never 0`
                          : `Missing Accounts Filing (FY ${fy.financialYear} kept strictly null, never 0)`}
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={fy.financialYear} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#0B1F3A]">
                      {fy.financialYear}
                    </td>
                    <td className="px-4 py-3">
                      <CitationBadge filingId={fy.filingId} onInspect={onInspect} />
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {fy.rawRevenue} / {fy.rawProfit} ({fy.rawUnit})
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#0B1F3A]">
                      <div>
                        {unitMode === 'auto'
                          ? formatExactInr(fy.revenueInr)
                          : formatInr(fy.revenueInr, unitMode)}
                      </div>
                      {showDiagnosticOverlay && fy.isSuspectedUnitAnomaly && (
                        <div className="text-[11px] font-normal text-amber-800">
                          If Cr: {formatInr(fy.hypotheticalCroresRevenueInr, 'crores')}
                        </div>
                      )}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-bold ${
                        fy.profitInr < 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {unitMode === 'auto'
                        ? formatExactInr(fy.profitInr)
                        : formatInr(fy.profitInr, unitMode)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#0B1F3A]">
                      {fy.marginPct !== null ? `${fy.marginPct.toFixed(2)}%` : 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                      {fy.yoyRevenuePct !== null ? formatPercent(fy.yoyRevenuePct) : 'N/A*'}
                    </td>
                    <td className="px-4 py-3">
                      {fy.annualReturnFiling ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#0B1F3A]">
                            {fy.shareholders}
                          </span>
                          <CitationBadge
                            filingId={fy.annualReturnFiling.id}
                            onInspect={onInspect}
                            variant="subtle"
                          />
                        </span>
                      ) : (
                        <span className="text-slate-600">Missing AR</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Canonical FY Cards */}
        <div className="divide-y divide-slate-200 md:hidden">
          {normalized.fiscalYears.map((fy) => (
            <div key={fy.financialYear} className="p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#0B1F3A]">FY {fy.financialYear}</span>
                {fy.filingId ? (
                  <CitationBadge filingId={fy.filingId} onInspect={onInspect} />
                ) : (
                  <AnomalyBadge tone="warning" label="Missing FY" />
                )}
              </div>
              {fy.status !== 'REPORTED' && (
                <div className="rounded bg-amber-50 border border-amber-200 px-2.5 py-2 text-amber-900">
                  {fy.status === 'INCOMPLETE'
                    ? `Incomplete / unsupported unit in ${fy.filingId} — values kept null, never 0.`
                    : `Missing Accounts filing (FY ${fy.financialYear} kept null, never 0).`}
                </div>
              )}
              {fy.status === 'REPORTED' && (
                <div className="grid grid-cols-2 gap-2 tabular-nums">
                  <div className="rounded bg-slate-50 border border-slate-200/80 p-2">
                    <span className="text-slate-500 block">Revenue</span>
                    <span className="font-mono font-bold text-[#0B1F3A]">
                      {formatInr(fy.revenueInr, unitMode)}
                    </span>
                  </div>
                  <div className="rounded bg-slate-50 border border-slate-200/80 p-2">
                    <span className="text-slate-500 block">
                      Profit ({fy.marginPct !== null ? `${fy.marginPct.toFixed(1)}%` : 'N/A'})
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        fy.profitInr < 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatInr(fy.profitInr, unitMode)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
