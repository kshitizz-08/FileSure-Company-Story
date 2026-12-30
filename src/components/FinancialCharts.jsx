import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import {
  convertInrToScale,
  formatExactInr,
  formatInr,
  formatPercent,
} from '../utils/financialUtils.js';
import { Button } from './Button.jsx';
import { Card, CardHeader } from './Card.jsx';

function CustomFinancialTooltip({ active, payload, label, showDiagnosticOverlay }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  if (row.status !== 'REPORTED') {
    return (
      <div className="rounded-xl border border-amber-200 bg-white p-3.5 shadow-lg text-xs max-w-xs">
        <div className="font-display font-bold text-[#0B1F3A]">FY {label}</div>
        <div className="mt-1 font-semibold text-amber-800">
          {row.status === 'INCOMPLETE' ? 'Incomplete Accounts Filing' : 'Missing Accounts Filing'}
        </div>
        <p className="mt-1 text-slate-600 leading-relaxed">
          No Accounts record exists in <code className="font-mono">public/filings.json</code>.
          Continuity is broken rather than interpolated.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg text-xs max-w-xs space-y-2">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="font-display font-bold text-[#0B1F3A]">
          FY {row.financialYear} ({row.filingId})
        </span>
        <span className="font-mono text-[11px] text-slate-500">unit: {row.rawUnit}</span>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Revenue (INR):</span>
          <span className="font-mono font-bold text-[#0B1F3A]">
            {formatExactInr(row.revenueInr)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Profit (INR):</span>
          <span
            className={`font-mono font-bold ${row.profitInr < 0 ? 'text-red-700' : 'text-emerald-700'}`}
          >
            {formatExactInr(row.profitInr)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Net Margin:</span>
          <span className="font-mono font-semibold text-[#0B1F3A]">
            {row.marginPct != null ? `${row.marginPct.toFixed(2)}%` : 'N/A'}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">YoY Revenue:</span>
          <span className="font-mono font-semibold text-[#0B1F3A]">
            {formatPercent(row.yoyRevenuePct)}
          </span>
        </div>
      </div>

      {row.isRevised && (
        <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-[#0B1F3A]">
          Revised filing (supersedes S1166: ₹4.03 Cr rev / ₹31.50 L prof)
        </div>
      )}

      {row.isSuspectedUnitAnomaly && (
        <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-900">
          <strong>Suspected 100× Unit Mismatch:</strong> Tagged "lakhs" ({row.rawRevenue} /{' '}
          {row.rawProfit}) while margin held at{' '}
          {row.marginPct != null ? `${row.marginPct.toFixed(2)}%` : 'N/A'}.
          {showDiagnosticOverlay && (
            <div className="mt-1 font-mono text-amber-900">
              Unverified if Crores: {formatInr(row.hypotheticalCroresRevenueInr, 'crores')} rev /{' '}
              {formatInr(row.hypotheticalCroresProfitInr, 'lakhs')} prof
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Dual Recharts visualizations designed with institutional navy, emerald, red, and amber encoding.
 */
export function FinancialCharts({
  fiscalYears,
  unitMode,
  showDiagnosticOverlay,
  onToggleDiagnostic,
}) {
  const chartScale = unitMode === 'lakhs' ? 'lakhs' : 'crores';
  const unitSuffix = chartScale === 'lakhs' ? 'L' : 'Cr';
  const anomalyRow = fiscalYears.find((fy) => fy.isSuspectedUnitAnomaly) ?? null;
  const lossRows = fiscalYears.filter((fy) => fy.status === 'REPORTED' && fy.isNegativeProfit);

  const chartData = fiscalYears.map((fy) => {
    if (fy.status !== 'REPORTED') {
      return {
        ...fy,
        label: `${fy.financialYear}*`,
        revenueScaled: null,
        profitScaled: null,
        diagnosticRevScaled: null,
      };
    }

    const revScaled = convertInrToScale(fy.revenueInr, chartScale);
    const profScaled = convertInrToScale(fy.profitInr, chartScale);

    let diagnosticRevScaled = null;
    if (showDiagnosticOverlay) {
      if (fy.financialYear === '2022-23' || fy.financialYear === '2024-25') {
        diagnosticRevScaled = revScaled;
      } else if (fy.isSuspectedUnitAnomaly && fy.hypotheticalCroresRevenueInr != null) {
        diagnosticRevScaled = convertInrToScale(fy.hypotheticalCroresRevenueInr, chartScale);
      }
    }

    return {
      ...fy,
      label: fy.financialYear,
      revenueScaled: Number(revScaled.toFixed(3)),
      profitScaled: Number(profScaled.toFixed(3)),
      diagnosticRevScaled:
        diagnosticRevScaled != null ? Number(diagnosticRevScaled.toFixed(3)) : null,
    };
  });

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader
          title={`Normalized Revenue & Net Profit (${chartScale === 'lakhs' ? '₹ Lakhs' : '₹ Crores'})`}
          subtitle={
            <>
              Missing <code className="font-mono">FY 2020-21</code> stays broken (never interpolated).{' '}
              <code className="font-mono">FY 2021-22</code> reflects revised{' '}
              <code className="font-mono">S1171</code>.
            </>
          }
          action={
            anomalyRow ? (
              <Button
                variant={showDiagnosticOverlay ? 'amber' : 'secondary'}
                size="sm"
                aria-pressed={showDiagnosticOverlay}
                onClick={onToggleDiagnostic}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>
                  {showDiagnosticOverlay
                    ? `Hide ${anomalyRow.filingId} Crores Check`
                    : `Overlay ${anomalyRow.filingId} Crores Check`}
                </span>
              </Button>
            ) : null
          }
        />

        <div
          className="mt-4 h-72 w-full min-w-0"
          role="img"
          aria-label="Normalized annual revenue and net profit chart"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 8, left: -4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tickFormatter={(v) => String(v).replace(/^20/, '')}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={40}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `₹${v}${unitSuffix}`}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip
                content={<CustomFinancialTooltip showDiagnosticOverlay={showDiagnosticOverlay} />}
              />
              <ReferenceLine y={0} stroke="#94a3b8" />

              <Bar dataKey="revenueScaled" name="Reported Revenue" radius={[4, 4, 0, 0]} maxBarSize={36}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.financialYear}
                    fill={
                      entry.isSuspectedUnitAnomaly
                        ? '#DC2626'
                        : entry.isRevised
                          ? '#1D4ED8'
                          : '#0B1F3A'
                    }
                  />
                ))}
              </Bar>

              <Line
                type="monotone"
                dataKey="profitScaled"
                name="Reported Net Profit"
                stroke="#059669"
                strokeWidth={2.5}
                connectNulls={false}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (
                    cx == null ||
                    cy == null ||
                    payload.status !== 'REPORTED' ||
                    payload.profitInr == null
                  ) {
                    return null;
                  }
                  const fill = payload.profitInr < 0 ? '#DC2626' : '#059669';
                  return (
                    <circle
                      key={`dot-${payload.financialYear}`}
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill={fill}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />

              {showDiagnosticOverlay && (
                <Line
                  type="monotone"
                  dataKey="diagnosticRevScaled"
                  name="Unverified Check (if S1239 = Crores)"
                  stroke="#D97706"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  connectNulls={false}
                  dot={{ r: 4, fill: '#D97706', stroke: '#ffffff', strokeWidth: 1.5 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0B1F3A]" />
            Reported Revenue
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#1D4ED8]" />
            Revised FY 21-22 (S1171)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-600" />
            Flagged Unit Anomaly (S1239)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Net Profit (red on loss; broken at *missing FY 20-21)
          </span>
        </div>
      </Card>

      <Card className="flex flex-col justify-between">
        <CardHeader
          title="Net Profit Margin (%)"
          subtitle={
            anomalyRow ? (
              <>
                Margin stability at{' '}
                <code className="font-mono">
                  {anomalyRow.marginPct != null ? `${anomalyRow.marginPct.toFixed(2)}%` : 'N/A'}
                </code>{' '}
                in FY {anomalyRow.financialYear} signals a scale-tag mismatch in{' '}
                <code className="font-mono">{anomalyRow.filingId}</code>.
              </>
            ) : (
              'Calculated (Net Profit ÷ Revenue) × 100 across reported financial years.'
            )
          }
        />

        <div
          className="mt-4 h-64 w-full min-w-0"
          role="img"
          aria-label="Annual net profit margin percentage trend chart"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 8, left: -6, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tickFormatter={(v) => String(v).replace(/^20/, '')}
                interval={0}
                angle={-25}
                textAnchor="end"
                height={40}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                width={46}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
                domain={[-22, 15]}
              />
              <Tooltip
                content={<CustomFinancialTooltip showDiagnosticOverlay={showDiagnosticOverlay} />}
              />
              <ReferenceLine y={0} stroke="#cbd5e1" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="marginPct"
                name="Net Margin %"
                stroke="#0B1F3A"
                strokeWidth={2.5}
                connectNulls={false}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (
                    cx == null ||
                    cy == null ||
                    payload.status !== 'REPORTED' ||
                    payload.marginPct == null
                  ) {
                    return null;
                  }
                  const fill =
                    payload.marginPct < 0
                      ? '#DC2626'
                      : payload.isSuspectedUnitAnomaly
                        ? '#D97706'
                        : '#059669';
                  return (
                    <circle
                      key={`m-${payload.financialYear}`}
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill={fill}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 leading-relaxed">
          {lossRows.length > 0 ? (
            <>
              Loss years:{' '}
              {lossRows.map((loss, idx) => (
                <span key={loss.financialYear}>
                  {idx > 0 ? ' & ' : ''}
                  <strong className="text-red-700">
                    FY {loss.financialYear} (
                    {loss.marginPct != null ? `${loss.marginPct.toFixed(2)}%` : 'N/A'})
                  </strong>
                </span>
              ))}
              .
            </>
          ) : (
            'All reported fiscal years posted non-negative net profits.'
          )}
        </div>
      </Card>
    </div>
  );
}
