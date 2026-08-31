import React from 'react';

export interface ProgressCardProps {
  /** Card title */
  title: string;
  /** Progress items to display */
  items: {
    label: string;
    /** 0–100 */
    value: number;
    /** Bar colour token. Default: 'var(--chart-1)' */
    color?: string;
    /** Formatted value string to show on the right, e.g. '82%' or '$12k' */
    displayValue?: string;
  }[];
  className?: string;
}

/**
 * ProgressCard — card showing multiple horizontal progress bars.
 *
 * @example
 * <ProgressCard
 *   title="Goal Progress"
 *   items={[
 *     { label: 'Revenue',    value: 82, displayValue: '82%',  color: 'var(--chart-1)' },
 *     { label: 'New Users',  value: 65, displayValue: '65%',  color: 'var(--chart-2)' },
 *     { label: 'Retention',  value: 91, displayValue: '91%',  color: 'var(--chart-3)' },
 *   ]}
 * />
 */
export function ProgressCard({ title, items, className }: ProgressCardProps): React.JSX.Element {
  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'calc(var(--radius) + 4px)',
        padding: 'var(--space-5)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        height: '100%',
        boxSizing: 'border-box',
      }}
      className={className}
    >
      <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>
        {title}
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {items.map((item) => (
          <div key={item.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)' }}>
                {item.label}
              </span>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--foreground)' }}>
                {item.displayValue ?? `${item.value}%`}
              </span>
            </div>
            {/* Track */}
            <div
              style={{
                width: '100%',
                height: 6,
                borderRadius: 9999,
                background: 'var(--muted)',
                overflow: 'hidden',
              }}
            >
              {/* Fill */}
              <div
                style={{
                  width: `${Math.min(100, Math.max(0, item.value))}%`,
                  height: '100%',
                  borderRadius: 9999,
                  background: item.color ?? 'var(--chart-1)',
                  transition: 'width var(--transition-slow)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
