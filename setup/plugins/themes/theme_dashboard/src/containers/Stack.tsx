import React from 'react';

export interface StackProps {
  /** Direction. Default: 'vertical' */
  direction?: 'vertical' | 'horizontal';
  /** Gap between items. Default: 'var(--space-4)' */
  gap?: string;
  /** Horizontal alignment (for vertical stacks). Default: 'stretch' */
  align?: React.CSSProperties['alignItems'];
  /** Vertical alignment (for horizontal stacks). Default: 'center' */
  justify?: React.CSSProperties['justifyContent'];
  /** Whether children should wrap (horizontal stacks only). Default: false */
  wrap?: boolean;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Stack — flex column or row with consistent gap.
 *
 * @example
 * // Vertical stack (column):
 * <Stack gap="var(--space-6)">
 *   <Section title="Overview">...</Section>
 *   <Grid cols="auto">...</Grid>
 * </Stack>
 *
 * // Horizontal row:
 * <Stack direction="horizontal" gap="var(--space-3)" align="center">
 *   <Badge>Active</Badge>
 *   <span>12 items</span>
 * </Stack>
 */
export function Stack({
  direction = 'vertical',
  gap = 'var(--space-4)',
  align,
  justify,
  wrap = false,
  children,
  className,
  style,
}: StackProps): React.JSX.Element {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: direction === 'vertical' ? 'column' : 'row',
        gap,
        alignItems: align ?? (direction === 'vertical' ? 'stretch' : 'center'),
        justifyContent: justify,
        flexWrap: wrap ? 'wrap' : 'nowrap',
        ...style,
      }}
      className={className}
    >
      {children}
    </div>
  );
}
