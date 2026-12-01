import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data stays fresh for 2 minutes to avoid redundant refetches during navigation
      staleTime: 2 * 60 * 1000,

      // Keep cached query results in memory for 15 minutes
      gcTime: 15 * 60 * 1000,

      // Fail fast on client/auth errors and limit transient retries to 1 so pages never stall
      retry: (failureCount, error: any) => {
        const status = error?.response?.status;
        if (status === 401 || status === 403 || status === 404 || status === 422) {
          return false;
        }
        return failureCount < 1;
      },
      retryDelay: 600,

      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});
