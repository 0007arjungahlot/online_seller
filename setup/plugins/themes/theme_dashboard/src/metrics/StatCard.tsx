import React from 'react';

export interface StatCardProps {
  /** Label */
  label: string;
  /** Primary display value */
  value: string;
  /** Optional sub-label below the value */
  subLabel?: string;
  /**
   * Accent colour for the left border. Use a CSS token or colour.
   * Default: 'var(--primary)'
   */
  accentColor?: string;
  /** Optional icon */
  icon?: React.ReactNode;
  className?: string;
}

/**
 * StatCard — compact stat display with a coloured left border accent.
 * Simpler than MetricCard — no change badge, no sparkline.
 *
 * @example
 * <StatCard
 *   label="Total Orders"
 *   value="1,248"
 *   subLabel="This month"
 *   accentColor="var(--chart-2)"
 * />
 */
export function StatCard({ label, value, subLabel, accentColor = 'var(--primary)', icon, className }: StatCardProps): React.JSX.Element {
  return (
    <div
      style={{
        background: 'var(--card)',
        color: 'var(--card-foreground)',
        border: '1px solid var(--border)',
        borderLeft: `4px solid ${accentColor}`,
        borderRadius: 'calc(var(--radius) + 4px)',
        padding: '1.25rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1.25rem',
        boxShadow: 'var(--shadow-sm)',
        height: '100%',
        minHeight: '110px',
        boxSizing: 'border-box',
        transition: 'all var(--transition-fast)',
      }}
      className={`hover:shadow-md ${className ?? ''}`}
    >
      {icon && (
        <div
          style={{
            width: '3rem',
            height: '3rem',
            borderRadius: 'calc(var(--radius) + 2px)',
            background: `color-mix(in oklch, ${accentColor} 14%, transparent)`,
            color: accentColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            fontSize: '1.25rem',
            boxShadow: `0 2px 8px color-mix(in oklch, ${accentColor} 15%, transparent)`,
          }}
        >
          {icon}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: '0.8125rem', color: 'var(--muted-foreground)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
          {label}
        </div>
        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--foreground)', lineHeight: 1.15, letterSpacing: '-0.02em' }}>
          {value}
        </div>
        {subLabel && (
          <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: 2 }}>
            {subLabel}
          </div>
        )}
      </div>
    </div>
  );
}
