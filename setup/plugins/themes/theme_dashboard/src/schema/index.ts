/**
 * @platform/theme — Schema Barrel Export
 * ─────────────────────────────────────────────────────────────────────────────
 * Re-exports all schema types from a single import path:
 *   import type { ScreenSchema, FormField, DataTableBlock, ... } from '@platform/theme/schema'
 *   or via the main index:
 *   import type { ScreenSchema, FormField, ... } from '@platform/theme'
 */

// ── Shared layout types ───────────────────────────────────────────────────────
export type { ResponsiveColumns, ColSpan, FormFieldType, FormField, FormAction, FormActionsConfig, ConditionOperator, FieldCondition } from './formTypes';

// ── Preset block types ────────────────────────────────────────────────────────
export type {
  ValidationConfig,
  DynamicFormBlock,
  MultiStepFormBlock,
  TableColumnType,
  DataTableBlock,
  StatusBoardBlock,
  FilterBarBlock,
} from './presets';

// ── Core screen types ─────────────────────────────────────────────────────────
export type {
  TitleSection,
  SectionHeaderBlock,
  MetricBlock,
  ChartDataPoint,
  ChartBlock,
  GridBlock,
  CustomSlotBlock,
  ScreenSchema,
} from './schema';
