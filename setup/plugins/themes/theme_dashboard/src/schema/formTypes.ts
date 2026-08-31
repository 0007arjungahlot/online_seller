/**
 * @platform/theme — Form Types
 * ─────────────────────────────────────────────────────────────────────────────
 * All primitive type definitions for the composable form system:
 *   ColSpan, ResponsiveColumns, FormFieldType, FormField, FormAction, FormActionsConfig
 */

// ── Responsive Layout Types ──────────────────────────────────────────────────

/** Column counts per breakpoint for CSS Grid layout */
export type ResponsiveColumns = {
  desktop?: number;    // >= 1024px
  tablet?: number;     // >= 640px, < 1024px
  smartphone?: number; // < 640px
};

/**
 * [FIX-4] Unified column-span system — replaces the removed ResponsiveWidth percentage array.
 * Specifies how many grid columns a block spans inside its parent GridBlock.
 */
export type ColSpan = ResponsiveColumns;

// ── Form Field Types ─────────────────────────────────────────────────────────

export type FormFieldType =
  | 'text' | 'number' | 'email' | 'password' | 'tel' | 'url'
  | 'textarea'
  | 'select'       // single or multi-select, optionally searchable
  | 'switch'       // toggle on/off
  | 'checkbox'     // true/false tick
  | 'radio_group'  // pick one — horizontal or vertical card buttons
  | 'date_picker'
  | 'time_picker'
  | 'file_upload' | 'image_upload'
  | 'slider' | 'range'
  | 'divider'      // visual horizontal rule with optional label
  | 'heading';     // non-input section heading inside form

// ── Cross-Field Conditional Logic ────────────────────────────────────────────

/**
 * Logical operator for evaluating a FieldCondition.
 * Supports equality, set membership, comparison, and truthiness checks.
 */
export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'in'
  | 'not_in'
  | 'greater_than'
  | 'less_than'
  | 'is_truthy'
  | 'is_falsy';

/**
 * A single cross-field condition.
 * Watch `field` in the current form values and evaluate against `value`.
 *
 * @example
 * // Show credit card fields only when payment_method is 'credit_card'
 * showWhen: { field: 'payment_method', operator: 'equals', value: 'credit_card' }
 *
 * // Require business name only when account_type is 'company' or 'enterprise'
 * requiredWhen: { field: 'account_type', operator: 'in', value: ['company', 'enterprise'] }
 */
export interface FieldCondition {
  /** The name of the other field to watch */
  field: string;
  operator: ConditionOperator;
  /** Expected comparison value. Not required for 'is_truthy' / 'is_falsy'. */
  value?: unknown;
}

export interface FormField {
  name: string;               // unique field key (also key in submitted payload)
  label: string;
  type: FormFieldType;
  required?: boolean;
  placeholder?: string;
  helpText?: string;          // hint text shown below the field
  colSpan?: number;           // columns spanned inside form grid (e.g. 2 spans full row in a 2-col form)

  // type: 'select' | 'radio_group'
  options?: string[] | Array<{ label: string; value: string }>;
  multiple?: boolean;         // multi-select
  searchable?: boolean;       // searchable dropdown

  // type: 'textarea'
  rows?: number;
  autoExpand?: boolean;

  // type: 'file_upload' | 'image_upload'
  accept?: string;            // e.g. 'image/*', '.pdf,.doc'
  maxSizeMB?: number;

  // type: 'slider' | 'range'
  min?: number;
  max?: number;
  step?: number;

  // Validation rules
  minLength?: number;
  maxLength?: number;
  pattern?: string;           // regex string e.g. '^[a-z0-9-]+$'
  validationMessage?: string; // custom error message when any rule fails

  /**
   * Cross-field conditional visibility.
   * Field is rendered only when the condition(s) evaluate to true.
   * Hidden fields are automatically excluded from validation.
   * Pass an array for AND logic (all must be true).
   */
  showWhen?: FieldCondition | FieldCondition[];

  /**
   * Dynamic required flag — marks field required only when condition(s) are true.
   * Overrides the static `required` prop when the condition is active.
   */
  requiredWhen?: FieldCondition | FieldCondition[];

  /**
   * Dynamic disabled flag — disables the field when condition(s) are true.
   */
  disabledWhen?: FieldCondition | FieldCondition[];
}

// ── Form Actions ─────────────────────────────────────────────────────────────

export interface FormAction {
  label: string;
  action: string;             // string emitted to onAction callback
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'destructive';
  isSubmit?: boolean;         // triggers validation before emitting action
  icon?: string;
}

export interface FormActionsConfig {
  buttons: FormAction[];
  alignment?: 'left' | 'right' | 'space-between' | 'center' | 'full-width';
}
