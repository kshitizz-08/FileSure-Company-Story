import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileCode2,
  Filter,
  FlaskConical,
  Layers,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { AnomalyBadge } from '../components/AnomalyBadge.jsx';
import { Button } from '../components/Button.jsx';
import { Card, CardHeader } from '../components/Card.jsx';
import { CitationBadge } from '../components/CitationBadge.jsx';
import {
  buildDataQualityCatalog,
  calculatePrototypeDataQualityScore,
  CLASSIFICATIONS,
  DATA_CLEANING_METHODOLOGY,
  filterDataQualityCatalog,
  SEVERITIES,
} from '../utils/dataQualityCenterUtils.js';

const SEVERITY_TONE = {
  High: 'critical',
  Medium: 'warning',
  Low: 'navy',
};

const CLASSIFICATION_STYLE = {
  'Data-Quality Problem': {
    headerBg: 'border-red-200 bg-red-50/70',
    headerText: 'text-red-950',
    Icon: ShieldAlert,
    badgeTone: 'critical',
  },
  'Actual Business Event': {
    headerBg: 'border-emerald-200 bg-emerald-50/70',
    headerText: 'text-emerald-950',
    Icon: BriefcaseBusiness,
    badgeTone: 'positive',
  },
  'Potential Business Risk': {
    headerBg: 'border-amber-200 bg-amber-50/70',
    headerText: 'text-amber-950',
    Icon: AlertTriangle,
    badgeTone: 'warning',
  },
};

function IssueDetailCard({ item, onInspect }) {
  return (
    <Card padding="p-4" hover className="space-y-3">
      {/* 1. Issue title + 2. Severity + Classification */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-600">
              {item.issueType}
            </span>
            <AnomalyBadge
              tone={CLASSIFICATION_STYLE[item.classification]?.badgeTone ?? 'info'}
              label={item.classification}
              showIcon={false}
            />
          </div>
          <h4 className="font-display text-sm font-bold text-[#0B1F3A] leading-snug">
            {item.title}
          </h4>
        </div>

        <AnomalyBadge
          tone={SEVERITY_TONE[item.severity] ?? 'info'}
          label={`Severity: ${item.severity}`}
        />
      </div>

      {/* 3. Related Filing IDs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-100 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Related Filings:
          </span>
          {item.relatedFilingIds.map((id) => (
            <CitationBadge key={id} filingId={id} onInspect={onInspect} />
          ))}
        </div>
        {item.relatedFilingIds[0] && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onInspect(item.relatedFilingIds[0])}
            className="text-[11px]"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>Trace Raw JSON</span>
          </Button>
        )}
      </div>

      {/* 4. Original Reported Value */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
        <div className="font-bold uppercase tracking-wider text-[10px] text-slate-500 mb-1">
          Original Reported Value (Verbatim Source)
        </div>
        <div className="font-mono text-[11px] leading-relaxed text-[#0B1F3A] break-words">
          {item.originalReportedValue}
        </div>
      </div>

      {/* 5. Detected & 6. Handling */}
      <div className="grid grid-cols-1 gap-2.5 text-xs md:grid-cols-2">
        <div className="rounded-lg border border-slate-200/80 bg-white p-3">
          <div className="font-bold text-[#0B1F3A] mb-1">What the Application Detected</div>
          <p className="text-slate-600 leading-relaxed">{item.detectedDescription}</p>
        </div>

        <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/30 p-3">
          <div className="font-bold text-emerald-900 mb-1">How the Application Handled It</div>
          <p className="text-slate-700 leading-relaxed">{item.handlingDescription}</p>
        </div>
      </div>

      {/* 7. Manual Verification Necessity */}
      <div
        className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
          item.manualVerification.required
            ? 'border-amber-200 bg-amber-50/70 text-amber-950'
            : 'border-emerald-200 bg-emerald-50/50 text-emerald-950'
        }`}
      >
        {item.manualVerification.required ? (
          <UserCheck className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
        )}
        <div>
          <strong>Manual Verification: {item.manualVerification.statusLabel}</strong> —{' '}
          {item.manualVerification.reason}
        </div>
      </div>
    </Card>
  );
}

/**
 * Data Quality Center:
 * - Transparent Experimental Prototype Quality Index with documented formula (never claimed official)
 * - 3-Way Separation: Data-Quality Problems | Actual Business Events | Potential Business Risks
 * - Filters by Severity, Classification, Issue Type, Manual Verification, and Filing ID search
 * - Full 7-field anomaly traceability + Data-Cleaning Methodology + Pipeline Audit Trail
 */
export function DataQualityPage({ story, onInspect }) {
  const { normalized, audit } = story;

  const catalog = useMemo(() => buildDataQualityCatalog(normalized), [normalized]);
  const qualityIndex = useMemo(
    () => calculatePrototypeDataQualityScore(normalized),
    [normalized]
  );

  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [classificationFilter, setClassificationFilter] = useState('ALL');
  const [issueTypeFilter, setIssueTypeFilter] = useState('ALL');
  const [manualOnly, setManualOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showScoreFormula, setShowScoreFormula] = useState(true);
  const [showAuditTrail, setShowAuditTrail] = useState(false);

  const issueTypes = useMemo(
    () => [...new Set(catalog.map((c) => c.issueType))],
    [catalog]
  );

  const filteredItems = useMemo(
    () =>
      filterDataQualityCatalog(catalog, {
        severityFilter,
        classificationFilter,
        issueTypeFilter,
        manualOnly,
        searchQuery,
      }),
    [catalog, severityFilter, classificationFilter, issueTypeFilter, manualOnly, searchQuery]
  );

  const countsByClassification = useMemo(() => {
    const map = {};
    for (const cls of CLASSIFICATIONS) {
      map[cls] = catalog.filter((c) => c.classification === cls).length;
    }
    return map;
  }, [catalog]);

  const countsBySeverity = useMemo(() => {
    const map = {};
    for (const sev of SEVERITIES) {
      map[sev] = catalog.filter((c) => c.severity === sev).length;
    }
    return map;
  }, [catalog]);

  const resetFilters = () => {
    setSeverityFilter('ALL');
    setClassificationFilter('ALL');
    setIssueTypeFilter('ALL');
    setManualOnly(false);
    setSearchQuery('');
  };

  const hasFilters =
    severityFilter !== 'ALL' ||
    classificationFilter !== 'ALL' ||
    issueTypeFilter !== 'ALL' ||
    manualOnly ||
    searchQuery.trim() !== '';

  const visibleClassifications =
    classificationFilter === 'ALL' ? CLASSIFICATIONS : [classificationFilter];

  return (
    <div className="space-y-6">
      {/* 1. Header & Experimental Prototype Data-Quality Index */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <CardHeader
            title="Data Quality Center & Forensic Audit Matrix"
            subtitle="Every detected anomaly, statutory restatement, missing period, and unit discrepancy is documented below with verbatim source values and raw JSON traceability."
            icon={ShieldAlert}
            iconTone="navy"
          />

          {/* Three-Way Separation Quick Summary Pills */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {CLASSIFICATIONS.map((cls) => {
              const cfg = CLASSIFICATION_STYLE[cls];
              const ClsIcon = cfg.Icon;
              const active = classificationFilter === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setClassificationFilter((prev) => (prev === cls ? 'ALL' : cls))}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                      : `${cfg.headerBg} hover:brightness-98`
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <ClsIcon className={`h-4 w-4 ${active ? 'text-white' : cfg.headerText}`} />
                    <span className="font-display text-lg font-extrabold tabular-nums">
                      {countsByClassification[cls]}
                    </span>
                  </div>
                  <div
                    className={`mt-2 text-xs font-bold leading-snug ${
                      active ? 'text-white' : cfg.headerText
                    }`}
                  >
                    {cls}s
                  </div>
                </button>
              );
            })}
          </div>

          {/* Severity Quick Counts */}
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
            <span className="font-bold uppercase tracking-wider text-slate-600 mr-1">
              Severity Breakdown:
            </span>
            <AnomalyBadge tone="critical" label={`High: ${countsBySeverity.High}`} />
            <AnomalyBadge tone="warning" label={`Medium: ${countsBySeverity.Medium}`} />
            <AnomalyBadge tone="navy" label={`Low: ${countsBySeverity.Low}`} />
          </div>
        </Card>

        {/* Transparent Prototype Quality Index (Explicitly NOT official FileSure rating) */}
        <Card className="lg:col-span-5 flex flex-col justify-between border-amber-200 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="rounded-lg bg-amber-50 p-2 text-amber-700 shrink-0">
                <FlaskConical className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
                  Prototype Data-Quality Index
                </h2>
                <span className="font-mono text-[10px] font-semibold uppercase text-amber-800">
                  Experimental Formula · Not an Official FileSure Rating
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-display text-2xl font-extrabold text-red-700 tabular-nums">
                {qualityIndex.score}
                <span className="text-sm font-semibold text-slate-600">
                  /{qualityIndex.maxScore}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-amber-900">{qualityIndex.band}</div>
            </div>
          </div>

          <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
            {qualityIndex.disclaimer}
          </p>

          <button
            type="button"
            aria-expanded={showScoreFormula}
            onClick={() => setShowScoreFormula((v) => !v)}
            className="inline-flex min-h-[38px] items-center justify-between w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-100 cursor-pointer"
          >
            <span>Transparent Formula Breakdown ({qualityIndex.breakdown.length} Checks)</span>
            {showScoreFormula ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showScoreFormula && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin text-[11px]">
              {qualityIndex.breakdown.map((row) => (
                <div
                  key={row.dimension}
                  className="flex items-start justify-between gap-2 rounded-md border border-slate-200/80 bg-white px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0B1F3A]">{row.dimension}</div>
                    <div className="font-mono text-[10px] text-slate-500">{row.formula}</div>
                    <div className="text-slate-600">{row.note}</div>
                  </div>
                  <span className="font-mono font-bold text-[#0B1F3A] shrink-0 tabular-nums">
                    {row.earned}/{row.max}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* 2. Filter Bar */}
      <Card padding="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID (S1081) or keyword..."
              aria-label="Search anomalies or filing IDs"
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#0B1F3A] placeholder:text-slate-500 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 min-h-[38px]">
            <Filter className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              aria-label="Filter by severity"
              className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Severities</option>
              {SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  Severity: {sev}
                </option>
              ))}
            </select>
          </div>

          {/* 3-Way Classification Filter */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 min-h-[38px]">
            <Layers className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              value={classificationFilter}
              onChange={(e) => setClassificationFilter(e.target.value)}
              aria-label="Filter by classification"
              className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All 3 Classifications</option>
              {CLASSIFICATIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          {/* Issue Type Filter */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 min-h-[38px]">
            <Filter className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <select
              value={issueTypeFilter}
              onChange={(e) => setIssueTypeFilter(e.target.value)}
              aria-label="Filter by issue type"
              className="w-full bg-transparent text-xs font-medium text-[#0B1F3A] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Issue Types</option>
              {issueTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Manual Verification Toggle & Reset */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-pressed={manualOnly}
              onClick={() => setManualOnly((v) => !v)}
              className={`min-h-[38px] flex-1 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                manualOnly
                  ? 'border-amber-400 bg-amber-50 text-amber-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {manualOnly ? 'Needs Verification ✓' : 'Manual Verify Only'}
            </button>

            {hasFilters && (
              <Button
                variant="secondary"
                size="sm"
                onClick={resetFilters}
                title="Reset filters"
                aria-label="Reset all data quality filters"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 3. Separated Lanes: Data-Quality Problems | Actual Business Events | Potential Business Risks */}
      {filteredItems.length === 0 ? (
        <Card className="text-center py-8 space-y-2">
          <p className="text-sm font-bold text-[#0B1F3A]">
            No items match your active filters.
          </p>
          <Button variant="secondary" size="sm" onClick={resetFilters}>
            Reset All Filters
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {visibleClassifications.map((cls) => {
            const laneItems = filteredItems.filter((item) => item.classification === cls);
            if (laneItems.length === 0) return null;
            const cfg = CLASSIFICATION_STYLE[cls];
            const LaneIcon = cfg.Icon;

            return (
              <section key={cls} className="space-y-3">
                <div
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 ${cfg.headerBg}`}
                >
                  <div className="flex items-center gap-2">
                    <LaneIcon className={`h-5 w-5 ${cfg.headerText}`} />
                    <h3 className={`font-display text-sm sm:text-base font-bold ${cfg.headerText}`}>
                      {cls}s ({laneItems.length})
                    </h3>
                  </div>
                  <AnomalyBadge tone={cfg.badgeTone} label={cls} showIcon={false} />
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {laneItems.map((item) => (
                    <IssueDetailCard key={item.id} item={item} onInspect={onInspect} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* 4. Data-Cleaning & Normalization Methodology */}
      <Card>
        <CardHeader
          title="Data-Cleaning & Forensic Validation Methodology"
          subtitle="Deterministic five-stage pipeline guaranteeing source immutability, zero silent edits, and complete provenance."
          icon={ClipboardList}
          iconTone="navy"
        />

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {DATA_CLEANING_METHODOLOGY.map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
            >
              <span className="font-mono text-xs font-extrabold text-emerald-700">
                STAGE {stage.step}
              </span>
              <h4 className="font-display text-xs font-bold text-[#0B1F3A]">{stage.title}</h4>
              <p className="text-xs leading-relaxed text-slate-600">{stage.detail}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* 5. Immutable Pipeline Audit Trail */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200">
          <CardHeader
            title={`Pipeline Audit Trail (${audit.auditTrail.length} Traceable Steps)`}
            subtitle="Step-by-step log of every ingestion, deduplication, revision override, gap detection, and anomaly retention."
            icon={ClipboardList}
            iconTone="navy"
            action={
              <Button
                variant="secondary"
                size="sm"
                aria-expanded={showAuditTrail}
                onClick={() => setShowAuditTrail((v) => !v)}
              >
                <span>{showAuditTrail ? 'Hide Audit Log' : 'Show Audit Log'}</span>
                {showAuditTrail ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </Button>
            }
          />
        </div>

        {showAuditTrail && (
          <div className="bg-slate-50/70">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-[11px] font-bold text-slate-600 uppercase">
                    <th className="px-4 py-2.5">Step</th>
                    <th className="px-4 py-2.5">ID</th>
                    <th className="px-4 py-2.5">Idx</th>
                    <th className="px-4 py-2.5">Form</th>
                    <th className="px-4 py-2.5">ISO Date</th>
                    <th className="px-4 py-2.5">Audit Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {audit.auditTrail.map((entry, idx) => (
                    <tr key={`${entry.step}-${entry.filingId ?? 'gap'}-${idx}`}>
                      <td className="px-4 py-2 font-mono font-bold text-[#0B1F3A]">
                        {entry.step}
                      </td>
                      <td className="px-4 py-2">
                        {entry.filingId ? (
                          <CitationBadge
                            filingId={entry.filingId}
                            onInspect={onInspect}
                            variant="subtle"
                          />
                        ) : (
                          <span className="font-mono text-slate-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2 font-mono text-slate-500">
                        {entry.arrayIndex !== null ? `[${entry.arrayIndex}]` : '—'}
                      </td>
                      <td className="px-4 py-2 text-[#0B1F3A]">{entry.form}</td>
                      <td className="px-4 py-2 font-mono text-slate-600">
                        {entry.filedIso ?? '—'}
                      </td>
                      <td className="px-4 py-2 text-slate-700">{entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-slate-200 md:hidden">
              {audit.auditTrail.map((entry, idx) => (
                <div
                  key={`${entry.step}-${entry.filingId ?? 'gap'}-${idx}`}
                  className="p-3.5 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#0B1F3A]">{entry.step}</span>
                    {entry.filingId && (
                      <CitationBadge
                        filingId={entry.filingId}
                        onInspect={onInspect}
                        variant="subtle"
                      />
                    )}
                  </div>
                  <div className="text-slate-600">{entry.detail}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
