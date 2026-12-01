import { redirect, isRedirect } from '@tanstack/react-router';
import { queryKeys } from '../../../shared/queryKeys';
import { authApi } from '../api/auth.api';
import type { RouterContext } from '../../../routes/__root';

export interface GuardOptions {
  allowedRoles?: ('student' | 'admin' | 'superAdmin' | 'lecturer')[];
  requireOnboarded?: boolean;
}

const PUBLIC_AUTH_PATHS = new Set(['/', '/login', '/register', '/forgot-password', '/reset-password']);

function saveReturnPath() {
  if (typeof window === 'undefined') return;
  const pathname = window.location.pathname === '/' ? '/' : window.location.pathname.replace(/\/+$/, '');
  if (!PUBLIC_AUTH_PATHS.has(pathname)) {
    try {
      sessionStorage.setItem('auth_redirect', `${window.location.pathname}${window.location.search}`);
    } catch {
      // Ignore storage errors
    }
  }
}

export async function requireAuth(context: RouterContext, options: GuardOptions = {}) {
  try {
    const authData = await context.queryClient.fetchQuery({
      queryKey: queryKeys.auth.me(),
      queryFn: async () => {
        const response = await authApi.getMe();
        return response.data;
      },
      retry: false,
      staleTime: 5 * 60 * 1000,
    });

    if (!authData || !authData.id) {
      saveReturnPath();
      throw redirect({ to: '/login' });
    }

    if (options.allowedRoles && (!authData.role || !options.allowedRoles.includes(authData.role))) {
      if (authData.role === 'admin' || authData.role === 'superAdmin' || authData.role === 'lecturer') {
        throw redirect({ to: '/admin' });
      }
      throw redirect({ to: '/dashboard' });
    }

    if (options.requireOnboarded && authData.role === 'student' && !authData.isOnboarded && !authData.departmentId) {
      throw redirect({ to: '/onboarding' });
    }

    return authData;
  } catch (error: any) {
    if (isRedirect(error)) throw error;
    saveReturnPath();
    throw redirect({ to: '/login' });
  }
}
