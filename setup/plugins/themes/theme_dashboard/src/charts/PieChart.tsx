import React from 'react';
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

function resolveHeight(h: string | number): number {
  if (typeof h === 'number') return h;
  try {
    const match = h.match(/var\((--[\w-]+)\)/);
    if (match) {
      const val = getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim();
      const px = parseFloat(val);
      if (!isNaN(px)) return val.includes('rem') ? px * 16 : px;
    }
    const d = parseFloat(h); return isNaN(d) ? 320 : d;
  } catch { return 320; }
}

export interface PieSlice {
  label: string;
  value: number;
  color: string;
}

export interface PieChartProps {
  /**
   * Array of slices.
   * @example
   * slices={[
   *   { label: 'New', value: 60, color: 'var(--chart-1)' },
   *   { label: 'Returning', value: 40, color: 'var(--chart-2)' },
   * ]}
   */
  slices: PieSlice[];
  title?: string;
  subtitle?: string;
  height?: string | number;
  showLegend?: boolean;
  valueFormatter?: (value: number) => string;
  className?: string;
}

/**
 * PieChart — solid pie chart (use DonutChart if you want a ring with centre label).
 *
 * @example
 * <PieChart
 *   title="Customer Type"
 *   slices={[
 *     { label: 'New Customers',       value: 60, color: 'var(--chart-1)' },
 *     { label: 'Returning Customers', value: 40, color: 'var(--chart-2)' },
 *   ]}
 *   valueFormatter={(v) => `${v}%`}
 * />
 */
export function PieChart({
  slices,
  title,
  subtitle,
  height = 320,
  showLegend = true,
  valueFormatter,
  className,
}: PieChartProps): React.JSX.Element {
  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'calc(var(--radius) + 4px)',
        padding: 'var(--space-6)',
        boxShadow: 'var(--shadow-sm)',
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
      }}
      className={className}
    >
      {(title || subtitle) && (
        <div style={{ marginBottom: 'var(--space-4)' }}>
          {title && (
            <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>
              {title}
            </h3>
          )}
          {subtitle && (
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', marginTop: '0.2rem' }}>
              {subtitle}
            </p>
          )}
        </div>
      )}
      <ResponsiveContainer width="100%" height={resolveHeight(height)}>
        <RechartsPie>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="label"
            cx="50%"
            cy="50%"
            outerRadius="80%"
            paddingAngle={2}
            strokeWidth={0}
          >
            {slices.map((s, i) => (
              <Cell key={i} fill={s.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={((value: unknown, name: unknown) => [valueFormatter ? valueFormatter(value as number) : String(value), String(name)]) as never}
            contentStyle={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              boxShadow: 'var(--shadow-md)',
              fontSize: 'var(--text-sm)',
            }}
          />
          {showLegend && (
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 'var(--text-sm)', paddingTop: 8 }} />
          )}
        </RechartsPie>
      </ResponsiveContainer>
    </div>
  );
}
