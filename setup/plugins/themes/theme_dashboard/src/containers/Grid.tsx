import React from 'react';

export interface GridProps {
  /**
   * Number of columns — or 'auto' for responsive auto-fit.
   * - 'auto'   → repeat(auto-fit, minmax(min(100%, 16rem), 1fr))
   * - 1|2|3|4  → fixed column count on all screens
   * Default: 'auto'
   */
  cols?: 'auto' | 1 | 2 | 3 | 4;
  /**
   * Minimum column width when cols='auto'. Default: '14rem'
   * Use rem values only.
   */
  minColWidth?: string;
  /** Gap between cells. Default: 'var(--space-4)' */
  gap?: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const COL_MAP: Record<number, string> = {
  1: 'repeat(1, 1fr)',
  2: 'repeat(2, minmax(0, 1fr))',
  3: 'repeat(3, minmax(0, 1fr))',
  4: 'repeat(4, minmax(0, 1fr))',
};

/**
 * Grid — responsive CSS grid wrapper.
 *
 * @example
 * // Auto-responsive (collapses gracefully on mobile):
 * <Grid cols="auto" minColWidth="14rem" gap="var(--space-4)">
 *   <MetricCard ... />
 *   <MetricCard ... />
 *   <MetricCard ... />
 *   <MetricCard ... />
 * </Grid>
 *
 * // Fixed 2-column layout:
 * <Grid cols={2} gap="var(--space-6)">
 *   <AreaChart ... />
 *   <BarChart  ... />
 * </Grid>
 */
export function Grid({
  cols = 'auto',
  minColWidth = '14rem',
  gap = 'var(--space-4)',
  children,
  className,
  style,
}: GridProps): React.JSX.Element {
  const gridTemplateColumns =
    cols === 'auto'
      ? `repeat(auto-fit, minmax(min(100%, ${minColWidth}), 1fr))`
      : COL_MAP[cols] ?? COL_MAP[2];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns,
        gap,
        width: '100%',
        ...style,
      }}
      className={className}
    >
      {children}
    </div>
  );
}
