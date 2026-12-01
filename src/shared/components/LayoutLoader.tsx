import { Skeleton } from './Skeleton';

/**
 * Lightweight, non-jarring skeleton loader that preserves the app shell
 * (desktop sidebar, topbar, mobile bottom bar) while route chunks or data load briefly.
 */
export function LayoutLoader() {
  return (
    <div
      role="status"
      aria-label="Loading view"
      className="min-h-screen flex flex-col bg-background-soft text-text-primary antialiased relative"
    >
      {/* Subtle slim top progress indicator */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-primary/15 overflow-hidden"
      >
        <div className="h-full w-1/3 bg-primary animate-[loader-slide_0.9s_ease-in-out_infinite]" />
      </div>

      {/* Desktop Sidebar Placeholder */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex flex-col fixed top-0 left-0 bottom-0 w-[240px] z-30 border-r border-border bg-[var(--sidebar-bg)] p-4 gap-5"
      >
        <div className="flex items-center gap-2.5 px-2 pt-1">
          <div className="w-8 h-8 rounded-lg bg-white/10" />
          <div className="h-4 w-24 rounded bg-white/10" />
        </div>
        <div className="space-y-2.5 pt-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-9 rounded-md bg-white/5" />
          ))}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-[240px] min-w-0 min-h-screen">
        {/* Topbar Placeholder */}
        <header
          aria-hidden="true"
          className="sticky top-0 z-40 w-full h-[60px] bg-surface border-b border-border flex items-center justify-between px-4 sm:px-6"
        >
          <Skeleton className="h-5 w-36 rounded-md" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        </header>

        {/* Main Content Skeleton */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-7 w-56 rounded-md" />
            <Skeleton className="h-4 w-80 max-w-full rounded" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <Skeleton className="h-64 rounded-xl" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-64 rounded-xl" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
