import type { HTMLAttributes } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

const variantClass: Record<NonNullable<BadgeProps['variant']>, string> = {
  default:
    'bg-[var(--theme-bg-app)] text-[var(--theme-text-muted)] border border-[var(--theme-border)]',
  success: 'bg-[var(--theme-success-bg)] text-[var(--theme-success)]',
  warning: 'bg-[var(--theme-warning-bg)] text-[var(--theme-warning)]',
  danger: 'bg-[var(--theme-danger-bg)] text-[var(--theme-danger)]',
};

export function Badge({ variant = 'default', className = '', ...props }: BadgeProps) {
  const classes = [
    'inline-flex items-center rounded-[var(--theme-radius)] px-2 py-0.5 text-xs font-medium',
    'font-[var(--theme-font-sans)]',
    variantClass[variant],
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return <span className={classes} {...props} />;
}
