import { forwardRef, type ButtonHTMLAttributes } from 'react';

/**
 * Base variants are fixed by the theme contract. If the source theme has
 * extra styles (e.g. "outline", "solid"), ADD them as extra union members
 * here — never remove or rename primary/secondary/ghost/danger.
 */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

// Every color/radius reference below is var(--theme-*) — swap the
// downloaded theme's markup/classNames in, but keep referencing tokens,
// never a literal hex/rgb (enforced by `npm run audit:colors`).
const variantClass: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-[var(--theme-primary)] text-[var(--theme-primary-fg)] hover:opacity-90',
  secondary:
    'bg-[var(--theme-bg-card)] text-[var(--theme-text-primary)] border border-[var(--theme-border)] hover:bg-[var(--theme-bg-app)]',
  ghost: 'bg-transparent text-[var(--theme-text-primary)] hover:bg-[var(--theme-bg-app)]',
  danger: 'bg-[var(--theme-danger)] text-[var(--theme-primary-fg)] hover:opacity-90',
};

const sizeClass: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'text-sm px-3 py-1.5',
  md: 'text-sm px-4 py-2',
  lg: 'text-base px-5 py-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className = '', ...props }, ref) => {
    const classes = [
      'inline-flex items-center justify-center gap-2 font-medium transition-colors',
      'rounded-[var(--theme-radius)] font-[var(--theme-font-sans)]',
      'disabled:opacity-50 disabled:pointer-events-none',
      variantClass[variant],
      sizeClass[size],
      className,
    ]
      .filter(Boolean)
      .join(' ');
    return <button ref={ref} className={classes} {...props} />;
  },
);

Button.displayName = 'Button';
