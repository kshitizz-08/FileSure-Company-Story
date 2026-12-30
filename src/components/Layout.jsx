import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  Building2,
  CalendarClock,
  FileSpreadsheet,
  Info,
  LayoutDashboard,
  Menu,
  ShieldAlert,
  X,
} from 'lucide-react';
import filesureMark from '../assets/filesure-mark.svg';
import { formatDisplayDate } from '../utils/dateUtils.js';
import { formatInr } from '../utils/financialUtils.js';

const UNIT_OPTIONS = [
  { value: 'auto', label: 'Auto', ariaLabel: 'Auto INR unit scale' },
  { value: 'crores', label: '₹ Cr', ariaLabel: 'Display amounts in Crores' },
  { value: 'lakhs', label: '₹ L', ariaLabel: 'Display amounts in Lakhs' },
  { value: 'exact', label: 'Exact ₹', ariaLabel: 'Display exact INR amounts' },
];

const NAV_ITEMS = [
  { to: '/', label: 'Company Story', icon: LayoutDashboard },
  { to: '/timeline', label: 'Timeline', icon: CalendarClock },
  { to: '/analytics', label: 'Financial Analytics', icon: BarChart3 },
  { to: '/filings', label: 'Filing Explorer', icon: FileSpreadsheet },
  { to: '/data-quality', label: 'Data Quality', icon: ShieldAlert },
  { to: '/analyst', label: 'Filing Analyst', icon: Bot },
];

/**
 * Responsive FileSure shell supporting 375px/390px mobile, 768px tablet,
 * 1024px laptop, and 1440px desktop with skip-navigation, accessible focus states,
 * and zero horizontal overflow.
 */
export function Layout({ story, unitMode, onUnitModeChange, children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const criticalCount = story?.audit.summaryCounts.criticalIssues ?? 0;
  const totalIssues = story?.audit.summaryCounts.totalIssues ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0B1F3A] overflow-x-clip">
      {/* Keyboard Skip Navigation Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#0B1F3A] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Synthetic Source Disclosure Strip */}
      {story?.datasetNote && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-950">
          <div className="mx-auto flex max-w-[1320px] items-center justify-center gap-1.5 min-w-0">
            <Info className="h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden="true" />
            <span className="truncate sm:whitespace-normal min-w-0">
              Source Note (<code className="font-mono">public/filings.json</code>): "{story.datasetNote}"
              — Displayed verbatim with zero silent mutation.
            </span>
          </div>
        </div>
      )}

      {/* Primary Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-3">
            {/* Brand + Desktop Route Links (Fits cleanly at 1024px+ and 1440px+) */}
            <div className="flex items-center gap-3 xl:gap-5 min-w-0">
              <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
                <img
                  src={filesureMark}
                  alt="FileSure"
                  className="h-8 w-8 rounded-lg"
                />
                <div className="leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-base font-extrabold tracking-tight text-[#0B1F3A]">
                      FileSure
                    </span>
                    <span className="hidden xl:inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                      filesure.in
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-slate-600 hidden xl:block">
                    Corporate Filing Intelligence
                  </div>
                </div>
              </NavLink>

              <nav
                aria-label="Primary navigation"
                className="hidden lg:flex items-center gap-1 border-l border-slate-200 pl-3 xl:pl-5"
              >
                {NAV_ITEMS.map(({ to, label, icon: NavIcon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    className={({ isActive }) =>
                      `inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2 xl:px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#0B1F3A] text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]'
                      }`
                    }
                  >
                    <NavIcon className="hidden xl:inline h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Right Controls: Unit Scale Switcher & Tablet/Mobile Menu Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:flex items-center gap-2">
                <span className="hidden xl:inline text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Scale
                </span>
                <div
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
                  role="group"
                  aria-label="Display INR scale"
                >
                  {UNIT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-label={opt.ariaLabel}
                      aria-pressed={unitMode === opt.value}
                      onClick={() => onUnitModeChange(opt.value)}
                      className={`min-h-[34px] rounded-md px-2 xl:px-2.5 py-1 text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                        unitMode === opt.value
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-700 hover:text-[#0B1F3A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0B1F3A] hover:bg-slate-50 lg:hidden cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile & 768px Tablet Collapsible Navigation + Unit Selector */}
          {mobileMenuOpen && (
            <div
              id="mobile-nav-drawer"
              className="border-t border-slate-200 py-3 space-y-3 lg:hidden"
            >
              <nav aria-label="Mobile and tablet navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {NAV_ITEMS.map(({ to, label, icon: NavIcon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center gap-2.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#0B1F3A] text-white'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    <NavIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="md:hidden space-y-1.5 pt-1">
                <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Display INR Scale
                </div>
                <div
                  className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
                  role="group"
                  aria-label="Mobile display INR scale"
                >
                  {UNIT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-label={opt.ariaLabel}
                      aria-pressed={unitMode === opt.value}
                      onClick={() => onUnitModeChange(opt.value)}
                      className={`min-h-[44px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        unitMode === opt.value
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Entity Dossier Header Band */}
      {story && (
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-[1320px] px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between min-w-0">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  aria-hidden="true"
                  className="mt-0.5 hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#0B1F3A]"
                >
                  <Building2 className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#0B1F3A] break-words">
                      {story.company}
                    </h1>
                    <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {criticalCount} Critical · {totalIssues} Audit Flags
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>
                      Inc:{' '}
                      <strong className="font-semibold text-[#0B1F3A]">
                        {formatDisplayDate(story.incorporationDateIso)}
                      </strong>
                    </span>
                    <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
                    <span>
                      Directors:{' '}
                      <strong className="font-semibold text-[#0B1F3A]">
                        {story.governance.currentDirectors.join(', ') || 'None'}
                      </strong>
                    </span>
                    <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
                    <span>
                      Recorded Equity:{' '}
                      <strong className="font-semibold text-[#0B1F3A] tabular-nums">
                        {formatInr(story.governance.totalRecordedEquityInr, unitMode)}
                      </strong>
                    </span>
                    <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>
                    <span>
                      Source:{' '}
                      <strong className="font-mono font-semibold text-[#0B1F3A]">
                        {story.normalized.rawCount} rows ({story.normalized.uniqueCount} unique)
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 focus:outline-none min-w-0"
      >
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-4 text-center text-xs text-slate-600">
        <div className="mx-auto max-w-[1320px] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            <strong className="text-[#0B1F3A]">FileSure</strong> Corporate Intelligence • Designed for
            CAs, Legal Teams & Business Owners
          </span>
          <span>
            Single Source of Truth: <code className="font-mono text-[#0B1F3A]">public/filings.json</code>{' '}
            • Deterministic Audit Enabled
          </span>
        </div>
      </footer>
    </div>
  );
}
