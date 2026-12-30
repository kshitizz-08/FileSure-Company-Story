import { useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle2, FileJson, X } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateUtils.js';
import { formatExactInr, formatInr } from '../utils/financialUtils.js';

/**
 * Accessible slide-over provenance drawer supporting Escape-to-close and focus management.
 */
export function FilingProvenanceDrawer({ filingId, records, onClose }) {
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!filingId) return undefined;
    previousFocusRef.current = document.activeElement;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [filingId, onClose]);

  if (!filingId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1F3A]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Raw provenance for filing ${filingId}`}
      onClick={onClose}
    >
      <div
        className="animate-drawer-in flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="rounded-lg bg-[#0B1F3A]/8 p-2 text-[#0B1F3A] shrink-0">
              <FileJson className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                Source Provenance: <span className="font-mono">{filingId}</span>
              </h2>
              <p className="text-xs text-slate-600">
                Verbatim evidence from <code className="font-mono">public/filings.json</code>
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A] cursor-pointer"
            aria-label="Close provenance drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 scrollbar-thin">
          {records.length === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              No records found for ID <code className="font-mono">{filingId}</code>.
            </div>
          ) : (
            records.map((rec) => (
              <div
                key={`${rec.id}-${rec.arrayIndex}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#0B1F3A] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                      filings[{rec.arrayIndex}]
                    </span>
                    <span className="text-sm font-bold text-[#0B1F3A]">{rec.form}</span>
                  </div>

                  {rec.disposition === 'CANONICAL' ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Canonical Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {rec.disposition}
                    </span>
                  )}
                </div>

                {rec.dispositionReason && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {rec.dispositionReason}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                    <div className="text-slate-500">Raw Filed String</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#0B1F3A]">
                      "{rec.rawFiled}" ({rec.dateFormat})
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                    <div className="text-slate-500">Normalized ISO Date</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#0B1F3A]">
                      {rec.filedIso
                        ? `${rec.filedIso} (${formatDisplayDate(rec.filedIso)})`
                        : `Invalid Date (raw: "${rec.rawFiled}")`}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                    <div className="text-slate-500">Declared FY / Inferred FY</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#0B1F3A]">
                      {rec.declaredFy ?? 'null'} / {rec.effectiveFy ?? 'Unavailable'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 p-2.5">
                    <div className="text-slate-500">Array Chronology Check</div>
                    <div className="mt-0.5 font-semibold">
                      {rec.outOfChronoOrderInArray ? (
                        <span className="text-amber-700">Out of date order in source</span>
                      ) : (
                        <span className="text-emerald-700">In chronological order</span>
                      )}
                    </div>
                  </div>
                </div>

                {rec.accounts && (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                    <div className="font-bold text-[#0B1F3A]">Normalized INR Conversion</div>
                    {rec.accounts.isIncomplete ? (
                      <p className="text-red-700 font-medium">
                        Skipped conversion ({rec.accounts.conversionErrors.join('; ')}). Missing or
                        invalid figures remain null and are never replaced with 0.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 tabular-nums">
                        <div>
                          <span className="text-slate-500">Revenue ({rec.accounts.rawUnit}): </span>
                          <span className="font-mono font-semibold text-[#0B1F3A]">
                            {formatExactInr(rec.accounts.revenueInr)}
                          </span>
                          <span className="ml-1 text-slate-500">
                            ({formatInr(rec.accounts.revenueInr, 'crores')})
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">Profit ({rec.accounts.rawUnit}): </span>
                          <span
                            className={`font-mono font-semibold ${
                              rec.accounts.profitInr < 0 ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatExactInr(rec.accounts.profitInr)}
                          </span>
                          <span className="ml-1 text-slate-500">
                            ({rec.accounts.marginPct !== null ? `${rec.accounts.marginPct.toFixed(2)}%` : 'N/A'})
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <div className="mb-1 text-xs font-semibold text-slate-600">
                    Verbatim JSON Payload
                  </div>
                  <pre className="overflow-x-auto rounded-lg bg-[#0B1F3A] p-3 font-mono text-xs text-slate-100">
                    {JSON.stringify(rec.raw, null, 2)}
                  </pre>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
