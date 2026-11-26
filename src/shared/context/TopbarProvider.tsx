import * as React from 'react';
import { TopbarContext, type TopbarOverride } from './TopbarContext';

export const TopbarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [override, setOverride] = React.useState<TopbarOverride | null>(null);

  return (
    <TopbarContext.Provider value={{ override, setOverride }}>
      {children}
    </TopbarContext.Provider>
  );
};
