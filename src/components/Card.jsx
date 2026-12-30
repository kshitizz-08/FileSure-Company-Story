/**
 * Design-system Card container with uniform surface, border, radius, and optional header slot.
 */

export function Card({ children, className = '', hover = false, padding = 'p-5' }) {
  return (
    <div
      className={`fs-card ${hover ? 'fs-card-hover' : ''} ${padding} min-w-0 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, icon: Icon, iconTone = 'navy', action }) {
  const iconBg = {
    navy: 'bg-[#0B1F3A]/8 text-[#0B1F3A]',
    positive: 'bg-emerald-50 text-emerald-700',
    negative: 'bg-red-50 text-red-700',
    warning: 'bg-amber-50 text-amber-700',
  }[iconTone] ?? 'bg-[#0B1F3A]/8 text-[#0B1F3A]';

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
      <div className="flex items-start gap-2.5 min-w-0">
        {Icon && (
          <span className={`mt-0.5 rounded-lg p-2 shrink-0 ${iconBg}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0B1F3A] leading-snug">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
