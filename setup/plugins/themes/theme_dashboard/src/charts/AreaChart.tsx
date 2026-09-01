import React from 'react';
import {
  AreaChart as RechartsArea,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

/**
 * Resolves a height value for recharts ResponsiveContainer.
 * recharts only accepts a pixel number — if a CSS variable string like
 * 'var(--chart-h)' is passed, we read it from the document root and
 * parse it. Falls back to 320px if parsing fails.
 */
function resolveHeight(h: string | number): number {
  if (typeof h === 'number') return h;
  try {
    const match = h.match(/var\((--[\w-]+)\)/);
    if (match) {
      const val = getComputedStyle(document.documentElement)
        .getPropertyValue(match[1])
        .trim();
      // val may be e.g. 'clamp(16rem, 35vh, 22rem)' — just parse first number
      const px = parseFloat(val);
      if (!isNaN(px)) {
        // Convert rem to px if needed
        if (val.includes('rem')) return px * 16;
        return px;
      }
    }
    const direct = parseFloat(h);
    return isNaN(direct) ? 320 : direct;
  } catch {
    return 320;
  }
}


/** One line/area series */
export interface LineConfig {
  /** Key in each data object to plot on Y axis */
  key: string;
  /** Legend label */
  label: string;
  /** Any valid CSS colour or token, e.g. 'var(--chart-1)' */
  color: string;
  /** Fill opacity for the area. 0 = pure line, 0.15 = subtle fill. Default: 0.12 */
  fillOpacity?: number;
}

export interface AreaChartProps {
  /**
   * Array of data objects. Each object must have the key specified
   * in xKey plus every key listed in lines[].key.
   *
   * @example
   * data={[
   *   { month: 'Jan', revenue: 42000, expenses: 28000 },
   *   { month: 'Feb', revenue: 46000, expenses: 30000 },
   * ]}
   */
  data: Record<string, unknown>[];
  /** Key in each data object that maps to the X axis label */
  xKey: string;
  /** Series to plot (each becomes one area + legend entry) */
  lines: LineConfig[];
  /** Card title rendered above the chart */
  title?: string;
  /** Subtitle / axis description rendered below title */
  subtitle?: string;
  /**
   * Chart height. Accepts any CSS value.
   * Default: 'var(--chart-h)' which is responsive via clamp().
   */
  height?: string | number;
  /** Format Y-axis tick labels. Default: raw value */
  yAxisFormatter?: (value: number) => string;
  /** Format X-axis tick labels */
  xAxisFormatter?: (value: string) => string;
  /** Format tooltip values */
  tooltipFormatter?: (value: number, name: string) => string;
  /** Whether to show the legend. Default: true */
  showLegend?: boolean;
  /** Whether to show the grid. Default: true */
  showGrid?: boolean;
  /** Custom className for the outer wrapper */
  className?: string;
}

/** Custom tooltip */
const ChartTooltip = ({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
  formatter?: (v: number, n: string) => string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '0.5rem 0.75rem',
        boxShadow: 'var(--shadow-md)',
        fontSize: 'var(--text-sm)',
      }}
    >
      <div style={{ marginBottom: '0.25rem', fontWeight: 600, color: 'var(--foreground)' }}>
        {label}
      </div>
      {payload.map((p) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--muted-foreground)' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, flexShrink: 0 }} />
          <span>{p.name}: </span>
          <span style={{ fontWeight: 600, color: 'var(--foreground)' }}>
            {formatter ? formatter(p.value, p.name) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

/**
 * AreaChart — multi-series smooth area / line chart.
 *
 * @example
 * <AreaChart
 *   title="Revenue vs Expenses"
 *   subtitle="x: month  |  y: $ amount"
 *   data={[
 *     { month: 'Jan', revenue: 42000, expenses: 28000 },
 *     { month: 'Feb', revenue: 46000, expenses: 30000 },
 *   ]}
 *   xKey="month"
 *   lines={[
 *     { key: 'revenue',  label: 'Revenue',  color: 'var(--chart-1)' },
 *     { key: 'expenses', label: 'Expenses', color: 'var(--chart-2)', fillOpacity: 0.08 },
 *   ]}
 *   yAxisFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
 * />
 */
export function AreaChart({
  data,
  xKey,
  lines,
  title,
  subtitle,
  height = 320,
  yAxisFormatter,
  xAxisFormatter,
  tooltipFormatter,
  showLegend = true,
  showGrid = true,
  className,
}: AreaChartProps): React.JSX.Element {
  const wrapperStyle: React.CSSProperties = {
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: 'calc(var(--radius, 0.5rem) + 4px)',
    padding: 'var(--card-padding, 1.35rem 1.5rem)',
    boxShadow: 'var(--shadow-sm, 0 1px 3px rgba(0,0,0,0.1))',
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box' as const,
    display: 'flex',
    flexDirection: 'column' as const,
    minHeight: '280px',
  };

  return (
    <div style={wrapperStyle} className={className}>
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
        <RechartsArea data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <defs>
            {lines.map((l) => (
              <linearGradient key={l.key} id={`grad-${l.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={l.color} stopOpacity={l.fillOpacity ?? 0.12} />
                <stop offset="95%" stopColor={l.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              vertical={false}
            />
          )}
          <XAxis
            dataKey={xKey}
            tickFormatter={xAxisFormatter}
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
            content={<ChartTooltip formatter={tooltipFormatter} />}
            cursor={{ stroke: 'color-mix(in oklab, var(--foreground) 15%, transparent)', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          {showLegend && (
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 'var(--text-sm)', paddingTop: 16 }}
            />
          )}
          {lines.map((l) => (
            <Area
              key={l.key}
              type="monotone"
              dataKey={l.key}
              name={l.label}
              stroke={l.color}
              strokeWidth={2}
              fill={`url(#grad-${l.key})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          ))}
        </RechartsArea>
      </ResponsiveContainer>
    </div>
  );
}
