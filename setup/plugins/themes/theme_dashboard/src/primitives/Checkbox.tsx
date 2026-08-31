import React from 'react';

export interface CheckboxProps {
  id?: string;
  name?: string;
  label?: string;
  helpText?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  error?: string;
  className?: string;
}

export function Checkbox({
  id,
  name,
  label,
  helpText,
  checked,
  defaultChecked,
  onChange,
  disabled = false,
  error,
  className,
}: CheckboxProps): React.JSX.Element {
  const inputId = id ?? name ?? undefined;
  const isControlled = checked !== undefined;
  const [internalChecked, setInternalChecked] = React.useState(defaultChecked ?? false);
  const resolvedChecked = isControlled ? checked : internalChecked;

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!isControlled) setInternalChecked(e.target.checked);
    onChange?.(e.target.checked);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }} className={className}>
      <label
        htmlFor={inputId}
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 'var(--space-2)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          userSelect: 'none',
        }}
      >
        <span style={{ position: 'relative', display: 'flex', alignItems: 'center', flexShrink: 0, marginTop: '2px' }}>
          <input
            type="checkbox"
            id={inputId}
            name={name}
            checked={resolvedChecked}
            disabled={disabled}
            onChange={handleChange}
            style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
          />
          {/* Custom Shadcn Checkbox */}
          <span
            style={{
              width: '1rem',
              height: '1rem',
              borderRadius: 'calc(var(--radius) - 4px)',
              border: `1px solid ${error ? 'var(--destructive)' : resolvedChecked ? 'var(--primary)' : 'var(--border)'}`,
              background: resolvedChecked ? 'var(--primary)' : 'transparent',
              color: 'var(--primary-foreground)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-xs)',
              transition: 'background var(--transition-fast), border-color var(--transition-fast)',
            }}
          >
            {resolvedChecked && (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </span>
        </span>
        {(label || helpText) && (
          <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {label && (
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--foreground)', lineHeight: 1.4 }}>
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
      {error && (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0, fontWeight: 500 }}>
          {error}
        </p>
      )}
    </div>
  );
}
