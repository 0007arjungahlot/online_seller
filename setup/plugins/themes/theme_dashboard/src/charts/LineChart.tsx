import React from 'react';
import {
  LineChart as RechartsLine,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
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

export interface LineChartProps {
  /**
   * Array of data objects.
   * @example
   * data={[
   *   { week: 'W1', value: 240 },
   *   { week: 'W2', value: 310 },
   * ]}
   */
  data: Record<string, unknown>[];
  /** Key for X axis labels */
  xKey: string;
  /** Key for Y axis values */
  yKey: string;
  /** Legend label for the line */
  label?: string;
  /** Line colour. Default: 'var(--chart-1)' */
  color?: string;
  /** Card title */
  title?: string;
  /** Subtitle */
  subtitle?: string;
  /** Chart height. Default: 'var(--chart-h)' */
  height?: string | number;
  /** Y axis tick formatter */
  yAxisFormatter?: (value: number) => string;
  /** Tooltip formatter */
  tooltipFormatter?: (value: number) => string;
  /** Show dots on data points. Default: false */
  showDots?: boolean;
  /** Show grid. Default: true */
  showGrid?: boolean;
  /** Line stroke width. Default: 2 */
  strokeWidth?: number;
  className?: string;
}

/**
 * LineChart — single clean line chart.
 *
 * @example
 * <LineChart
 *   title="Weekly Active Users"
 *   subtitle="x: week  |  y: users"
 *   data={[{ week: 'W1', users: 1200 }, { week: 'W2', users: 1450 }]}
 *   xKey="week"
 *   yKey="users"
 *   label="Active Users"
 *   color="var(--chart-1)"
 *   yAxisFormatter={(v) => `${(v / 1000).toFixed(1)}k`}
 * />
 */
export function LineChart({
  data,
  xKey,
  yKey,
  label = 'Value',
  color = 'var(--chart-1)',
  title,
  subtitle,
  height = 320,
  yAxisFormatter,
  tooltipFormatter,
  showDots = false,
  showGrid = true,
  strokeWidth = 2,
  className,
}: LineChartProps): React.JSX.Element {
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
        <RechartsLine data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          {showGrid && (
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          )}
          <XAxis
            dataKey={xKey}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            dy={8}
          />
          <YAxis
            tickFormatter={yAxisFormatter}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={yAxisFormatter ? 56 : 40}
          />
          <Tooltip
            cursor={{ stroke: 'color-mix(in oklab, var(--foreground) 15%, transparent)', strokeWidth: 1, strokeDasharray: '4 4' }}
            formatter={((value: unknown) => [tooltipFormatter ? tooltipFormatter(value as number) : String(value), label]) as never}
            contentStyle={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              boxShadow: 'var(--shadow-md)',
              fontSize: 'var(--text-sm)',
            }}
          />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 'var(--text-sm)', paddingTop: 16 }} />
          <Line
            type="monotone"
            dataKey={yKey}
            name={label}
            stroke={color}
            strokeWidth={strokeWidth}
            dot={showDots ? { r: 3, fill: color, strokeWidth: 0 } : false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        </RechartsLine>
      </ResponsiveContainer>
    </div>
  );
}
