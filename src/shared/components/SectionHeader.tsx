import * as React from 'react';

export interface SectionHeaderProps {
  title: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  icon,
  badge,
  action,
  description,
  className = '',
}) => {
  return (
    <div className={`flex flex-col gap-1 mb-3.5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <span className="text-primary shrink-0 flex items-center">
              {icon}
            </span>
          )}
          <h2 className="text-base font-semibold text-text-primary tracking-tight m-0 truncate">
            {title}
          </h2>
          {badge && (
            <span className="text-xs font-medium text-text-muted bg-surface-raised px-2 py-0.5 rounded-full border border-border shrink-0">
              {badge}
            </span>
          )}
        </div>
        {action && <div className="shrink-0 flex items-center">{action}</div>}
      </div>
      {description && (
        <p className="text-xs text-text-secondary m-0 leading-normal">
          {description}
        </p>
      )}
    </div>
  );
};
