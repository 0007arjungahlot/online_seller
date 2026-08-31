/**
 * @platform/theme — Preset Block Types
 * ─────────────────────────────────────────────────────────────────────────────
 * All composable preset block type definitions:
 *   DynamicFormBlock, MultiStepFormBlock, DataTableBlock,
 *   StatusBoardBlock, FilterBarBlock
 *
 * FIX-1: dataKey on DataTableBlock & StatusBoardBlock for live data injection
 * FIX-2: validation config on DynamicFormBlock & MultiStepFormBlock
 * FIX-3: associatedTableId on FilterBarBlock for auto filter_bar → data_table wiring
 */

import type { ResponsiveColumns, FormField, FormActionsConfig } from './formTypes';

// ── Dynamic Form Block ────────────────────────────────────────────────────────

/** [FIX-2] Validation config block — controls when and how validation runs */
export interface ValidationConfig {
  /**
   * When validation runs:
   * - 'onSubmit' (default): validate all fields when submit is pressed
   * - 'onBlur': validate a field when user leaves it
   * - 'onChange': validate a field on every keystroke
   */
  mode?: 'onSubmit' | 'onBlur' | 'onChange';
  /**
   * [FIX-2] Async validation: emits this action name via onAction with { field, value }.
   * Portal performs the async check (e.g. slug uniqueness) and resolves valid/invalid
   * back to the form engine via a returned promise.
   */
  asyncValidateAction?: string;
}

export interface DynamicFormBlock {
  type: 'dynamic_form';
  id: string;
  title?: string;
  subtitle?: string;
  layout?: {
    columns: ResponsiveColumns;
    gap?: string;
  };
  fieldsets?: Array<{
    title?: string;
    description?: string;
    showDivider?: boolean;
    fields: FormField[];
  }>;
  fields?: FormField[];          // use when no fieldsets/sections needed
  actions: FormActionsConfig;
  initialValues?: Record<string, unknown>; // pre-fills fields for edit mode

  // [FIX-2] Validation config
  validation?: ValidationConfig;
}

// ── Multi-Step Form Block ─────────────────────────────────────────────────────

/**
 * [FIX-2] Step data persists across Back navigation.
 * MultiStepFormPreset holds all step values in internal state and passes them
 * as `initialValues` to each step's DynamicFormPreset when navigating back.
 */
export interface MultiStepFormBlock {
  type: 'multi_step_form';
  id: string;
  title?: string;
  steps: Array<{
    id: string;
    title: string;
    subtitle?: string;
    icon?: string;
    layout?: { columns: ResponsiveColumns; gap?: string };
    fields: FormField[];
    validation?: ValidationConfig;       // per-step validation mode
    backLabel?: string;                   // default: 'Back'
    nextLabel?: string;                   // default: 'Next'
    canSkip?: boolean;
    skipLabel?: string;                   // default: 'Skip'
    canSaveAndExit?: boolean;
    saveAndExitAction?: string;           // emitted with partial state when user exits early
  }>;
  onCompleteAction: string;               // emitted with merged state from all steps on final submit
  showStepNumbers?: boolean;
  showProgressBar?: boolean;
}

// ── Data Table Block ──────────────────────────────────────────────────────────

export type TableColumnType =
  | 'text' | 'number' | 'currency' | 'date' | 'datetime'
  | 'badge'             // coloured status pill
  | 'avatar_text'       // avatar circle + label
  | 'boolean'           // checkmark or cross icon
  | 'actions_dropdown'; // row-level kebab action menu

import type { FormAction } from './formTypes';

export interface DataTableBlock {
  type: 'data_table';
  id: string;
  title?: string;

  // [FIX-1] Data source — use ONE:
  data?: Record<string, unknown>[];   // static / mock rows
  dataKey?: string;                   // key read from <DynamicScreen data={{ [key]: rows }} />

  columns: Array<{
    key: string;
    label: string;
    type?: TableColumnType;
    sortable?: boolean;
    width?: string;
    // badge: maps cell value to badge colour
    badgeMap?: Record<string, 'success' | 'warning' | 'danger' | 'neutral' | 'info'>;
    // actions_dropdown: row-level action items in DropdownMenu
    rowActions?: Array<{ label: string; action: string; variant?: 'default' | 'destructive' }>;
  }>;
  toolbar?: {
    showSearch?: boolean;
    searchPlaceholder?: string;
    filters?: Array<{
      key: string;
      label: string;
      type: 'select' | 'date_range';
      options?: string[];
    }>;
    actions?: FormAction[];          // top-right toolbar buttons e.g. '+ Create New'
  };
  pagination?: {
    enabled?: boolean;
    pageSizeOptions?: Array<number | 'all'>;      // e.g. [10, 25, 50, 100, 'all']
    defaultPageSize?: number | 'all';            // default: 25
  };
  emptyState?: { title: string; subtitle?: string; action?: FormAction };
}

// ── Status Board Block ────────────────────────────────────────────────────────

export interface StatusBoardBlock {
  type: 'status_board';
  id: string;
  title?: string;

  // [FIX-1] Either static columns or live via dataKey:
  dataKey?: string;
  columns?: Array<{
    id: string;
    title: string;
    accentColor?: string;            // CSS var e.g. 'var(--primary)'
    maxItems?: number;
    headerAction?: { label: string; action: string };
    items: Array<{
      id: string;
      title: string;
      subtitle?: string;
      amount?: string;
      badge?: { text: string; variant: 'success' | 'warning' | 'danger' | 'neutral' };
      avatarText?: string;
      cardActions?: Array<{ label: string; action: string; variant?: 'primary' | 'ghost' }>;
      meta?: Record<string, string>; // extra info shown on card
    }>;
  }>;

  onCardMoveAction?: string;         // emitted when card moves columns with { cardId, newColumnId }
  draggable?: boolean;
}

// ── Filter Bar Block ──────────────────────────────────────────────────────────

/**
 * [FIX-3] associatedTableId: when set, DynamicScreen engine automatically wires
 * filter state changes to re-filter the linked data_table — the portal does not
 * need to manage any state between them.
 */
export interface FilterBarBlock {
  type: 'filter_bar';
  id: string;

  // [FIX-3] Links this filter bar to a data_table on the same screen.
  associatedTableId?: string;

  filters: Array<
    | { type: 'date_range'; key: string; label: string; presets?: Array<'7d' | '30d' | '90d' | '1y' | 'custom'> }
    | { type: 'select'; key: string; label: string; options: string[]; multiple?: boolean }
    | { type: 'search'; key: string; placeholder?: string }
    | { type: 'toggle'; key: string; label: string }
  >;

  // Optional: also emit to portal's onAction for server-side filtering
  onFilterChange?: string;
}
