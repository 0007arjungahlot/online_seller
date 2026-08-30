import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface DataChartSeries {
  key: string;
  label?: string;
  /** Falls back to --theme-primary if omitted. */
  color?: string;
}

export interface DataChartProps {
  variant: 'line' | 'bar';
  data: Record<string, string | number>[];
  xAxisKey: string;
  series: DataChartSeries[];
  height?: number;
}

// recharts needs resolved color strings, not CSS var() references, so we
// read the custom property off the document at render time.
function resolveThemeColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return value || fallback;
}

export function DataChart({ variant, data, xAxisKey, series, height = 300 }: DataChartProps) {
  const border = resolveThemeColor('--theme-border', '#e4e4e7');
  const muted = resolveThemeColor('--theme-text-muted', '#71717a');
  const primary = resolveThemeColor('--theme-primary', '#4f46e5');
  const card = resolveThemeColor('--theme-bg-card', '#ffffff');

  const Chart = variant === 'line' ? LineChart : BarChart;

  return (
    <div style={{ width: '100%', height }} className="font-[var(--theme-font-sans)]">
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={data}>
          <CartesianGrid stroke={border} strokeDasharray="3 3" />
          <XAxis dataKey={xAxisKey} stroke={muted} fontSize={12} />
          <YAxis stroke={muted} fontSize={12} />
          <Tooltip
            contentStyle={{ backgroundColor: card, border: `1px solid ${border}` }}
            labelStyle={{ color: muted }}
          />
          {series.map((s) =>
            variant === 'line' ? (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label ?? s.key}
                stroke={s.color ?? primary}
                strokeWidth={2}
                dot={false}
              />
            ) : (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label ?? s.key}
                fill={s.color ?? primary}
                radius={[4, 4, 0, 0]}
              />
            ),
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
}
