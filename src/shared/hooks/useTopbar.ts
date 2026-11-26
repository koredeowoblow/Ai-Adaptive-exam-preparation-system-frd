import * as React from 'react';
import { TopbarContext, type TopbarOverride } from '../context/TopbarContext';

/**
 * Hook for pages to override the Topbar title and breadcrumbs at runtime.
 * Automatically cleans up on unmount.
 */
export function useTopbar(override: TopbarOverride) {
  const { setOverride } = React.useContext(TopbarContext);

  const title = override.title;
  const breadcrumbs = override.breadcrumbs;
  const serializedBreadcrumbs = JSON.stringify(breadcrumbs);

  React.useEffect(() => {
    setOverride({
      title,
      breadcrumbs: serializedBreadcrumbs ? JSON.parse(serializedBreadcrumbs) : undefined,
    });

    return () => {
      setOverride(null);
    };
  }, [title, serializedBreadcrumbs, setOverride]);
}

export function useTopbarOverride() {
  return React.useContext(TopbarContext).override;
}
