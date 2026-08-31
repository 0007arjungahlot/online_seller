import React from 'react';
import { cn } from './utils';

export type BadgeVariant = 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' | 'primary';
export type BadgeSize = 'sm' | 'md';

const VARIANT_STYLES: Record<BadgeVariant, React.CSSProperties> = {
  default:     { background: 'var(--primary)', color: 'var(--primary-foreground)', border: '1px solid transparent' },
  secondary:   { background: 'var(--secondary)', color: 'var(--secondary-foreground)', border: '1px solid transparent' },
  primary:     { background: 'color-mix(in oklab, var(--primary) 12%, transparent)', color: 'var(--primary)', border: '1px solid color-mix(in oklab, var(--primary) 30%, transparent)' },
  success:     { background: 'color-mix(in oklab, var(--success) 12%, transparent)', color: 'var(--success)', border: '1px solid color-mix(in oklab, var(--success) 30%, transparent)' },
  warning:     { background: 'color-mix(in oklab, var(--warning) 12%, transparent)', color: 'var(--warning)', border: '1px solid color-mix(in oklab, var(--warning) 30%, transparent)' },
  destructive: { background: 'color-mix(in oklab, var(--destructive) 12%, transparent)', color: 'var(--destructive)', border: '1px solid color-mix(in oklab, var(--destructive) 30%, transparent)' },
  outline:     { background: 'transparent', color: 'var(--foreground)', border: '1px solid var(--border)' },
};

const SIZE_STYLES: Record<BadgeSize, React.CSSProperties> = {
  sm: { fontSize: 'var(--text-xs)', padding: '1px 7px', borderRadius: 'calc(var(--radius) - 2px)' },
  md: { fontSize: 'var(--text-xs)', padding: '2px 9px', borderRadius: 'calc(var(--radius) - 2px)' },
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
        transition: 'background var(--transition-fast), color var(--transition-fast)',
        ...VARIANT_STYLES[variant],
        ...SIZE_STYLES[size],
        ...style,
      }}
      className={cn("inline-flex items-center font-semibold transition-colors", className)}
    >
      {children}
    </span>
  );
}
