/**
 * @platform/theme — ValidationEngine
 * ─────────────────────────────────────────────────────────────────────────────
 * [FIX-2] Sync + async form validation runner.
 *
 * Responsibilities:
 * - Validates a set of FormField definitions against a values record
 * - Returns a flat map of { fieldName: errorMessage }
 * - Supports required, minLength, maxLength, pattern, custom validationMessage
 * - Async validation is driven by the portal via the onAction callback;
 *   this engine provides the trigger and result-application helpers
 */

import type { FormField, FieldCondition } from '../schema/formTypes';

// ── Types ─────────────────────────────────────────────────────────────────────

/** Flat map of field name → error message (empty string = no error) */
export type ValidationErrors = Record<string, string>;

/** Result from validateFields() */
export interface ValidationResult {
  errors: ValidationErrors;
  isValid: boolean;
}

// ── Sync Validation ───────────────────────────────────────────────────────────

/**
 * Validate a flat list of FormFields against a values record.
 * Returns an errors object and isValid flag.
 */
export function validateFields(
  fields: FormField[],
  values: Record<string, unknown>,
): ValidationResult {
  const errors: ValidationErrors = {};

  for (const field of fields) {
    // Skip non-input structural types
    if (field.type === 'divider' || field.type === 'heading') continue;

    // [Enhancement-2] Skip hidden fields — they never block submission
    if (field.showWhen !== undefined && !evaluateConditions(field.showWhen, values)) continue;

    const raw = values[field.name];
    const strVal = raw !== undefined && raw !== null ? String(raw) : '';
    const isEmpty =
      raw === undefined ||
      raw === null ||
      strVal.trim() === '' ||
      (Array.isArray(raw) && raw.length === 0);

    let error = '';

    // [Enhancement-2] Dynamic required — requiredWhen overrides static required
    const isRequired =
      field.requiredWhen !== undefined
        ? evaluateConditions(field.requiredWhen, values)
        : (field.required ?? false);

    // required
    if (isRequired && isEmpty) {
      error = field.validationMessage ?? `${field.label} is required.`;
    }


    // minLength (only if non-empty)
    if (!error && !isEmpty && field.minLength !== undefined && strVal.length < field.minLength) {
      error = field.validationMessage ?? `${field.label} must be at least ${field.minLength} characters.`;
    }

    // maxLength
    if (!error && !isEmpty && field.maxLength !== undefined && strVal.length > field.maxLength) {
      error = field.validationMessage ?? `${field.label} must be at most ${field.maxLength} characters.`;
    }

    // pattern
    if (!error && !isEmpty && field.pattern) {
      try {
        const regex = new RegExp(field.pattern);
        if (!regex.test(strVal)) {
          error = field.validationMessage ?? `${field.label} format is invalid.`;
        }
      } catch {
        // malformed pattern — skip silently
      }
    }

    // email type — basic format check
    if (!error && !isEmpty && field.type === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
        error = field.validationMessage ?? 'Please enter a valid email address.';
      }
    }

    // url type — basic format check
    if (!error && !isEmpty && field.type === 'url') {
      try {
        new URL(strVal);
      } catch {
        error = field.validationMessage ?? 'Please enter a valid URL.';
      }
    }

    // number — check it is actually numeric
    if (!error && !isEmpty && field.type === 'number') {
      if (isNaN(Number(raw))) {
        error = field.validationMessage ?? `${field.label} must be a number.`;
      } else {
        const num = Number(raw);
        if (field.min !== undefined && num < field.min) {
          error = field.validationMessage ?? `${field.label} must be at least ${field.min}.`;
        }
        if (!error && field.max !== undefined && num > field.max) {
          error = field.validationMessage ?? `${field.label} must be at most ${field.max}.`;
        }
      }
    }

    if (error) errors[field.name] = error;
  }

  return { errors, isValid: Object.keys(errors).length === 0 };
}

/**
 * Validate a single field against the current values.
 * Used for 'onBlur' and 'onChange' validation modes.
 */
export function validateField(
  field: FormField,
  values: Record<string, unknown>,
): string {
  const result = validateFields([field], values);
  return result.errors[field.name] ?? '';
}

// ── Async Validation Helper ───────────────────────────────────────────────────

/**
 * [FIX-2] Async validation state tracker.
 * When `asyncValidateAction` is configured on a form, the engine:
 * 1. Emits the action via onAction(actionName, { field, value })
 * 2. Awaits a resolution (portal calls resolveAsyncValidation)
 *
 * Portals use this to perform server-side checks (e.g. slug uniqueness).
 */
export type AsyncValidationResolver = (fieldName: string, error: string) => void;

/** Merge async validation result into an existing errors map */
export function applyAsyncError(
  errors: ValidationErrors,
  fieldName: string,
  errorMessage: string,
): ValidationErrors {
  if (!errorMessage) {
    const next = { ...errors };
    delete next[fieldName];
    return next;
  }
  return { ...errors, [fieldName]: errorMessage };
}

// ── Helpers ─────────────────────────────────────────────────────────────

/** Collect all fields from both fieldsets and top-level fields */
export function collectFields(block: {
  fieldsets?: Array<{ fields: FormField[] }>;
  fields?: FormField[];
}): FormField[] {
  const fromFieldsets = (block.fieldsets ?? []).flatMap((fs) => fs.fields);
  const fromFields = block.fields ?? [];
  return [...fromFieldsets, ...fromFields];
}

// ── Cross-Field Condition Evaluator ─────────────────────────────────────────────

/**
 * Evaluate a single FieldCondition against the current form values.
 * Returns true if the condition is satisfied.
 *
 * @example
 * evaluateCondition({ field: 'plan', operator: 'equals', value: 'pro' }, { plan: 'pro' })
 * // => true
 */
export function evaluateCondition(
  condition: FieldCondition,
  values: Record<string, unknown>,
): boolean {
  const val = values[condition.field];
  switch (condition.operator) {
    case 'equals':       return val === condition.value;
    case 'not_equals':   return val !== condition.value;
    case 'in':           return Array.isArray(condition.value) && condition.value.includes(val);
    case 'not_in':       return Array.isArray(condition.value) && !condition.value.includes(val);
    case 'greater_than': return Number(val) > Number(condition.value);
    case 'less_than':    return Number(val) < Number(condition.value);
    case 'is_truthy':    return Boolean(val);
    case 'is_falsy':     return !Boolean(val);
    default:             return true;
  }
}

/**
 * Evaluate a FieldCondition or array of FieldConditions (AND logic).
 * Returns true only if ALL conditions are satisfied.
 * Returns true if conditions is undefined (no condition = always visible/active).
 */
export function evaluateConditions(
  conditions: FieldCondition | FieldCondition[] | undefined,
  values: Record<string, unknown>,
): boolean {
  if (!conditions) return true;
  const arr = Array.isArray(conditions) ? conditions : [conditions];
  return arr.every((c) => evaluateCondition(c, values));
}
