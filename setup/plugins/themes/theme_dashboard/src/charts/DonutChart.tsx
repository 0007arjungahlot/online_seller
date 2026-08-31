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

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartProps {
  slices: DonutSlice[];
  title?: string;
  subtitle?: string;
  height?: string | number;
  centerLabel?: string;
  centerValue?: string;
  innerRadius?: number;
  showLegend?: boolean;
  valueFormatter?: (value: number) => string;
  className?: string;
}

/**
 * DonutChart — ring chart with optional centre label.
 *
 * @example
 * <DonutChart
 *   title="Revenue by Category"
 *   centerLabel="Total"
 *   centerValue="$124k"
 *   slices={[
 *     { label: 'Electronics', value: 42, color: 'var(--chart-1)' },
 *     { label: 'Clothing',    value: 28, color: 'var(--chart-2)' },
 *   ]}
 *   valueFormatter={(v) => `${v}%`}
 * />
 */
export function DonutChart({
  slices,
  title,
  subtitle,
  height = 320,
  centerLabel,
  centerValue,
  innerRadius = 60,
  showLegend = true,
  valueFormatter,
  className,
}: DonutChartProps): React.JSX.Element {

  /** Custom label element rendered inside the donut ring */
  const CentreContent = ({ cx, cy }: { cx: number; cy: number }) => (
    <>
      {centerValue && (
        <text x={cx} y={cy - (centerLabel ? 10 : 0)} textAnchor="middle" dominantBaseline="middle"
          fill="var(--foreground)" fontSize={22} fontWeight={700}>
          {centerValue}
        </text>
      )}
      {centerLabel && (
        <text x={cx} y={cy + (centerValue ? 16 : 0)} textAnchor="middle" dominantBaseline="middle"
          fill="var(--muted-foreground)" fontSize={12}>
          {centerLabel}
        </text>
      )}
    </>
  );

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
          {title && <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>{title}</h3>}
          {subtitle && <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', marginTop: '0.2rem' }}>{subtitle}</p>}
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
            innerRadius={`${innerRadius}%`}
            outerRadius="80%"
            paddingAngle={2}
            strokeWidth={0}
            label={(centerLabel || centerValue) ? (props) => <CentreContent cx={props.cx} cy={props.cy} /> : undefined}
            labelLine={false}
          >
            {slices.map((s, i) => <Cell key={i} fill={s.color} />)}
          </Pie>
          <Tooltip
            formatter={((value: unknown, name: unknown) => [
              valueFormatter ? valueFormatter(value as number) : String(value),
              String(name),
            ]) as never}
            contentStyle={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              boxShadow: 'var(--shadow-md)',
              fontSize: 'var(--text-sm)',
            }}
          />
          {showLegend && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 'var(--text-sm)', paddingTop: 8 }} />}
        </RechartsPie>
      </ResponsiveContainer>
    </div>
  );
}
