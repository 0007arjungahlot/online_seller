import React from 'react';

export interface SwitchProps {
  id?: string;
  name?: string;
  label?: string;
  helpText?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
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
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        userSelect: 'none',
      }}
    >
      {/* Hidden native checkbox for a11y */}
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
          width: '2.75rem',
          height: '1.5rem',
          borderRadius: '9999px',
          background: resolvedChecked ? 'var(--primary)' : 'var(--border)',
          transition: 'background var(--transition-fast)',
          padding: '2px',
          marginTop: label ? '1px' : 0,
        }}
      >
        {/* Thumb */}
        <span
          style={{
            display: 'block',
            width: '1.25rem',
            height: '1.25rem',
            borderRadius: '9999px',
            background: 'white',
            boxShadow: 'var(--shadow-sm)',
            transform: resolvedChecked ? 'translateX(1.25rem)' : 'translateX(0)',
            transition: 'transform var(--transition-fast)',
          }}
        />
      </span>
      {(label || helpText) && (
        <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {label && (
            <span
              style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--font-medium)',
                color: 'var(--foreground)',
                lineHeight: 1.4,
              }}
            >
              {label}
            </span>
          )}
          {helpText && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
              {helpText}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
