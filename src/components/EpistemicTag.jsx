/**
 * Epistemic provenance badge explicitly distinguishing Verified Facts,
 * Calculated Trends, Possible Explanations, and Items Requiring Manual Verification.
 */

const TYPE_STYLES = {
  // Core 4-way story distinctions
  'Verified Fact': 'bg-emerald-50 text-emerald-900 border-emerald-200',
  'Calculated Trend': 'bg-[#0B1F3A]/8 text-[#0B1F3A] border-[#0B1F3A]/20',
  'Possible Explanation': 'bg-slate-100 text-slate-700 border-slate-300',
  'Needs Manual Verification': 'bg-red-50 text-red-800 border-red-200',

  // General overview & KPI labels
  Reported: 'bg-slate-100 text-[#0B1F3A] border-slate-300',
  Calculated: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Interpretation: 'bg-amber-50 text-amber-900 border-amber-300',
  'Reported + Calculated': 'bg-slate-100 text-[#0B1F3A] border-slate-300',
  'Reported + Gap': 'bg-amber-50 text-amber-900 border-amber-300',
  'Reported (Conflicted)': 'bg-red-50 text-red-800 border-red-200',
  'Reported + Reconciled': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Reported Schema Gap': 'bg-amber-50 text-amber-900 border-amber-300',
};

export function EpistemicTag({ type = 'Reported' }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap ${TYPE_STYLES[type] ?? TYPE_STYLES.Reported}`}
    >
      {type}
    </span>
  );
}
