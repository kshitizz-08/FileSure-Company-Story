/**
 * Shimmering skeleton screen matching the FileSure dashboard layout during dataset load.
 */
export function LoadingSkeleton() {
  return (
    <div
      className="min-h-screen bg-[#F4F6F9]"
      role="status"
      aria-live="polite"
      aria-label="Loading corporate filing intelligence"
    >
      {/* Top Bar Skeleton */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-200" />
            <div className="space-y-1.5">
              <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
              <div className="h-2.5 w-36 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
          <div className="hidden md:flex gap-2">
            <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>

      {/* Dossier Masthead Skeleton */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1320px] px-4 py-4 sm:px-6 lg:px-8 space-y-2">
          <div className="h-6 w-72 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="h-3.5 w-96 max-w-full animate-pulse rounded bg-slate-100" />
        </div>
      </div>

      {/* Content Skeleton */}
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <div className="fs-card p-5 space-y-4">
          <div className="h-5 w-52 animate-pulse rounded bg-slate-200" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-28 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-28 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="fs-card p-5 space-y-3">
              <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200" />
              <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>

        <div className="fs-card p-5 space-y-3">
          <div className="h-5 w-60 animate-pulse rounded bg-slate-200" />
          <div className="h-64 w-full animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>
      <span className="sr-only">Loading and auditing public/filings.json...</span>
    </div>
  );
}
