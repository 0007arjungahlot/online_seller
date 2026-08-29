import type { HTMLAttributes } from 'react';

export type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className = '', ...props }: CardProps) {
  const classes = [
    'bg-[var(--theme-bg-card)] border border-[var(--theme-border)]',
    'rounded-[var(--theme-radius)] font-[var(--theme-font-sans)] p-4',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return <div className={classes} {...props} />;
}
