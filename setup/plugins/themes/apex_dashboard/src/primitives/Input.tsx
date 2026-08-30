import React from 'react';

// ── Shared input base styles ──────────────────────────────────────────────────
const inputBase: React.CSSProperties = {
  width: '100%',
  height: '2.25rem',
  padding: '0 var(--space-3)',
  fontSize: 'var(--text-sm)',
  fontFamily: 'var(--font-sans)',
  color: 'var(--foreground)',
  background: 'var(--input)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius)',
  outline: 'none',
  transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
  boxSizing: 'border-box',
};

// ── Types ─────────────────────────────────────────────────────────────────────

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  helpText?: string;
  error?: string;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  /** Controlled by parent — 'sm' | 'md' | 'lg' */
  inputSize?: 'sm' | 'md' | 'lg';
}

// ── Component ─────────────────────────────────────────────────────────────────

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    { label, helpText, error, leadingIcon, trailingIcon, inputSize = 'md', style, disabled, id, ...rest },
    ref,
  ) => {
    const inputId = id ?? rest.name ?? undefined;

    const sizeMap: Record<string, React.CSSProperties> = {
      sm: { height: '1.875rem', fontSize: 'var(--text-xs)', padding: '0 var(--space-2)' },
      md: { height: '2.25rem', fontSize: 'var(--text-sm)', padding: '0 var(--space-3)' },
      lg: { height: '2.75rem', fontSize: 'var(--text-base)', padding: '0 var(--space-4)' },
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', width: '100%' }}>
        {label && (
          <label
            htmlFor={inputId}
            style={{
              fontSize: 'var(--text-sm)',
              fontWeight: 'var(--font-medium)',
              color: 'var(--foreground)',
              cursor: 'pointer',
            }}
          >
            {label}
          </label>
        )}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          {leadingIcon && (
            <span
              style={{
                position: 'absolute',
                left: 'var(--space-3)',
                color: 'var(--muted-foreground)',
                display: 'flex',
                alignItems: 'center',
                pointerEvents: 'none',
              }}
            >
              {leadingIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            style={{
              ...inputBase,
              ...sizeMap[inputSize],
              paddingLeft: leadingIcon ? 'calc(var(--space-3) * 2.5)' : undefined,
              paddingRight: trailingIcon ? 'calc(var(--space-3) * 2.5)' : undefined,
              borderColor: error ? 'var(--destructive)' : undefined,
              opacity: disabled ? 0.55 : 1,
              cursor: disabled ? 'not-allowed' : 'text',
              ...style,
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = error ? 'var(--destructive)' : 'var(--ring)';
              e.currentTarget.style.boxShadow = `0 0 0 2px color-mix(in oklab, var(--ring) 20%, transparent)`;
              rest.onFocus?.(e);
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = error ? 'var(--destructive)' : 'var(--border)';
              e.currentTarget.style.boxShadow = 'none';
              rest.onBlur?.(e);
            }}
            {...rest}
          />
          {trailingIcon && (
            <span
              style={{
                position: 'absolute',
                right: 'var(--space-3)',
                color: 'var(--muted-foreground)',
                display: 'flex',
                alignItems: 'center',
                pointerEvents: 'none',
              }}
            >
              {trailingIcon}
            </span>
          )}
        </div>
        {error && (
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0 }}>{error}</p>
        )}
        {!error && helpText && (
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0 }}>{helpText}</p>
        )}
      </div>
    );
  },
);
Input.displayName = 'Input';
