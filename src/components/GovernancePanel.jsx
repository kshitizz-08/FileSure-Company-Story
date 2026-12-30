import { AlertOctagon, Landmark, TrendingUp, Users } from 'lucide-react';
import { formatDisplayDate } from '../utils/dateUtils.js';
import { formatCount, formatInr } from '../utils/financialUtils.js';
import { AnomalyBadge } from './AnomalyBadge.jsx';
import { Card, CardHeader } from './Card.jsx';
import { CitationBadge } from './CitationBadge.jsx';

/**
 * Governance, Equity Capital, Ownership Gap, and Sample Bank Debt Conflict panel
 * tailored for CA / Legal due-diligence review.
 */
export function GovernancePanel({
  governance,
  loanSummary,
  missingAnnualReturnFys,
  unitMode,
  onInspect,
}) {
  const activeCount = governance.currentDirectors.length;
  const hasLoanConflict = loanSummary.status === 'INDETERMINATE_DATE_CONFLICT';
  const hasLoan = Boolean(loanSummary.registered || loanSummary.repaid);

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Board & Leadership */}
      <Card className="space-y-4">
        <CardHeader
          title="Board & Leadership"
          icon={Users}
          iconTone="navy"
          action={
            <AnomalyBadge
              tone={activeCount > 0 ? 'positive' : 'warning'}
              label={`${activeCount} Active Director${activeCount === 1 ? '' : 's'}`}
            />
          }
        />

        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Current Documented Board
          </div>
          {activeCount > 0 ? (
            <div className="flex flex-wrap gap-2">
              {governance.currentDirectors.map((name) => (
                <span
                  key={name}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0B1F3A]"
                >
                  {name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">No active directors documented.</p>
          )}
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Board History
          </div>
          {governance.incorporationFilingId && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50 p-2.5">
              <div>
                <div className="font-semibold text-[#0B1F3A]">
                  Founding: {governance.initialDirectors.join(', ') || 'Not recorded'}
                </div>
                <div className="text-slate-600">
                  {governance.incorporationDateIso
                    ? formatDisplayDate(governance.incorporationDateIso)
                    : 'Date unavailable'}
                </div>
              </div>
              <CitationBadge filingId={governance.incorporationFilingId} onInspect={onInspect} />
            </div>
          )}

          {governance.boardChanges.map((change) => (
            <div
              key={change.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50 p-2.5"
            >
              <div>
                <div className="font-semibold text-[#0B1F3A]">
                  {change.name}{' '}
                  <span
                    className={
                      change.action === 'LEFT' ? 'text-red-700' : 'text-emerald-700'
                    }
                  >
                    ({change.action === 'LEFT' ? 'Resigned' : 'Appointed'})
                  </span>
                </div>
                <div className="text-slate-600">{formatDisplayDate(change.dateIso)}</div>
              </div>
              <CitationBadge filingId={change.id} onInspect={onInspect} />
            </div>
          ))}
        </div>
      </Card>

      {/* Equity Capital & Ownership */}
      <Card className="space-y-4">
        <CardHeader
          title="Equity & Shareholders"
          icon={TrendingUp}
          iconTone="positive"
          action={
            missingAnnualReturnFys.length > 0 ? (
              <AnomalyBadge
                tone="warning"
                label={`${missingAnnualReturnFys.length} Missing AR${missingAnnualReturnFys.length === 1 ? '' : 's'}`}
              />
            ) : (
              <AnomalyBadge tone="positive" label="All ARs Present" />
            )
          }
        />

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-slate-600 font-medium">Recorded Equity</div>
            <div className="mt-1 font-display text-base font-extrabold text-[#0B1F3A] tabular-nums">
              {formatInr(governance.totalRecordedEquityInr, unitMode)}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              {governance.initialCapitalInr != null
                ? `${formatInr(governance.initialCapitalInr, 'auto')}${governance.raisedEquityInr != null ? ` + ${formatInr(governance.raisedEquityInr, 'auto')}` : ''}`
                : 'No capital filings'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-slate-600 font-medium">
              {governance.shareAllotment
                ? `${governance.shareAllotment.id} Issue Price`
                : 'Share Allotment'}
            </div>
            <div className="mt-1 font-display text-base font-extrabold text-[#0B1F3A] tabular-nums">
              {governance.shareAllotment?.impliedPriceInr != null
                ? `₹${formatCount(governance.shareAllotment.impliedPriceInr)}/sh`
                : '—'}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              {governance.shareAllotment
                ? `${formatCount(governance.shareAllotment.shares)} shares`
                : 'No allotments recorded'}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Annual Return Checkpoints
          </div>
          {governance.annualReturns.length > 0 ? (
            governance.annualReturns.map((ar) => (
              <div
                key={ar.filingId}
                className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2"
              >
                <div>
                  <span className="font-mono font-bold text-[#0B1F3A]">FY {ar.financialYear}</span>
                  <span className="ml-2 text-slate-700">{ar.shareholders} shareholders</span>
                </div>
                <CitationBadge filingId={ar.filingId} onInspect={onInspect} />
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-600">No Annual return filings recorded.</p>
          )}
          {missingAnnualReturnFys.length > 0 && (
            <p className="pt-1 text-[11px] text-amber-900 leading-relaxed">
              Missing Annual returns for FY {missingAnnualReturnFys.join(', ')}; unobserved periods &amp;
              shareholder names are unrecorded.
            </p>
          )}
        </div>
      </Card>

      {/* Debt Facility & Temporal Conflict */}
      <Card className={`space-y-4 ${hasLoanConflict ? 'border-red-200' : ''}`}>
        <CardHeader
          title="Debt & Charge Status"
          icon={Landmark}
          iconTone={hasLoanConflict ? 'negative' : 'navy'}
          action={
            hasLoanConflict ? (
              <AnomalyBadge tone="critical" label="Date Conflict" />
            ) : (
              <AnomalyBadge tone={hasLoan ? 'positive' : 'info'} label={loanSummary.statusLabel} />
            )
          }
        />

        {hasLoan ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0B1F3A]">
                {loanSummary.registered?.lender ?? loanSummary.repaid?.lender}
              </span>
              <span className="font-mono font-extrabold text-[#0B1F3A] tabular-nums">
                {formatInr(loanSummary.registered?.amountInr ?? loanSummary.repaid?.amountInr, unitMode)}
              </span>
            </div>

            <div className="space-y-1.5 border-t border-slate-200/80 pt-2">
              {loanSummary.registered && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">
                    Registered:{' '}
                    <strong className="font-mono text-[#0B1F3A]">
                      {loanSummary.registered.filedIso}
                    </strong>
                  </span>
                  <CitationBadge filingId={loanSummary.registered.id} onInspect={onInspect} />
                </div>
              )}
              {loanSummary.repaid && (
                <div className="flex items-center justify-between">
                  <span className={hasLoanConflict ? 'text-red-700 font-medium' : 'text-slate-600'}>
                    Repaid:{' '}
                    <strong className="font-mono">{loanSummary.repaid.filedIso}</strong>
                  </span>
                  <CitationBadge filingId={loanSummary.repaid.id} onInspect={onInspect} />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            No loan registration or repayment filings present in this dataset.
          </div>
        )}

        {hasLoanConflict && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900 leading-relaxed">
            <AlertOctagon className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
            <div>
              <strong>{Math.abs(loanSummary.dateGapDays ?? 0)}-Day Temporal Inversion:</strong>{' '}
              Repayment <code className="font-mono">{loanSummary.repaid?.id}</code> precedes
              registration <code className="font-mono">{loanSummary.registered?.id}</code>. Status
              remains <strong>{loanSummary.statusLabel}</strong>.
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}
