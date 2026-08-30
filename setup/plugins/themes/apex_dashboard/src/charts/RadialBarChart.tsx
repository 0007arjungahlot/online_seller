import React from 'react';
import {
  RadialBarChart as RechartsRadial,
  RadialBar,
  Legend,
  ResponsiveContainer,
  Tooltip,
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

export interface RadialBarChartProps {
  /**
   * Array of radial bars (rings).
   * @example
   * data={[
   *   { name: 'Sales',   value: 82, fill: 'var(--chart-1)' },
   *   { name: 'Support', value: 65, fill: 'var(--chart-2)' },
   *   { name: 'Dev',     value: 91, fill: 'var(--chart-3)' },
   * ]}
   */
  data: { name: string; value: number; fill: string }[];
  /** Total/max value for the bars (bars fill proportional to max). Default: 100 */
  max?: number;
  title?: string;
  subtitle?: string;
  height?: string | number;
  showLegend?: boolean;
  valueFormatter?: (value: number) => string;
  className?: string;
}

/**
 * RadialBarChart — concentric rings showing progress/completion.
 *
 * @example
 * <RadialBarChart
 *   title="Team Performance"
 *   data={[
 *     { name: 'Sales',   value: 82, fill: 'var(--chart-1)' },
 *     { name: 'Support', value: 65, fill: 'var(--chart-2)' },
 *   ]}
 *   valueFormatter={(v) => `${v}%`}
 * />
 */
export function RadialBarChart({
  data,
  title,
  subtitle,
  height = 320,
  showLegend = true,
  valueFormatter,
  className,
}: RadialBarChartProps): React.JSX.Element {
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
        <RechartsRadial
          cx="50%"
          cy="50%"
          innerRadius="20%"
          outerRadius="90%"
          barSize={12}
          data={data}
        >
          <RadialBar
            dataKey="value"
            background={{ fill: 'var(--muted)' }}
            cornerRadius={6}
          />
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
            <Legend
              iconType="circle"
              iconSize={8}
              layout="vertical"
              verticalAlign="middle"
              align="right"
              wrapperStyle={{ fontSize: 'var(--text-sm)' }}
            />
          )}
        </RechartsRadial>
      </ResponsiveContainer>
    </div>
  );
}
