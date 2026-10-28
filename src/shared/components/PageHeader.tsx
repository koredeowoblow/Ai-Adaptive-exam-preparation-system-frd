import * as React from 'react';

export interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  breadcrumb?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  eyebrow,
  breadcrumb,
  actions,
  children,
  className = '',
}) => {
  return (
    <header className={`flex flex-col gap-2 mb-6 ${className}`}>
      {(eyebrow || breadcrumb) && (
        <div className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
          {breadcrumb ? (
            <nav aria-label="Breadcrumb" className="text-xs text-text-muted flex items-center gap-1.5 font-medium">
              {breadcrumb}
            </nav>
          ) : (
            eyebrow
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-[26px] font-semibold text-text-primary tracking-tight leading-tight m-0">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-text-secondary leading-normal max-w-3xl m-0">
              {description}
            </p>
          )}
        </div>

        {(actions || children) && (
          <div className="flex items-center gap-2.5 flex-wrap shrink-0 sm:self-center">
            {actions}
            {children}
          </div>
        )}
      </div>
    </header>
  );
};
