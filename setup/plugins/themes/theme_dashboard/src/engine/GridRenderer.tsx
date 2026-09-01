import React from 'react';
import type { GridBlock, MetricBlock, ChartBlock } from '../schema/schema';
import { MetricCard } from '../metrics/MetricCard';
import { AreaChart } from '../charts/AreaChart';
import { BarChart } from '../charts/BarChart';
import { LineChart } from '../charts/LineChart';
import { DonutChart } from '../charts/DonutChart';
import { PieChart } from '../charts/PieChart';
import { RadialBarChart } from '../charts/RadialBarChart';
import { useBreakpoint, resolveForBreakpoint } from './useBreakpoint';
import type { Breakpoint } from './useBreakpoint';

// ── Types ─────────────────────────────────────────────────────────────────────

interface GridRendererProps {
  block: GridBlock;
}

// ── ColSpan resolver ──────────────────────────────────────────────────────────

/**
 * [FIX-4] Resolves how many grid columns an item should span at the current breakpoint.
 * Delegates to shared resolveForBreakpoint with fallback of 1.
 */
function resolveColSpan(
  colSpan: MetricBlock['colSpan'] | ChartBlock['colSpan'],
  bp: Breakpoint,
): number {
  return resolveForBreakpoint(colSpan, bp, 1);
}

function resolveGridCols(columns: GridBlock['columns'], bp: Breakpoint): number {
  return resolveForBreakpoint(columns, bp, 1);
}

// ── ChartDataPoint → Recharts adapter ────────────────────────────────────────

/**
 * Convert ChartBlock.series (Array<{ name, data: ChartDataPoint[] }>) into
 * the flat-object array + series-config format expected by the existing chart components.
 */
function adaptSeries(series: ChartBlock['series']): {
  data: Record<string, unknown>[];
  lineConfigs: Array<{ key: string; label: string; color: string }>;
} {
  if (!series || series.length === 0) return { data: [], lineConfigs: [] };

  const xLabels: string[] = series[0].data.map((d) => d.x);
  const data = xLabels.map((label, i) => {
    const row: Record<string, unknown> = { name: label };
    for (const s of series) {
      row[s.name] = s.data[i]?.y ?? 0;
    }
    return row;
  });

  const lineConfigs = series.map((s) => ({
    key: s.name,
    label: s.name,
    color: s.color ?? 'var(--chart-1)',
  }));

  return { data, lineConfigs };
}

// ── Chart dispatcher ──────────────────────────────────────────────────────────

function ChartItemRenderer({ block }: { block: ChartBlock }): React.JSX.Element {
  const { data, lineConfigs } = adaptSeries(block.series);
  const barConfigs = lineConfigs.map((c) => ({ key: c.key, label: c.label, color: c.color }));

  const commonProps = {
    title: block.title,
    subtitle: block.subtitle,
    xKey: 'name' as const,
    data,
  };

  switch (block.chartType) {
    case 'line_graph': {
      // [FIX-2] Multi-series: AreaChart supports multiple lines.
      // Single-series: use LineChart for the classic line style.
      if (lineConfigs.length > 1) {
        return <AreaChart {...commonProps} lines={lineConfigs} />;
      }
      const first = lineConfigs[0];
      return <LineChart {...commonProps} yKey={first?.key ?? 'value'} label={first?.label ?? ''} color={first?.color} />;
    }
    case 'area_chart':
      return <AreaChart {...commonProps} lines={lineConfigs} />;
    case 'bar_chart':
      return <BarChart {...commonProps} bars={barConfigs} />;
    case 'donut_chart': {
      // [FIX-3] Each slice gets its own color cycling through the chart palette.
      // If the series has a single color defined, it is used for the first slice;
      // subsequent slices cycle through var(--chart-1) to var(--chart-5).
      const slices = data.map((row, idx) => ({
        label: String(row.name),
        value: Number(row[lineConfigs[0]?.key ?? ''] ?? 0),
        color: lineConfigs[idx % lineConfigs.length]?.color ?? `var(--chart-${(idx % 5) + 1})`,
      }));
      return <DonutChart slices={slices} title={block.title} subtitle={block.subtitle} />;
    }
    case 'pie_chart': {
      // [FIX-3] Same per-slice color cycling as donut_chart.
      const slices = data.map((row, idx) => ({
        label: String(row.name),
        value: Number(row[lineConfigs[0]?.key ?? ''] ?? 0),
        color: lineConfigs[idx % lineConfigs.length]?.color ?? `var(--chart-${(idx % 5) + 1})`,
      }));
      return <PieChart slices={slices} title={block.title} subtitle={block.subtitle} />;
    }
    case 'radial_bar': {
      // RadialBarChart needs { name, value, fill }[]
      const radialData = block.series[0]?.data.map((d, i) => ({
        name: d.x,
        value: d.y,
        fill: block.series[i % block.series.length]?.color ?? `var(--chart-${(i % 5) + 1})`,
      })) ?? [];
      return <RadialBarChart data={radialData} title={block.title} subtitle={block.subtitle} />;
    }
    default:
      return <div style={{ color: 'var(--muted-foreground)', fontSize: 'var(--text-sm)' }}>Unknown chart type</div>;
  }
}

// ── MetricBlock renderer ──────────────────────────────────────────────────────

function MetricItemRenderer({ block }: { block: MetricBlock }): React.JSX.Element {
  // Map MetricBlock.trend to MetricCard's change (numeric) + description props
  let change: number | undefined;
  let description: string | undefined;
  if (block.trend) {
    const parsed = parseFloat(block.trend.value.replace('%', '').replace('+', ''));
    change = block.trend.type === 'negative' ? -Math.abs(parsed) : Math.abs(parsed);
    description = block.trend.subText;
  }

  // Map named sparkline colors to CSS vars
  const sparklineColorMap: Record<string, string> = {
    green: 'var(--success)',
    red: 'var(--destructive)',
    blue: 'var(--chart-1)',
    purple: 'var(--chart-4)',
  };
  const rawSparkColor = block.sparkline?.color ?? '';
  const resolvedSparkColor = rawSparkColor.startsWith('var(') || rawSparkColor.startsWith('#')
    ? rawSparkColor
    : sparklineColorMap[rawSparkColor];

  return (
    <MetricCard
      title={block.title}
      value={String(block.value) + (block.unit ? ` ${block.unit}` : '')}
      change={change}
      description={description}
      sparkline={block.sparkline?.data}
      sparklineColor={resolvedSparkColor}
    />
  );
}

// ── GridRenderer ──────────────────────────────────────────────────────────────

/**
 * [FIX-4] Renders a GridBlock using CSS Grid with colSpan-based column spanning.
 * No ResponsiveWidth percentage arrays — all sizing is driven by colSpan + CSS Grid.
 */
export function GridRenderer({ block }: GridRendererProps): React.JSX.Element {
  const bp = useBreakpoint();
  const cols = resolveGridCols(block.columns, bp);
  const gap = block.gap ?? 'var(--card-gap, 1.25rem)';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gap,
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
      }}
    >
      {block.items.map((item, idx) => {
        const span = item.type === 'metric'
          ? resolveColSpan((item as MetricBlock).colSpan, bp)
          : resolveColSpan((item as ChartBlock).colSpan, bp);
        const clampedSpan = Math.min(span, cols);

        return (
          <div
            key={idx}
            style={{
              gridColumn: clampedSpan > 1 ? `span ${clampedSpan}` : undefined,
              minWidth: 0,
              width: '100%',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {item.type === 'metric' ? (
              <MetricItemRenderer block={item as MetricBlock} />
            ) : (
              <ChartItemRenderer block={item as ChartBlock} />
            )}
          </div>
        );
      })}
    </div>
  );
}

