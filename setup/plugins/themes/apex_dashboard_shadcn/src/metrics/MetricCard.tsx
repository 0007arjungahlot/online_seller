import React from 'react';
import { SparkLine } from '../charts/SparkLine';

export interface MetricCardProps {
  /** Card title / KPI name */
  title: string;
  /** Main display value (string so you control formatting) */
  value: string;
  /**
   * % change vs previous period.
   * Positive → green badge. Negative → red badge. Omit → no badge.
   */
  change?: number;
  /** Label for the change badge, e.g. 'vs last month' */
  description?: string;
  /**
   * Optional sparkline data (flat number array).
   * Renders a small trend chart in the card footer.
   * @example sparkline={[120, 145, 130, 160, 155, 180]}
   */
  sparkline?: number[];
  /** Sparkline colour token. Default: follows change sign or 'var(--chart-1)' */
  sparklineColor?: string;
  /** Optional icon element rendered top-left */
  icon?: React.ReactNode;
  /** Click handler */
  onClick?: () => void;
  className?: string;
}

/**
 * MetricCard — KPI summary card with optional change badge and sparkline.
 *
 * @example
 * <MetricCard
 *   title="Total Revenue"
 *   value="$48,250"
 *   change={14.8}
 *   description="vs previous cycle"
 *   sparkline={[28000, 32000, 41000, 38000, 48250]}
 *   icon={<RevenueIcon />}
 * />
 */
export function MetricCard({
  title,
  value,
  change,
  description = 'vs last period',
  sparkline,
  sparklineColor,
  icon,
  onClick,
  className,
}: MetricCardProps): React.JSX.Element {
  const isPositive = change !== undefined && change >= 0;
  const changeColor = change === undefined
    ? 'var(--muted-foreground)'
    : isPositive ? 'var(--success)' : 'var(--destructive)';

  const sparkColor = sparklineColor ?? (isPositive ? 'var(--success)' : 'var(--destructive)');

  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'calc(var(--radius) + 4px)',
        padding: 'var(--space-5)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        boxSizing: 'border-box',
        gap: 'var(--space-3)',
        cursor: onClick ? 'pointer' : undefined,
        transition: 'box-shadow var(--transition-fast)',
      }}
      className={className}
    >
      {/* Header row: icon + title */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--muted-foreground)' }}>
          {title}
        </span>
        {icon && (
          <span
            style={{
              width: '2rem',
              height: '2rem',
              borderRadius: 'var(--radius)',
              background: 'color-mix(in oklab, var(--primary) 10%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
              flexShrink: 0,
            }}
          >
            {icon}
          </span>
        )}
      </div>

      {/* Main value */}
      <div style={{ fontSize: 'var(--text-3xl)', fontWeight: 700, color: 'var(--foreground)', lineHeight: 1 }}>
        {value}
      </div>

      {/* Change badge + sparkline */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
        {change !== undefined && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
                color: changeColor,
                background: `color-mix(in oklab, ${changeColor} 12%, transparent)`,
                borderRadius: 'calc(var(--radius) - 2px)',
                padding: '2px 6px',
              }}
            >
              {isPositive ? '▲' : '▼'} {Math.abs(change).toFixed(1)}%
            </span>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)' }}>
              {description}
            </span>
          </div>
        )}

        {sparkline && sparkline.length > 1 && (
          <div style={{ width: '40%', minWidth: '4rem' }}>
            <SparkLine data={sparkline} color={sparkColor} height={36} />
          </div>
        )}
      </div>
    </div>
  );
}
