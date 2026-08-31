/**
 * @platform/theme — Core Screen Schema
 * ─────────────────────────────────────────────────────────────────────────────
 * Defines the full ScreenSchema type that portals declare to describe a screen.
 * Portals only declare WHAT goes on each screen — the theme engine handles all
 * layout, rendering, responsiveness, animation, and interaction.
 *
 * FIX-4: ResponsiveWidth (percentage array) removed.
 *         All sizing uses ColSpan (colSpan: ColSpan) uniformly.
 * FIX-6: ChartDataPoint introduced — series.data is Array<{x,y}> not number[].
 */

import type { ResponsiveColumns, ColSpan } from './formTypes';
import type {
  DynamicFormBlock,
  MultiStepFormBlock,
  DataTableBlock,
  StatusBoardBlock,
  FilterBarBlock,
} from './presets';

// ── Section Block Types ───────────────────────────────────────────────────────

export interface TitleSection {
  type: 'title';
  heading: string;
  subheading?: string;
}

export interface SectionHeaderBlock {
  type: 'section_header';
  title: string;
  subtitle?: string;
}

// ── Metric Block (KPI / Stat Card with Sparkline) ────────────────────────────

/** [FIX-4] colSpan replaces the removed ResponsiveWidth percentage array */
export interface MetricBlock {
  type: 'metric';
  colSpan?: ColSpan;           // e.g. { desktop: 1, tablet: 2, smartphone: 4 }
  title: string;
  value: string | number;
  unit?: string;               // e.g. 'ms', '%', '$'
  trend?: {
    type: 'positive' | 'negative' | 'neutral';
    value: string;             // e.g. '12.4%'
    subText?: string;          // e.g. 'vs last month'
  };
  sparkline?: {
    type: 'onlyline' | 'bars';
    color: 'green' | 'red' | 'blue' | 'purple' | string; // CSS var also accepted
    data: number[];
  };
}

// ── Chart Block ───────────────────────────────────────────────────────────────

/**
 * [FIX-6] Self-contained data point — eliminates silent parallel-array
 * length mismatch bugs that existed when labels and values were in separate arrays.
 */
export interface ChartDataPoint {
  x: string;  // category label e.g. 'Jan'
  y: number;  // numeric value
}

/** [FIX-4] colSpan replaces ResponsiveWidth. [FIX-6] series.data is ChartDataPoint[]. */
export interface ChartBlock {
  type: 'chart';
  colSpan?: ColSpan;
  title: string;
  subtitle?: string;
  chartType: 'line_graph' | 'area_chart' | 'bar_chart' | 'donut_chart' | 'pie_chart' | 'radial_bar';
  xAxis?: {
    label?: string;
  };
  yAxis?: {
    label?: string;
    min?: number;
    max?: number;
    format?: 'currency' | 'number' | 'percent' | 'compact'; // e.g. $38k, 1.84M, 99%
  };
  series: Array<{
    name: string;
    data: ChartDataPoint[];   // [FIX-6] self-contained per series — no parallel arrays
    color?: string;           // CSS var e.g. 'var(--primary)' or 'var(--chart-2)'
  }>;
}

// ── Grid Block ────────────────────────────────────────────────────────────────

/** Responsive CSS grid — contains MetricBlocks or ChartBlocks */
export interface GridBlock {
  type: 'grid';
  columns: ResponsiveColumns;  // how many columns this grid has per breakpoint
  gap?: string;                // defaults to 'var(--space-4)'
  items: Array<MetricBlock | ChartBlock>;
}

// ── Custom Slot Block ───────────────────────────────────────────────────────────

/**
 * Escape hatch for fully custom React components that cannot be described
 * by the standard SDUI schema (e.g. 3D visualizers, drag-drop email builders,
 * live POS terminals, real-time whiteboards).
 *
 * Portals pass a `slots` map to `<DynamicScreen>` keyed by `slotId`.
 * The engine renders the portal's JSX seamlessly within the theme layout.
 *
 * @example
 * // Schema:
 * { type: 'custom_slot', slotId: 'email_canvas', title: 'Email Template' }
 *
 * // DynamicScreen usage:
 * <DynamicScreen schema={schema} slots={{ email_canvas: <EmailBuilder /> }} />
 */
export interface CustomSlotBlock {
  type: 'custom_slot';
  /** Unique slot identifier — must match a key in the `slots` prop of DynamicScreen */
  slotId: string;
  /** Optional section title rendered above the slot */
  title?: string;
  /** Optional subtitle rendered below the title */
  subtitle?: string;
  /** Wrap slot content in a themed Card. Default: true */
  wrapInCard?: boolean;
  /** Minimum height for the slot container. Default: '200px' */
  minHeight?: string;
}

// ── Screen Schema ─────────────────────────────────────────────────────────────

export interface ScreenSchema {
  metadata: {
    portal_type: 'dashboard' | 'admin' | 'merchant' | 'developer';
    theme: string; // e.g. 'apex_dashboard'
  };

  // Sidebar overrides (optional — AppShellLayout has sensible defaults)
  sidebar?: {
    header?: {
      logo?: { size: 'icon' | 'full'; url?: string };
      text?: { value: string; level: 'heading' | 'subheading' };
    };
    footer?: {
      showThemeToggle?: boolean; // dark/light toggle button in sidebar footer
      showLogout?: boolean;      // logout button in sidebar footer
      logoutAction?: string;     // action string e.g. 'user_logout'
    };
  };

  screen: {
    name: string;
    sidebar: {
      category: 'Main' | 'Sales' | 'Integrations' | 'Settings';
      priority: number;
      icon?: string;
    };
    header?: {
      title: string;
      badge?: {
        text: string;
        variant: 'blue_pill' | 'green_pill' | 'warning_pill' | 'red_pill';
      };
      actions?: Array<{
        label: string;
        action: string;
        variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive';
        icon?: string;
      }>;
    };
    sections: Array<
      | TitleSection
      | SectionHeaderBlock
      | GridBlock
      | CustomSlotBlock
      | DynamicFormBlock
      | MultiStepFormBlock
      | DataTableBlock
      | StatusBoardBlock
      | FilterBarBlock
    >;
  };
}
