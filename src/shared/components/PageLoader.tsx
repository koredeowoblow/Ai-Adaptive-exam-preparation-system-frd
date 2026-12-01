import { GraduationCap } from 'lucide-react';
import { LayoutLoader } from './LayoutLoader';

export function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 backdrop-blur-[2px] text-text transition-opacity duration-150"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center text-white shadow-md shadow-primary/20">
          <GraduationCap size={24} aria-hidden="true" />
        </div>
        <div className="w-24 h-1 rounded-full bg-border overflow-hidden">
          <div className="h-full w-1/2 bg-primary rounded-full animate-[loader-slide_0.8s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}

const BARE_ROUTE_PREFIXES = ['/login', '/register', '/forgot-password', '/reset-password', '/exam/', '/onboarding'];

/**
 * Uses the in-shell LayoutLoader for standard authenticated pages and the brief PageLoader
 * for standalone/auth/exam screens.
 */
export function RoutePendingLoader() {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isBareRoute =
    pathname === '/' ||
    BARE_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  return isBareRoute ? <PageLoader /> : <LayoutLoader />;
}
