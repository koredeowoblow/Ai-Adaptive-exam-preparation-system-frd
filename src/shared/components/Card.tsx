import * as React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  tier?: 'primary' | 'secondary' | 'tertiary';
  compact?: boolean;
  as?: React.ElementType;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className = '',
      interactive = false,
      tier = 'secondary',
      compact = false,
      as: Component = 'div',
      children,
      ...props
    },
    ref
  ) => {
    // 12-14px radius (rounded-xl), hairline border-first, subtle hover lift if interactive
    const tierClasses = {
      primary: 'bg-surface border-border shadow-1',
      secondary: 'bg-surface border-border',
      tertiary: 'bg-surface-raised border-border/70',
    };

    const interactiveClass = interactive
      ? 'cursor-pointer transition-all duration-150 ease-out hover:border-border-hover hover:shadow-2 hover:-translate-y-[1px] active:translate-y-0'
      : '';

    const paddingClass = compact ? 'p-4' : 'p-5';

    const combinedClasses = [
      'card',
      'rounded-xl border',
      paddingClass,
      tierClasses[tier],
      interactiveClass,
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <Component ref={ref} className={combinedClasses} {...props}>
        {children}
      </Component>
    );
  }
);

Card.displayName = 'Card';
