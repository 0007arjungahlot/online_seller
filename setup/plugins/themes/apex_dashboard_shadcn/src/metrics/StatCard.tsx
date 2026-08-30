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
        border: '1px solid var(--border)',
        borderLeft: `3px solid ${accentColor}`,
        borderRadius: 'calc(var(--radius) + 2px)',
        padding: 'var(--space-4)',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
        boxShadow: 'var(--shadow-sm)',
        height: '100%',
        boxSizing: 'border-box',
      }}
      className={className}
    >
      {icon && (
        <div
          style={{
            width: '2.5rem',
            height: '2.5rem',
            borderRadius: 'var(--radius)',
            background: `color-mix(in oklab, ${accentColor} 12%, transparent)`,
            color: accentColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      )}
      <div>
        <div style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', fontWeight: 500 }}>
          {label}
        </div>
        <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--foreground)', lineHeight: 1.2 }}>
          {value}
        </div>
        {subLabel && (
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', marginTop: 2 }}>
            {subLabel}
          </div>
        )}
      </div>
    </div>
  );
}
