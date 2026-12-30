import { FileCode2 } from 'lucide-react';

/**
 * Institutional filing citation chip linking claims directly to raw JSON provenance.
 */
export function CitationBadge({ filingId, onInspect, variant = 'default' }) {
  const styles =
    variant === 'subtle'
      ? 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0B1F3A]/40 hover:bg-slate-100 hover:text-[#0B1F3A]'
      : 'bg-[#0B1F3A]/5 text-[#0B1F3A] border-[#0B1F3A]/20 hover:bg-[#0B1F3A] hover:text-white hover:border-[#0B1F3A]';

  return (
    <button
      type="button"
      onClick={() => onInspect?.(filingId)}
      title={`Inspect raw JSON provenance for ${filingId}`}
      aria-label={`Inspect raw JSON provenance for ${filingId}`}
      className={`inline-flex min-h-[32px] items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] cursor-pointer ${styles}`}
    >
      <FileCode2 className="h-3 w-3 shrink-0 opacity-75" />
      <span>{filingId}</span>
    </button>
  );
}
