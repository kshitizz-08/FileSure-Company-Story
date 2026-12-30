import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

/**
 * Semantic financial & audit status badge system for FileSure:
 * - positive / business: Emerald green
 * - negative / critical: Crimson red
 * - warning: Amber
 * - neutral / navy: Deep navy / slate
 */
const TONE_MAP = {
  positive: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  business: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  negative: {
    classes: 'bg-red-50 text-red-800 border-red-200',
    Icon: XCircle,
  },
  critical: {
    classes: 'bg-red-50 text-red-800 border-red-200',
    Icon: XCircle,
  },
  warning: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: AlertTriangle,
  },
  navy: {
    classes: 'bg-[#0B1F3A]/8 text-[#0B1F3A] border-[#0B1F3A]/20',
    Icon: Info,
  },
  indigo: {
    classes: 'bg-[#0B1F3A]/8 text-[#0B1F3A] border-[#0B1F3A]/20',
    Icon: Info,
  },
  info: {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Info,
  },
};

export function AnomalyBadge({ tone = 'info', label, showIcon = true }) {
  const config = TONE_MAP[tone] ?? TONE_MAP.info;
  const { Icon } = config;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${config.classes}`}
    >
      {showIcon && <Icon className="h-3 w-3 shrink-0" />}
      <span>{label}</span>
    </span>
  );
}
