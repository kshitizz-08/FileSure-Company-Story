/**
 * Design-system Button component tailored for FileSure institutional workflows.
 * Provides consistent sizing, touch-friendly targets, and deep navy focus rings.
 */

const VARIANT_CLASSES = {
  primary:
    'bg-[#0B1F3A] text-white border border-[#0B1F3A] hover:bg-[#132D52] disabled:bg-slate-300 disabled:border-slate-300',
  secondary:
    'bg-white text-[#0B1F3A] border border-slate-300 hover:bg-slate-50 hover:border-slate-400',
  subtle:
    'bg-slate-100 text-[#0B1F3A] border border-slate-200 hover:bg-slate-200/70',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-[#0B1F3A]',
  amber:
    'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100',
};

const SIZE_CLASSES = {
  sm: 'min-h-[38px] px-3 py-1.5 text-xs gap-1.5',
  md: 'min-h-[44px] px-4 py-2 text-sm gap-2',
};

export function Button({
  children,
  variant = 'secondary',
  size = 'sm',
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] focus-visible:ring-offset-1 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.secondary} ${SIZE_CLASSES[size] ?? SIZE_CLASSES.sm} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
