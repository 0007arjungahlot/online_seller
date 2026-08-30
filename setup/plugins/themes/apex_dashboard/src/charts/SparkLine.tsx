import React from 'react';
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

export interface SparkLineProps {
  /**
   * Flat array of numeric values (no labels needed).
   * @example
   * data={[120, 145, 130, 160, 155, 180, 175]}
   */
  data: number[];
  /** Line colour. Default: 'var(--chart-1)' */
  color?: string;
  /** Height in px. Default: 48 */
  height?: number;
  /** Width. Default: '100%' */
  width?: string | number;
  /** Whether to show a gradient fill under the line. Default: true */
  showFill?: boolean;
  /** Tooltip value formatter */
  valueFormatter?: (v: number) => string;
}

/**
 * SparkLine — tiny inline trend line, typically used inside MetricCard.
 *
 * @example
 * <SparkLine data={[120, 145, 130, 160, 155]} color="var(--chart-2)" height={48} />
 */
export function SparkLine({
  data,
  color = 'var(--chart-1)',
  height = 48,
  width = '100%',
  showFill = true,
  valueFormatter,
}: SparkLineProps): React.JSX.Element {
  const chartData = data.map((v, i) => ({ i, v }));
  const id = `spark-${Math.random().toString(36).slice(2, 7)}`;

  return (
    <ResponsiveContainer width={typeof width === 'number' ? width : '100%'} height={height}>
      <LineChart data={chartData} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
        {showFill && (
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor={color} stopOpacity={0.2} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
        )}
        <Tooltip
          formatter={((value: unknown) => [valueFormatter ? valueFormatter(value as number) : String(value), '']) as never}
          contentStyle={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            fontSize: 11,
            padding: '2px 8px',
          }}
          itemStyle={{ color: 'var(--foreground)' }}
          labelStyle={{ display: 'none' }}
        />
        <Line
          type="monotone"
          dataKey="v"
          stroke={color}
          strokeWidth={1.5}
          dot={false}
          activeDot={{ r: 2.5, strokeWidth: 0 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
