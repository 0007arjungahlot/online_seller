import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { DynamicFormBlock } from '../../schema/presets';
import type { FormField } from '../../schema/formTypes';
import { Button } from '../../primitives/Button';
import { Card } from '../../primitives/Card';
import { FieldRenderer } from './FieldRenderer';
import { useBreakpoint, resolveForBreakpoint } from '../../engine/useBreakpoint';
import {
  validateFields,
  validateField,
  applyAsyncError,
  collectFields,
  evaluateConditions,
  type ValidationErrors,
} from '../../engine/ValidationEngine';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DynamicFormPresetProps {
  block: DynamicFormBlock;
  onAction: (action: string, payload: unknown) => void;
  /** Override initialValues externally (used by MultiStepFormPreset for step-back) */
  overrideInitialValues?: Record<string, unknown>;
  /** Called after action emit with the current form values (for multi-step to capture state) */
  onValuesSnapshot?: (values: Record<string, unknown>) => void;
}

// ── DynamicFormPreset ─────────────────────────────────────────────────────────

/**
 * [FIX-2] Full form engine:
 * - Supports validation.mode: 'onSubmit' | 'onBlur' | 'onChange'
 * - Async validation via asyncValidateAction
 * - Step-back state is pre-filled via overrideInitialValues (used by MultiStepFormPreset)
 */
export function DynamicFormPreset({
  block,
  onAction,
  overrideInitialValues,
  onValuesSnapshot,
}: DynamicFormPresetProps): React.JSX.Element {
  const allFields = collectFields(block);
  const initial = overrideInitialValues ?? block.initialValues ?? {};

  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [asyncPending, setAsyncPending] = useState<Record<string, boolean>>({});
  const validationMode = block.validation?.mode ?? 'onSubmit';
  const asyncValidateAction = block.validation?.asyncValidateAction;

  // Expose snapshot to parent on every values change
  const onValuesSnapshotRef = useRef(onValuesSnapshot);
  useEffect(() => { onValuesSnapshotRef.current = onValuesSnapshot; }, [onValuesSnapshot]);
  useEffect(() => { onValuesSnapshotRef.current?.(values); }, [values]);

  // Re-sync when overrideInitialValues changes (back navigation)
  useEffect(() => {
    if (overrideInitialValues) setValues(overrideInitialValues);
  }, [overrideInitialValues]);

  // ── Field change ────────────────────────────────────────────────────────────

  const handleChange = useCallback((name: string, value: unknown) => {
    setValues((prev) => {
      const next = { ...prev, [name]: value };

      if (validationMode === 'onChange') {
        const field = allFields.find((f) => f.name === name);
        if (field) {
          const err = validateField(field, next);
          setErrors((e) => {
            if (!err) { const n = { ...e }; delete n[name]; return n; }
            return { ...e, [name]: err };
          });
        }
      }

      return next;
    });
  }, [allFields, validationMode]);

  // ── Field blur ──────────────────────────────────────────────────────────────

  const handleBlur = useCallback((name: string) => {
    if (validationMode !== 'onBlur') return;
    const field = allFields.find((f) => f.name === name);
    if (!field) return;
    const err = validateField(field, values);
    setErrors((prev) => {
      if (!err) { const n = { ...prev }; delete n[name]; return n; }
      return { ...prev, [name]: err };
    });

    // Async validation on blur
    if (asyncValidateAction && !err) {
      triggerAsyncValidation(field, values[name]);
    }
  }, [values, allFields, validationMode, asyncValidateAction]);

  // ── Async validation ────────────────────────────────────────────────────────

  function triggerAsyncValidation(field: FormField, value: unknown) {
    if (!asyncValidateAction) return;
    setAsyncPending((prev) => ({ ...prev, [field.name]: true }));
    // Emit action to portal — portal resolves by calling the returned resolver
    onAction(asyncValidateAction, {
      field: field.name,
      value,
      resolve: (errorMessage: string) => {
        setErrors((prev) => applyAsyncError(prev, field.name, errorMessage));
        setAsyncPending((prev) => { const n = { ...prev }; delete n[field.name]; return n; });
      },
    });
  }

  // ── Submit ──────────────────────────────────────────────────────────────────

  function handleSubmit(action: string) {
    // Run sync validation
    const { errors: syncErrors, isValid } = validateFields(allFields, values);
    setErrors(syncErrors);
    if (!isValid) return;

    // Trigger async validation for each field that needs it, then submit
    if (asyncValidateAction) {
      const fieldsNeedingAsync = allFields.filter(
        (f) => f.type !== 'divider' && f.type !== 'heading' && values[f.name] !== undefined,
      );
      let pendingCount = fieldsNeedingAsync.length;
      if (pendingCount === 0) {
        onAction(action, values);
        return;
      }
      const asyncErrors: ValidationErrors = {};
      let resolved = 0;
      for (const field of fieldsNeedingAsync) {
        setAsyncPending((prev) => ({ ...prev, [field.name]: true }));
        onAction(asyncValidateAction, {
          field: field.name,
          value: values[field.name],
          resolve: (errorMessage: string) => {
            if (errorMessage) asyncErrors[field.name] = errorMessage;
            resolved++;
            setAsyncPending((prev) => { const n = { ...prev }; delete n[field.name]; return n; });
            if (resolved === pendingCount) {
              setErrors(asyncErrors);
              if (Object.keys(asyncErrors).length === 0) {
                onAction(action, values);
              }
            }
          },
        });
      }
    } else {
      onAction(action, values);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  // [FIX-1] Reactive grid columns — updates on window resize via ResizeObserver.
  // Previously this read window.innerWidth inline (stale after resize).
  const bp = useBreakpoint();
  const gridCols = block.layout?.columns
    ? resolveForBreakpoint(block.layout.columns, bp, 1)
    : 1;

  const gridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
    gap: block.layout?.gap ?? 'var(--space-4)',
    alignItems: 'start',
  };

  const actionsAlignment = block.actions.alignment ?? 'right';
  const actionsJustify: Record<string, React.CSSProperties['justifyContent']> = {
    left: 'flex-start',
    right: 'flex-end',
    center: 'center',
    'space-between': 'space-between',
    'full-width': 'stretch',
  };

  return (
    <Card>
      <div style={{ padding: 'var(--space-5)' }}>
        {(block.title || block.subtitle) && (
          <div style={{ marginBottom: 'var(--space-5)' }}>
            {block.title && (
              <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--font-semibold)', color: 'var(--foreground)', margin: 0 }}>
                {block.title}
              </h2>
            )}
            {block.subtitle && (
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', marginTop: 4 }}>
                {block.subtitle}
              </p>
            )}
          </div>
        )}

        {/* Fieldsets or flat fields */}
        {block.fieldsets ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            {block.fieldsets.map((fs, fsIdx) => (
              <div key={fsIdx}>
                {(fs.title || fs.description) && (
                  <div style={{ marginBottom: 'var(--space-3)' }}>
                    {fs.title && (
                      <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--foreground)', margin: 0 }}>
                        {fs.title}
                      </h3>
                    )}
                    {fs.description && (
                      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', margin: '4px 0 0' }}>
                        {fs.description}
                      </p>
                    )}
                  </div>
                )}
                <div style={gridStyle}>
                  {fs.fields.map((field) => {
                    // [Enhancement-2] Conditional rendering
                    if (field.showWhen !== undefined && !evaluateConditions(field.showWhen, values)) return null;
                    const isDisabled = field.disabledWhen !== undefined && evaluateConditions(field.disabledWhen, values);
                    return (
                      <div
                        key={field.name}
                        style={{
                          gridColumn: field.colSpan && field.colSpan > 1 ? `span ${Math.min(field.colSpan, gridCols)}` : undefined,
                        }}
                      >
                        <FieldRenderer
                          field={field}
                          value={values[field.name]}
                          error={errors[field.name]}
                          onChange={handleChange}
                          onBlur={validationMode === 'onBlur' ? handleBlur : undefined}
                          disabled={isDisabled}
                        />
                        {asyncPending[field.name] && (
                          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: '4px 0 0' }}>
                            Validating…
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
                {fs.showDivider && <div style={{ borderTop: '1px solid var(--border)', marginTop: 'var(--space-6)' }} />}
              </div>
            ))}
          </div>
        ) : (
          <div style={gridStyle}>
            {(block.fields ?? []).map((field) => {
              // [Enhancement-2] Conditional rendering
              if (field.showWhen !== undefined && !evaluateConditions(field.showWhen, values)) return null;
              const isDisabled = field.disabledWhen !== undefined && evaluateConditions(field.disabledWhen, values);
              return (
                <div
                  key={field.name}
                  style={{
                    gridColumn: field.colSpan && field.colSpan > 1 ? `span ${Math.min(field.colSpan, gridCols)}` : undefined,
                  }}
                >
                  <FieldRenderer
                    field={field}
                    value={values[field.name]}
                    error={errors[field.name]}
                    onChange={handleChange}
                    onBlur={validationMode === 'onBlur' ? handleBlur : undefined}
                    disabled={isDisabled}
                  />
                  {asyncPending[field.name] && (
                    <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: '4px 0 0' }}>
                      Validating…
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}


        {/* Action buttons */}
        <div
          style={{
            marginTop: 'var(--space-6)',
            display: 'flex',
            gap: 'var(--space-2)',
            justifyContent: actionsJustify[actionsAlignment] ?? 'flex-end',
            flexWrap: 'wrap',
          }}
        >
          {block.actions.buttons.map((btn, i) => (
            <Button
              key={i}
              variant={
                btn.variant === 'primary' ? 'default' :
                btn.variant === 'destructive' ? 'destructive' :
                (btn.variant as 'secondary' | 'ghost' | 'outline' | undefined) ?? 'default'
              }
              style={actionsAlignment === 'full-width' ? { flex: 1 } : undefined}
              onClick={() => {
                if (btn.isSubmit) {
                  handleSubmit(btn.action);
                } else {
                  onAction(btn.action, values);
                }
              }}
            >
              {btn.label}
            </Button>
          ))}
        </div>
      </div>
    </Card>
  );
}
