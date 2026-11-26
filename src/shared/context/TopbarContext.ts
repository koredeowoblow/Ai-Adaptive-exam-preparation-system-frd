import * as React from 'react';
import type { BreadcrumbItem } from '../utils/routeMetadata';

export interface TopbarOverride {
  title?: string;
  breadcrumbs?: BreadcrumbItem[];
}

export interface TopbarContextValue {
  override: TopbarOverride | null;
  setOverride: React.Dispatch<React.SetStateAction<TopbarOverride | null>>;
}

export const TopbarContext = React.createContext<TopbarContextValue>({
  override: null,
  setOverride: () => {},
});
