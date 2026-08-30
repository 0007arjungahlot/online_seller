import React from 'react';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'destructive' | 'outline' | 'primary';
export type BadgeSize = 'sm' | 'md';

const VARIANT_STYLES: Record<BadgeVariant, React.CSSProperties> = {
  default:     { background: 'var(--muted)',        color: 'var(--muted-foreground)' },
  primary:     { background: 'color-mix(in oklab, var(--primary) 12%, transparent)',     color: 'var(--primary)' },
  success:     { background: 'color-mix(in oklab, var(--success) 12%, transparent)',     color: 'var(--success)' },
  warning:     { background: 'color-mix(in oklab, var(--warning) 15%, transparent)',     color: 'var(--warning)' },
  destructive: { background: 'color-mix(in oklab, var(--destructive) 12%, transparent)', color: 'var(--destructive)' },
  outline:     { background: 'transparent', color: 'var(--foreground)', border: '1px solid var(--border)' },
};

const SIZE_STYLES: Record<BadgeSize, React.CSSProperties> = {
  sm: { fontSize: 'var(--text-xs)', padding: '1px 6px', borderRadius: 'calc(var(--radius) - 2px)' },
  md: { fontSize: 'var(--text-xs)', padding: '2px 8px', borderRadius: 'calc(var(--radius))' },
};

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
  style?: React.CSSProperties;
}

export function Badge({ children, variant = 'default', size = 'md', className, style }: BadgeProps): React.JSX.Element {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        ...VARIANT_STYLES[variant],
        ...SIZE_STYLES[size],
        ...style,
      }}
      className={className}
    >
      {children}
    </span>
  );
}
