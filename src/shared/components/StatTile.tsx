import * as React from 'react';

export interface StatTileProps {
  value: string | number;
  label: string;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  progress?: number; // 0 to 100 percentage for mini progress bar
  badge?: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

/**
 * StatTile - compact, high-information-density metric card.
 * Follows Linear/Vercel design: label on top, value large with tabular nums,
 * contextual subtext or progress bar below, subtle hover lift.
 */
export const StatTile: React.FC<StatTileProps> = React.memo(({
  value,
  label,
  sub,
  icon,
  progress,
  badge,
  className = '',
  onClick,
}) => (
  <div
    className={`stat-card relative overflow-hidden group ${onClick ? 'cursor-pointer' : ''} ${className}`}
    onClick={onClick}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && onClick() : undefined}
  >
    <div className="flex items-start justify-between gap-2 w-full">
      <span className="stat-label truncate">{label}</span>
      {badge ? (
        <span className="shrink-0">{badge}</span>
      ) : icon ? (
        <span className="text-text-muted group-hover:text-primary transition-colors shrink-0">
          {icon}
        </span>
      ) : null}
    </div>

    <div className="flex items-baseline gap-2 my-0.5">
      <span className="stat-number">{value}</span>
    </div>

    {progress !== undefined && (
      <div className="w-full h-1.5 bg-surface-raised border border-transparent rounded-full overflow-hidden my-1.5">
        <div
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    )}

    {sub && (
      <div className="text-xs text-text-muted mt-0.5 flex items-center gap-1.5 leading-normal">
        {sub}
      </div>
    )}
  </div>
));

StatTile.displayName = 'StatTile';
