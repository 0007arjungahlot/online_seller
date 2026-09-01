import React from 'react';
import {
  BarChart as RechartsBar,
  Bar,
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

export interface BarConfig {
  /** Key in each data object to plot */
  key: string;
  /** Legend label */
  label: string;
  /** Any valid CSS colour or token, e.g. 'var(--chart-1)' */
  color: string;
  /** Bar fill radius (top corners). Default: 4 */
  radius?: number;
}

export interface BarChartProps {
  /**
   * Array of data objects.
   * @example
   * data={[
   *   { category: 'Electronics', sales: 12000, target: 15000 },
   *   { category: 'Clothing',    sales: 8000,  target: 9000  },
   * ]}
   */
  data: Record<string, unknown>[];
  /** Key in each data object that maps to the X axis label */
  xKey: string;
  /** Bar series to render */
  bars: BarConfig[];
  /** Card title */
  title?: string;
  /** Subtitle / axis description */
  subtitle?: string;
  /** Chart height. Default: 'var(--chart-h)' */
  height?: string | number;
  /** Whether bars are stacked. Default: false (grouped) */
  stacked?: boolean;
  /** Format Y-axis tick labels */
  yAxisFormatter?: (value: number) => string;
  /** Format tooltip values */
  tooltipFormatter?: (value: number, name: string) => string;
  /** Show legend. Default: true */
  showLegend?: boolean;
  /** Show grid. Default: true */
  showGrid?: boolean;
  /** Horizontal bar orientation. Default: false (vertical) */
  horizontal?: boolean;
  className?: string;
}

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
      <div style={{ marginBottom: '0.25rem', fontWeight: 600, color: 'var(--foreground)' }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--muted-foreground)' }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: p.color, flexShrink: 0 }} />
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
 * BarChart — grouped or stacked vertical/horizontal bar chart.
 *
 * @example
 * <BarChart
 *   title="Sales by Category"
 *   subtitle="x: category  |  y: $ sales vs target"
 *   data={[
 *     { category: 'Electronics', sales: 12000, target: 15000 },
 *     { category: 'Clothing',    sales: 8000,  target: 9000  },
 *   ]}
 *   xKey="category"
 *   bars={[
 *     { key: 'sales',  label: 'Actual Sales', color: 'var(--chart-1)' },
 *     { key: 'target', label: 'Target',       color: 'var(--chart-2)' },
 *   ]}
 *   yAxisFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
 * />
 */
export function BarChart({
  data,
  xKey,
  bars,
  title,
  subtitle,
  height = 320,
  stacked = false,
  yAxisFormatter,
  tooltipFormatter,
  showLegend = true,
  showGrid = true,
  horizontal = false,
  className,
}: BarChartProps): React.JSX.Element {
  const wrapperStyle: React.CSSProperties = {
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: 'calc(var(--radius, 0.5rem) + 4px)',
    padding: 'var(--card-padding, 1.35rem 1.5rem)',
    boxShadow: 'var(--shadow-sm, 0 1px 3px rgba(0,0,0,0.1))',
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '280px',
  };

  const layout = horizontal ? 'vertical' : 'horizontal';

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
        <RechartsBar data={data} layout={layout} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border)"
              horizontal={!horizontal}
              vertical={horizontal}
            />
          )}
          {horizontal ? (
            <>
              <XAxis type="number" tickFormatter={yAxisFormatter} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey={xKey} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} width={90} />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} dy={8} />
              <YAxis tickFormatter={yAxisFormatter} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} axisLine={false} tickLine={false} width={yAxisFormatter ? 56 : 40} />
            </>
          )}
          <Tooltip
            content={<ChartTooltip formatter={tooltipFormatter} />}
            cursor={{ fill: 'color-mix(in oklab, var(--foreground) 6%, transparent)', radius: 4 }}
          />
          {showLegend && (
            <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: 'var(--text-sm)', paddingTop: 16 }} />
          )}
          {bars.map((b) => (
            <Bar
              key={b.key}
              dataKey={b.key}
              name={b.label}
              fill={b.color}
              stackId={stacked ? 'stack' : undefined}
              radius={[b.radius ?? 4, b.radius ?? 4, 0, 0]}
              maxBarSize={48}
            />
          ))}
        </RechartsBar>
      </ResponsiveContainer>
    </div>
  );
}
