import React from 'react';
import { cn } from './utils';

export interface SwitchProps {
  id?: string;
  name?: string;
  label?: string;
  helpText?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  id,
  name,
  label,
  helpText,
  checked,
  defaultChecked,
  onChange,
  disabled = false,
  className,
}: SwitchProps): React.JSX.Element {
  const inputId = id ?? name ?? undefined;
  const isControlled = checked !== undefined;
  const [internalChecked, setInternalChecked] = React.useState(defaultChecked ?? false);
  const resolvedChecked = isControlled ? checked : internalChecked;

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isControlled) setInternalChecked(e.target.checked);
    onChange?.(e.target.checked);
  }

  return (
    <label
      htmlFor={inputId}
      className={cn("inline-flex items-start gap-3 select-none", disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer", className)}
      style={{
        display: 'inline-flex',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        userSelect: 'none',
      }}
    >
      {/* Hidden native checkbox for accessibility */}
      <input
        type="checkbox"
        role="switch"
        id={inputId}
        name={name}
        checked={resolvedChecked}
        disabled={disabled}
        onChange={handleChange}
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
        aria-checked={resolvedChecked}
      />
      {/* Visual track */}
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          flexShrink: 0,
          width: '2.25rem',
          height: '1.25rem',
          borderRadius: '9999px',
          background: resolvedChecked ? 'var(--primary)' : 'var(--input)',
          border: '1px solid var(--border)',
          transition: 'background var(--transition-fast), border-color var(--transition-fast)',
          padding: '2px',
          marginTop: label ? '2px' : 0,
        }}
      >
        {/* Thumb */}
        <span
          style={{
            display: 'block',
            width: '0.875rem',
            height: '0.875rem',
            borderRadius: '9999px',
            background: resolvedChecked ? 'var(--primary-foreground)' : 'var(--card-foreground)',
            boxShadow: 'var(--shadow-sm)',
            transform: resolvedChecked ? 'translateX(1rem)' : 'translateX(0)',
            transition: 'transform var(--transition-fast), background var(--transition-fast)',
          }}
        />
      </span>
      {(label || helpText) && (
        <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {label && (
            <span
              style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                color: 'var(--foreground)',
                lineHeight: 1.4,
              }}
            >
              {label}
            </span>
          )}
          {helpText && (
            <span
              style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--muted-foreground)',
                lineHeight: 1.4,
              }}
            >
              {helpText}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
