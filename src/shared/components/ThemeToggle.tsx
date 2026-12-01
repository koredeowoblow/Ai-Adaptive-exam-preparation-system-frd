import * as React from 'react';
import { useTheme } from '../hooks/useTheme';
import { Sun, Moon } from 'lucide-react';

export interface ThemeToggleProps {
  className?: string;
  size?: 'sm' | 'md';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', size = 'md' }) => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const sizeClasses =
    size === 'sm'
      ? 'w-8 h-8 min-w-[32px] min-h-[32px] rounded-full'
      : 'w-9 h-9 min-w-[36px] min-h-[36px] rounded-lg';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className={`${sizeClasses} border border-border/80 bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-1 hover:border-border-hover flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
    >
      {isDark ? (
        <Sun size={size === 'sm' ? 15 : 17} className="text-warning transition-transform duration-200 rotate-0" />
      ) : (
        <Moon size={size === 'sm' ? 15 : 17} className="text-text-secondary transition-transform duration-200" />
      )}
    </button>
  );
};
