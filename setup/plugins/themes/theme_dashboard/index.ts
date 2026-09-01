/**
 * @platform/theme — Apex Dashboard
 * ════════════════════════════════════════
 * PUBLIC RE-EXPORT INDEX
 *
 * Everything a plugin ever needs from the theme is exported here.
 * Import from '@platform/theme' — never from deep sub-paths.
 *
 * Folder layout:
 *   schema/      TypeScript type definitions (ScreenSchema, FormField, presets…)
 *   engine/      DynamicScreen, BlockRenderer, GridRenderer, ValidationEngine
 *   presets/     Self-contained interactive preset components
 *   context/     ThemeProvider, useTheme
 *   styles/      CSS token system (import '@platform/theme/styles')
 *   charts/      Pure data-driven chart components
 *   metrics/     KPI / stat cards
 *   containers/  Layout building blocks (Section, Grid, Stack)
 *   primitives/  Button, Badge, Card, LoadingSkeleton + Input, Select, …
 *   layouts/     AppShell, AppSidebar, AppHeader
 */

// ── Context ──────────────────────────────────────────────────────────────────
export { ThemeProvider, useTheme } from './src/context/ThemeProvider';
export type { ThemeTemplate, ColorScheme, ThemeContextValue } from './src/context/ThemeProvider';

// ── Charts (all data-driven, zero hardcoded data) ────────────────────────────
export { AreaChart } from './src/charts/AreaChart';
export { BarChart } from './src/charts/BarChart';
export { LineChart } from './src/charts/LineChart';
export { DonutChart } from './src/charts/DonutChart';
export { PieChart } from './src/charts/PieChart';
export { RadialBarChart } from './src/charts/RadialBarChart';
export { SparkLine } from './src/charts/SparkLine';

// ── Metrics ───────────────────────────────────────────────────────────────────
export { MetricCard } from './src/metrics/MetricCard';
export { StatCard } from './src/metrics/StatCard';
export { ProgressCard } from './src/metrics/ProgressCard';

// ── Containers ────────────────────────────────────────────────────────────────
export { Section } from './src/containers/Section';
export { Grid } from './src/containers/Grid';
export { Stack } from './src/containers/Stack';
export { PageHeader } from './src/containers/PageHeader';

// ── Primitives (existing) ─────────────────────────────────────────────────────
export { Button } from './src/primitives/Button';
export { Badge } from './src/primitives/Badge';
export { Card, CardHeader, CardBody, CardFooter, CardTitle, CardDescription, CardContent } from './src/primitives/Card';
export { LoadingSkeleton } from './src/primitives/LoadingSkeleton';

// ── Primitives (new) ──────────────────────────────────────────────────────────
export { Input } from './src/primitives/Input';
export { Select } from './src/primitives/Select';
export { Textarea } from './src/primitives/Textarea';
export { Switch } from './src/primitives/Switch';
export { Checkbox } from './src/primitives/Checkbox';
export { RadioGroup } from './src/primitives/RadioGroup';
export { Slider } from './src/primitives/Slider';
export { DatePicker } from './src/primitives/DatePicker';       // [FIX-5]
export { TimePicker } from './src/primitives/TimePicker';       // [FIX-5]
export { Tooltip } from './src/primitives/Tooltip';             // [FIX-5]
export { Modal } from './src/primitives/Modal';                 // [FIX-5]
export { DropdownMenu } from './src/primitives/DropdownMenu';   // [FIX-5]

// ── Layouts ─────────────────────────────────────────────────────────────────────
// AppShellLayout is the main portal shell — collapsible sidebar, dark/light toggle, 6 shell layout presets
export { AppShellLayout, LAYOUT_OPTIONS } from './src/layouts/AppShellLayout';
export type { AppShellLayoutProps, NavSection, NavItem, LinkComponent as ThemeLinkComponent, ShellLayout, ShellLayoutOption } from './src/layouts/AppShellLayout';
export { AppSidebar } from './src/layouts/AppSidebar';
export { AppHeader } from './src/layouts/AppHeader';

// ── Schema types ─────────────────────────────────────────────────────────────
// Portals import these to declare ScreenSchema objects.
// Import from '@platform/theme' — never from deep schema sub-paths.
export type {
  // Shared layout
  ResponsiveColumns,
  ColSpan,                    // [FIX-4] replaces old ResponsiveWidth
  // Conditional logic
  ConditionOperator,          // [Enhancement-2]
  FieldCondition,             // [Enhancement-2]
  // Form field types
  FormFieldType,
  FormField,
  FormAction,
  FormActionsConfig,
  // Preset validation
  ValidationConfig,           // [FIX-2]
  // Preset block types
  DynamicFormBlock,
  MultiStepFormBlock,
  TableColumnType,
  DataTableBlock,             // [FIX-1] dataKey
  StatusBoardBlock,           // [FIX-1] dataKey
  FilterBarBlock,             // [FIX-3] associatedTableId
  // Core screen types
  TitleSection,
  SectionHeaderBlock,
  MetricBlock,
  ChartDataPoint,             // [FIX-6] { x, y } pairs
  ChartBlock,
  GridBlock,
  CustomSlotBlock,            // [Enhancement-1]
  ScreenSchema,
} from './src/schema/index';

// ── SDUI Engine ───────────────────────────────────────────────────────────────
// DynamicScreen is the primary render entry point for portals.
export { DynamicScreen } from './src/engine/DynamicScreen';
export type { DynamicScreenProps } from './src/engine/DynamicScreen';
export { BlockRenderer } from './src/engine/BlockRenderer';
export { GridRenderer } from './src/engine/GridRenderer';

// ── Presets ───────────────────────────────────────────────────────────────────
// Presets are self-contained interactive preset components.
// Portals do not import presets directly — they are rendered by DynamicScreen/BlockRenderer.
// They are exported here for advanced use cases (e.g. embedding a single preset).
export { DynamicFormPreset } from './src/presets/dynamic_form/DynamicFormPreset';
export { MultiStepFormPreset } from './src/presets/multi_step_form/MultiStepFormPreset';
export { DataTablePreset } from './src/presets/data_table/DataTablePreset';
export { StatusBoardPreset } from './src/presets/status_board/StatusBoardPreset';
export { FilterBarPreset } from './src/presets/filter_bar/FilterBarPreset';

// ── Validation Engine (advanced use) ─────────────────────────────────────────
export { validateFields, validateField, collectFields, evaluateCondition, evaluateConditions } from './src/engine/ValidationEngine';
export type { ValidationErrors, ValidationResult } from './src/engine/ValidationEngine';

// ── Types (re-exported for plugin authors) ────────────────────────────────────
export type { AreaChartProps, LineConfig } from './src/charts/AreaChart';
export type { BarChartProps, BarConfig } from './src/charts/BarChart';
export type { LineChartProps } from './src/charts/LineChart';
export type { DonutChartProps, DonutSlice } from './src/charts/DonutChart';
export type { PieChartProps, PieSlice } from './src/charts/PieChart';
export type { RadialBarChartProps } from './src/charts/RadialBarChart';
export type { SparkLineProps } from './src/charts/SparkLine';
export type { MetricCardProps } from './src/metrics/MetricCard';
export type { StatCardProps } from './src/metrics/StatCard';
export type { ProgressCardProps } from './src/metrics/ProgressCard';
export type { SectionProps } from './src/containers/Section';
export type { GridProps } from './src/containers/Grid';
export type { StackProps } from './src/containers/Stack';
export type { PageHeaderProps } from './src/containers/PageHeader';
export type { InputProps } from './src/primitives/Input';
export type { SelectProps, SelectOption } from './src/primitives/Select';
export type { TextareaProps } from './src/primitives/Textarea';
export type { SwitchProps } from './src/primitives/Switch';
export type { CheckboxProps } from './src/primitives/Checkbox';
export type { RadioGroupProps, RadioOption } from './src/primitives/RadioGroup';
export type { SliderProps } from './src/primitives/Slider';
export type { DatePickerProps } from './src/primitives/DatePicker';
export type { TimePickerProps } from './src/primitives/TimePicker';
export type { TooltipProps } from './src/primitives/Tooltip';
export type { ModalProps } from './src/primitives/Modal';
export type { DropdownMenuProps, DropdownMenuItem } from './src/primitives/DropdownMenu';
