
import * as React from 'react';
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import { WifiOff, Compass, ArrowLeft } from 'lucide-react';

import { ErrorBoundary } from '../shared/components/ErrorBoundary';
import { Toaster } from 'sonner';
import { AuthRedirect } from '../features/auth/components/AuthRedirect';

import { useTheme } from '../shared/hooks/useTheme';
import { useInspectGuard } from '../shared/hooks/useInspectGuard';

const TanStackRouterDevtools = import.meta.env.DEV && import.meta.env.VITE_SHOW_DEVTOOLS === 'true'
  ? React.lazy(() =>
      import('@tanstack/react-router-devtools').then((m) => ({ default: m.TanStackRouterDevtools }))
    )
  : () => null;

const ReactQueryDevtools = import.meta.env.DEV && import.meta.env.VITE_SHOW_DEVTOOLS === 'true'
  ? React.lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools }))
    )
  : () => null;

export interface RouterContext {
  queryClient: QueryClient;
}

function OfflineBanner() {
  const [isOffline, setIsOffline] = React.useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  React.useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        backgroundColor: 'var(--color-danger, #ef4444)',
        color: '#ffffff',
        padding: '10px 16px',
        textAlign: 'center',
        fontSize: '0.875rem',
        fontWeight: 600,
        position: 'sticky',
        top: 0,
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
      }}
    >
      <WifiOff size={16} />
      <span>You are currently offline. Check your internet connection.</span>
    </div>
  );
}

function RootComponent() {
  useTheme();
  useInspectGuard();

  return (
    <>
      <OfflineBanner />
      <AuthRedirect />
      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
      <Toaster position="bottom-center" richColors />
      
      {/* Devtools gated behind explicit env flag */}
      {import.meta.env.DEV && import.meta.env.VITE_SHOW_DEVTOOLS === 'true' && (
        <React.Suspense fallback={null}>
          <TanStackRouterDevtools position="bottom-right" />
          <ReactQueryDevtools buttonPosition="bottom-left" />
        </React.Suspense>
      )}
    </>
  );
}

function NotFoundFallback() {
  return (
    <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-border bg-surface p-8 text-center shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-xl bg-primary-light text-primary flex items-center justify-center mx-auto">
          <Compass size={24} />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted m-0">
            404 • Page Not Found
          </p>
          <h1 className="text-xl font-bold text-text-primary m-0">
            This route doesn&apos;t exist in EduAdapt
          </h1>
          <p className="text-sm text-text-secondary m-0 leading-relaxed">
            The URL you opened is not part of the adaptive exam preparation app. Head back to your dashboard or practice hub to continue.
          </p>
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium no-underline hover:bg-primary-hover transition-colors"
          >
            <ArrowLeft size={15} />
            Go to Dashboard
          </Link>
          <Link
            to="/exam-prep"
            className="inline-flex items-center px-4 py-2 rounded-lg border border-border bg-surface-raised text-text-primary text-sm font-medium no-underline hover:bg-surface transition-colors"
          >
            Open Practice
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  notFoundComponent: NotFoundFallback,
});
