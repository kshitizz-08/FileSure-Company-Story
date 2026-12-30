import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, BarChart3, CalendarRange, RotateCcw } from 'lucide-react';
import { AnomalyBadge } from '../components/AnomalyBadge.jsx';
import { Button } from '../components/Button.jsx';
import { Card, CardHeader } from '../components/Card.jsx';
import { CitationBadge } from '../components/CitationBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { EpistemicTag } from '../components/EpistemicTag.jsx';
import {
  buildAnalyticsSeries,
  buildChartExplanations,
  buildFy23Vs24VerificationSummary,
  FY_FILTER_PRESETS,
  getPresetFySelection,
} from '../utils/analyticsUtils.js';
import { formatExactInr, formatInr, formatPercent } from '../utils/financialUtils.js';

function AnalyticsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  if (row.status === 'MISSING') {
    return (
      <div className="rounded-xl border border-amber-300 bg-white p-3.5 shadow-lg text-xs max-w-xs">
        <div className="font-display font-bold text-[#0B1F3A]">FY {row.financialYear}</div>
        <div className="mt-1 font-semibold text-amber-800">Missing Financial Filing</div>
        <p className="mt-1 text-slate-600 leading-relaxed">
          No Accounts filing exists for FY {row.financialYear}. Rendered as a broken gap (never
          zero).
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg text-xs max-w-xs space-y-2">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="font-display font-bold text-[#0B1F3A]">
          FY {row.financialYear || label} ({row.filingId})
        </span>
        <span className="font-mono text-[11px] text-slate-500">raw: {row.rawUnit}</span>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Revenue (INR):</span>
          <span className="font-mono font-bold text-[#0B1F3A]">
            {formatExactInr(row.revenueInr)} ({formatInr(row.revenueInr, 'auto')})
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Profit / Loss:</span>
          <span
            className={`font-mono font-bold ${row.profitInr < 0 ? 'text-red-700' : 'text-emerald-700'}`}
          >
            {formatExactInr(row.profitInr)} ({formatInr(row.profitInr, 'auto')})
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-600">Profit Margin:</span>
          <span
            className={`font-mono font-semibold ${
              row.marginPct != null && row.marginPct < 0 ? 'text-red-700' : 'text-[#0B1F3A]'
            }`}
          >
            {row.marginPct != null ? `${row.marginPct.toFixed(2)}%` : 'N/A'}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Revenue YoY:</span>
          <span
            className={`font-mono font-semibold ${
              row.yoyGrowthActual !== null && row.yoyGrowthActual < 0
                ? 'text-red-700'
                : 'text-[#0B1F3A]'
            }`}
          >
            {formatPercent(row.yoyGrowthActual)}
          </span>
        </div>
      </div>

      {row.isGrowthClamped && (
        <div className="rounded bg-amber-50 border border-amber-200 px-2 py-1 text-[11px] text-amber-900">
          Bar height capped at ±500% in zoomed view; actual YoY is{' '}
          <strong>{formatPercent(row.yoyGrowthActual)}</strong>.
        </div>
      )}

      {row.isRevised && (
        <div className="rounded bg-slate-100 border border-slate-200 px-2 py-1 text-[11px] text-[#0B1F3A]">
          Revised FY {row.financialYear} filing (supersedes S1166).
        </div>
      )}

      {row.isSuspectedUnitAnomaly && (
        <div className="rounded bg-amber-50 border border-amber-300 px-2 py-1.5 text-[11px] text-amber-950">
          <strong>Flagged for Verification:</strong> Reported at {formatInr(row.revenueInr, 'lakhs')}
          ({formatPercent(row.yoyGrowthActual)} vs prior FY). Original values retained unmodified.
        </div>
      )}
    </div>
  );
}

/**
 * Financial Analytics Page using Recharts:
 * 1. Annual revenue trend
 * 2. Annual profit & loss trend
 * 3. Revenue versus profit comparison
 * 4. Profit margin trend
 * 5. Year-over-year revenue growth
 */
export function FinancialAnalyticsPage({ story, unitMode, onInspect }) {
  const annualRecords = story.normalized.annualFinancialRecords;
  const [selectedPreset, setSelectedPreset] = useState('ALL');
  const [selectedFys, setSelectedFys] = useState(() =>
    getPresetFySelection('ALL', annualRecords)
  );
  const [clampExtremeGrowth, setClampExtremeGrowth] = useState(true);

  const handlePresetClick = (presetId) => {
    setSelectedPreset(presetId);
    setSelectedFys(getPresetFySelection(presetId, annualRecords));
  };

  const handleToggleFy = (fyLabel) => {
    setSelectedPreset('CUSTOM');
    setSelectedFys((prev) => {
      if (prev.includes(fyLabel)) {
        return prev.length > 1 ? prev.filter((item) => item !== fyLabel) : prev;
      }
      const next = new Set([...prev, fyLabel]);
      return annualRecords.map((r) => r.financialYear).filter((fy) => next.has(fy));
    });
  };

  const { chartScale, unitSuffix, rows: chartData } = useMemo(
    () => buildAnalyticsSeries(annualRecords, selectedFys, unitMode, clampExtremeGrowth),
    [annualRecords, selectedFys, unitMode, clampExtremeGrowth]
  );

  const verificationSummary = useMemo(
    () => buildFy23Vs24VerificationSummary(annualRecords),
    [annualRecords]
  );

  const explanations = useMemo(
    () => buildChartExplanations(annualRecords),
    [annualRecords]
  );

  const currencyAxisLabel = chartScale === 'lakhs' ? '₹ Lakhs' : '₹ Crores';
  const hasReportedAccounts = annualRecords.some((r) => r.status === 'REPORTED');

  if (!hasReportedAccounts) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No Complete Financial Accounts to Visualize"
        description="Financial charts require at least one complete Accounts filing with valid units, revenue, and profit. Missing or incomplete filings are preserved as null rather than plotted as zero."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header & Financial-Year Selection Filter */}
      <Card>
        <CardHeader
          title="Financial Analytics & Multi-Year Visual Intelligence"
          subtitle="Normalized INR visualizations across reported fiscal years. Missing FY 2020-21 appears strictly as a data gap (never zero)."
          icon={BarChart3}
          iconTone="navy"
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <EpistemicTag type="Reported" />
              <EpistemicTag type="Calculated" />
            </div>
          }
        />

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <CalendarRange className="h-3.5 w-3.5 text-[#0B1F3A]" />
              <span>Financial-Year Selection Filter ({selectedFys.length} of {annualRecords.length} FYs)</span>
            </div>
            {selectedPreset !== 'ALL' && (
              <Button variant="ghost" size="sm" onClick={() => handlePresetClick('ALL')}>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset All FYs</span>
              </Button>
            )}
          </div>

          {/* Preset Range Buttons */}
          <div className="flex flex-wrap gap-2">
            {FY_FILTER_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant={selectedPreset === preset.id ? 'primary' : 'secondary'}
                size="sm"
                aria-pressed={selectedPreset === preset.id}
                onClick={() => handlePresetClick(preset.id)}
              >
                {preset.label}
              </Button>
            ))}
          </div>

          {/* Individual FY Toggle Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Toggle individual financial years">
            {annualRecords.map((fy) => {
              const active = selectedFys.includes(fy.financialYear);
              const isMissing = fy.status === 'MISSING';
              const isFlagged = fy.isSuspectedUnitAnomaly;
              return (
                <button
                  key={fy.financialYear}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleToggleFy(fy.financialYear)}
                  className={`min-h-[38px] rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? isMissing
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : isFlagged
                          ? 'border-red-400 bg-red-50 text-red-800'
                          : 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-600 hover:border-slate-400 hover:text-[#0B1F3A]'
                  }`}
                >
                  {fy.financialYear}
                  {isMissing ? ' (Gap)' : isFlagged ? ' (!)' : ''}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* IMPORTANT: FY 2022-23 vs FY 2023-24 Verification Callout */}
      {verificationSummary && (
        <Card className="border-amber-300 bg-amber-50/60">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 max-w-4xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                  Verification Notice: FY {verificationSummary.fy23.financialYear} Revenue Change
                </span>
                <AnomalyBadge tone="warning" label="Flagged for Verification" />
                <EpistemicTag type="Reported" />
              </div>

              <p className="text-xs sm:text-sm leading-relaxed text-amber-950">
                For <strong>FY {verificationSummary.fy23.financialYear}</strong> [
                {verificationSummary.fy23.filingId}], reported revenue is{' '}
                <strong className="font-mono">
                  {formatInr(verificationSummary.fy23.revenueInr, 'lakhs')}
                </strong>{' '}
                ({formatExactInr(verificationSummary.fy23.revenueInr)}), representing an unusually
                large{' '}
                <strong className="font-mono text-red-800">
                  {formatPercent(verificationSummary.fy23.yoyRevenuePct)}
                </strong>{' '}
                decline (
                <span className="font-mono">
                  {formatInr(verificationSummary.fy23.revenueAbsDiffInr, 'crores')}
                </span>
                ) compared against <strong>FY {verificationSummary.fy22.financialYear}</strong> [
                {verificationSummary.fy22.filingId}] reported revenue of{' '}
                <strong className="font-mono">
                  {formatInr(verificationSummary.fy22.revenueInr, 'crores')}
                </strong>{' '}
                ({formatExactInr(verificationSummary.fy22.revenueInr)})
                {verificationSummary.fy24
                  ? `, followed by ${formatPercent(verificationSummary.fy24.yoyRevenuePct)} in FY ${verificationSummary.fy24.financialYear} (${formatInr(verificationSummary.fy24.revenueInr, 'crores')})`
                  : ''}
                . Original values are preserved verbatim without assuming whether this decline
                reflects an operational event or a unit-reporting discrepancy.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <CitationBadge filingId={verificationSummary.fy22.filingId} onInspect={onInspect} />
              <CitationBadge filingId={verificationSummary.fy23.filingId} onInspect={onInspect} />
              {verificationSummary.fy24 && (
                <CitationBadge filingId={verificationSummary.fy24.filingId} onInspect={onInspect} />
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Annual Revenue Trend */}
        <Card className="flex flex-col justify-between">
          <CardHeader
            title={`1. Annual Revenue Trend (${currencyAxisLabel})`}
            subtitle="Normalized INR revenue per fiscal year with explicit break across missing FY 2020-21."
            action={<EpistemicTag type="Reported" />}
          />

          <div
            className="mt-4 h-72 w-full min-w-0"
            role="img"
            aria-label="Annual revenue trend chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 12, right: 8, left: -4, bottom: 8 }}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B1F3A" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#0B1F3A" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="axisLabel"
                  tickFormatter={(v) =>
                    String(v).replace(/^20/, '').replace(' (Gap)', '*').replace(' (Incomplete)', '*')
                  }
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
                <Tooltip content={<AnalyticsTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Area
                  type="monotone"
                  dataKey="revenueScaled"
                  name={`Normalized Revenue (${currencyAxisLabel})`}
                  stroke="#0B1F3A"
                  strokeWidth={2.5}
                  fill="url(#revFill)"
                  connectNulls={false}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (
                      cx == null ||
                      cy == null ||
                      payload.status !== 'REPORTED' ||
                      payload.revenueScaled == null
                    ) {
                      return null;
                    }
                    const fill = payload.isSuspectedUnitAnomaly
                      ? '#D97706'
                      : payload.isRevised
                        ? '#1D4ED8'
                        : '#0B1F3A';
                    return (
                      <circle
                        key={`rev-dot-${payload.financialYear}`}
                        cx={cx}
                        cy={cy}
                        r={payload.isSuspectedUnitAnomaly ? 5.5 : 4}
                        fill={fill}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    );
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
            <strong>Explanation:</strong> {explanations.revenueTrend}
          </p>
        </Card>

        {/* 2. Annual Profit & Loss Trend */}
        <Card className="flex flex-col justify-between">
          <CardHeader
            title={`2. Annual Profit & Loss Trend (${currencyAxisLabel})`}
            subtitle="Green bars denote net profit; red bars below zero highlight net loss years."
            action={<EpistemicTag type="Reported" />}
          />

          <div
            className="mt-4 h-72 w-full min-w-0"
            role="img"
            aria-label="Annual net profit and loss trend chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 12, right: 8, left: -4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="axisLabel"
                  tickFormatter={(v) =>
                    String(v).replace(/^20/, '').replace(' (Gap)', '*').replace(' (Incomplete)', '*')
                  }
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
                <Tooltip content={<AnalyticsTooltip />} />
                <ReferenceLine y={0} stroke="#0B1F3A" strokeWidth={1.25} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar
                  dataKey="positiveProfitScaled"
                  name="Net Profit"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={`pp-${entry.financialYear}`}
                      fill={entry.isSuspectedUnitAnomaly ? '#D97706' : '#059669'}
                    />
                  ))}
                </Bar>
                <Bar
                  dataKey="negativeProfitScaled"
                  name="Net Loss"
                  fill="#DC2626"
                  radius={[0, 0, 4, 4]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
            <strong>Explanation:</strong> {explanations.profitTrend}
          </p>
        </Card>

        {/* 3. Revenue versus Profit Comparison */}
        <Card className="flex flex-col justify-between">
          <CardHeader
            title={`3. Revenue vs. Profit Comparison (${currencyAxisLabel})`}
            subtitle="Side-by-side scale comparison showing operating leverage and loss periods."
            action={<EpistemicTag type="Reported" />}
          />

          <div
            className="mt-4 h-72 w-full min-w-0"
            role="img"
            aria-label="Annual revenue versus profit comparison chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 12, right: 8, left: -4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="axisLabel"
                  tickFormatter={(v) =>
                    String(v).replace(/^20/, '').replace(' (Gap)', '*').replace(' (Incomplete)', '*')
                  }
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
                <Tooltip content={<AnalyticsTooltip />} />
                <ReferenceLine y={0} stroke="#94a3b8" />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar
                  dataKey="revenueScaled"
                  name="Revenue"
                  fill="#0B1F3A"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={`cmp-rev-${entry.financialYear}`}
                      fill={entry.isSuspectedUnitAnomaly ? '#D97706' : '#0B1F3A'}
                    />
                  ))}
                </Bar>
                <Bar
                  dataKey="profitScaled"
                  name="Profit / Loss"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={`cmp-prof-${entry.financialYear}`}
                      fill={entry.profitInr < 0 ? '#DC2626' : '#059669'}
                    />
                  ))}
                </Bar>
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
            <strong>Explanation:</strong> {explanations.comparisonTrend}
          </p>
        </Card>

        {/* 4. Profit Margin Trend */}
        <Card className="flex flex-col justify-between">
          <CardHeader
            title="4. Net Profit Margin Trend (%)"
            subtitle="Calculated (Profit ÷ Revenue) × 100 across reported years; broken across FY 2020-21."
            action={<EpistemicTag type="Calculated" />}
          />

          <div
            className="mt-4 h-72 w-full min-w-0"
            role="img"
            aria-label="Net profit margin percentage trend chart"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 12, right: 8, left: -6, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="axisLabel"
                  tickFormatter={(v) =>
                    String(v).replace(/^20/, '').replace(' (Gap)', '*').replace(' (Incomplete)', '*')
                  }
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
                  domain={[-20, 14]}
                />
                <Tooltip content={<AnalyticsTooltip />} />
                <ReferenceLine y={0} stroke="#DC2626" strokeDasharray="4 4" />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line
                  type="monotone"
                  dataKey="marginPctValue"
                  name="Net Profit Margin (%)"
                  stroke="#0B1F3A"
                  strokeWidth={2.5}
                  connectNulls={false}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (
                      cx == null ||
                      cy == null ||
                      payload.status !== 'REPORTED' ||
                      payload.marginPctValue == null
                    ) {
                      return null;
                    }
                    const fill =
                      payload.marginPctValue < 0
                        ? '#DC2626'
                        : payload.isSuspectedUnitAnomaly
                          ? '#D97706'
                          : '#059669';
                    return (
                      <circle
                        key={`m-dot-${payload.financialYear}`}
                        cx={cx}
                        cy={cy}
                        r={4.5}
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

          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
            <strong>Explanation:</strong> {explanations.marginTrend}
          </p>
        </Card>
      </div>

      {/* 5. Year-over-Year Revenue Growth (Full Width with Clamp Toggle) */}
      <Card>
        <CardHeader
          title="5. Year-over-Year (YoY) Revenue Growth (%)"
          subtitle="Calculated YoY percentage change vs immediately preceding reported FY (null across missing FY 2020-21 gap)."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <EpistemicTag type="Calculated" />
              <Button
                variant={clampExtremeGrowth ? 'amber' : 'secondary'}
                size="sm"
                aria-pressed={clampExtremeGrowth}
                onClick={() => setClampExtremeGrowth((v) => !v)}
              >
                {clampExtremeGrowth
                  ? 'Scale: Clamped ±500% (Readable)'
                  : 'Scale: Unclamped (+12,521.77%)'}
              </Button>
            </div>
          }
        />

        <div
          className="mt-4 h-72 w-full min-w-0"
          role="img"
          aria-label="Year-over-year revenue growth percentage chart"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 8, left: -4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="axisLabel"
                tickFormatter={(v) =>
                  String(v).replace(/^20/, '').replace(' (Gap)', '*').replace(' (Incomplete)', '*')
                }
                interval={0}
                angle={-25}
                textAnchor="end"
                height={40}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 10, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip content={<AnalyticsTooltip />} />
              <ReferenceLine y={0} stroke="#0B1F3A" strokeWidth={1.25} />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar
                dataKey="yoyGrowthPlot"
                name={
                  clampExtremeGrowth
                    ? 'YoY Revenue Growth % (bars capped at ±500%; hover for exact)'
                    : 'YoY Revenue Growth % (actual full scale)'
                }
                radius={[4, 4, 0, 0]}
                maxBarSize={38}
              >
                {chartData.map((entry) => {
                  const val = entry.yoyGrowthActual;
                  let fill = '#059669';
                  if (entry.isSuspiciousChange) {
                    fill = '#D97706';
                  } else if (val !== null && val < 0) {
                    fill = '#DC2626';
                  }
                  return <Cell key={`yoy-${entry.financialYear}`} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 leading-relaxed">
          <strong>Explanation:</strong> {explanations.yoyGrowthTrend} Use the scale toggle above to
          inspect either readable lower periods or the full unclamped spike.
        </p>
      </Card>
    </div>
  );
}
