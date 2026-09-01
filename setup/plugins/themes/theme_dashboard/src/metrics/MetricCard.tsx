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
   * @example sparkline={[28000, 32000, 41000, 38000, 48250]}
   */
  sparkline?: number[];
  /** Sparkline colour token. Default: follows change sign or 'var(--chart-1)' */
  sparklineColor?: string;
  /** Optional icon element rendered */
  icon?: React.ReactNode;
  /** Click handler */
  onClick?: () => void;
  className?: string;
}

/**
 * MetricCard — KPI summary card with balanced typography, spacious icon badge, and trend indicator.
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
        color: 'var(--card-foreground)',
        border: '1px solid var(--border)',
        borderRadius: 'calc(var(--radius, 0.5rem) + 4px)',
        padding: 'var(--card-padding, 1.35rem 1.5rem)',
        boxShadow: 'var(--shadow-sm, 0 1px 3px rgba(0,0,0,0.1))',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        minWidth: 0,
        minHeight: '135px',
        boxSizing: 'border-box',
        gap: '0.85rem',
        cursor: onClick ? 'pointer' : undefined,
        transition: 'box-shadow 150ms ease, border-color 150ms ease',
      }}
    >
      {/* Top row: Title on left, Prominent Icon Badge on right */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <span
          style={{
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: 'var(--muted-foreground)',
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </span>

        {icon && (
          <div
            style={{
              width: '2.75rem',
              height: '2.75rem',
              borderRadius: 'calc(var(--radius) + 2px)',
              background: 'color-mix(in oklch, var(--primary) 14%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
              flexShrink: 0,
              fontSize: '1.25rem',
              boxShadow: '0 2px 8px color-mix(in oklch, var(--primary) 15%, transparent)',
            }}
          >
            {icon}
          </div>
        )}
      </div>

      {/* Main KPI Value */}
      <div
        style={{
          fontSize: '1.875rem',
          fontWeight: 700,
          color: 'var(--foreground)',
          lineHeight: 1.15,
          letterSpacing: '-0.03em',
        }}
      >
        {value}
      </div>

      {/* Footer row: Change badge + Sparkline */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginTop: 'auto', width: '100%' }}>
        {change !== undefined ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: changeColor,
                background: `color-mix(in oklch, ${changeColor} 14%, transparent)`,
                borderRadius: 'calc(var(--radius) - 2px)',
                padding: '2px 8px',
                whiteSpace: 'nowrap',
              }}
            >
              {isPositive ? '▲' : '▼'} {Math.abs(change).toFixed(1)}%
            </span>
            {description && (
              <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>
                {description}
              </span>
            )}
          </div>
        ) : <div />}

        {sparkline && sparkline.length > 1 && (
          <div style={{ width: '80px', height: '28px', flexShrink: 0, marginLeft: 'auto' }}>
            <SparkLine data={sparkline} color={sparkColor} height={28} />
          </div>
        )}
      </div>
    </div>
  );
}
