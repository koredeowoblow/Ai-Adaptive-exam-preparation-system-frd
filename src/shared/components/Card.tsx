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
    // Calm Academic Precision: subtle hairline borders, whisper-quiet elevation, smooth lift on interactive cards
    const tierClasses = {
      primary: 'bg-surface border-border/90 shadow-[0_1px_3px_rgba(15,23,42,0.05),0_4px_12px_rgba(15,23,42,0.03)]',
      secondary: 'bg-surface border-border/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
      tertiary: 'bg-surface-0 border-border/75',
    };

    const interactiveClass = interactive
      ? 'cursor-pointer transition-all duration-150 ease-out hover:border-border-hover hover:shadow-[0_4px_12px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.04)] hover:-translate-y-[1px] active:translate-y-0'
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
