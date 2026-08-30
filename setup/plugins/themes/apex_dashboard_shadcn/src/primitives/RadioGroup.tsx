import React from 'react';

export interface RadioOption {
  label: string;
  value: string;
  description?: string;
}

export interface RadioGroupProps {
  name: string;
  label?: string;
  helpText?: string;
  error?: string;
  options: Array<string | RadioOption>;
  value?: string;
  onChange?: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
  disabled?: boolean;
  className?: string;
}

function normalizeOptions(options: Array<string | RadioOption>): RadioOption[] {
  return options.map((o) => (typeof o === 'string' ? { label: o, value: o } : o));
}

export function RadioGroup({
  name,
  label,
  helpText,
  error,
  options,
  value,
  onChange,
  orientation = 'vertical',
  disabled = false,
  className,
}: RadioGroupProps): React.JSX.Element {
  const normalized = normalizeOptions(options);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }} className={className}>
      {label && (
        <span
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 500,
            color: 'var(--foreground)',
          }}
        >
          {label}
        </span>
      )}
      <div
        role="radiogroup"
        style={{
          display: 'flex',
          flexDirection: orientation === 'horizontal' ? 'row' : 'column',
          flexWrap: 'wrap',
          gap: orientation === 'horizontal' ? 'var(--space-4)' : 'var(--space-2)',
        }}
      >
        {normalized.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <label
              key={opt.value}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-2)',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
                userSelect: 'none',
              }}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={isSelected}
                disabled={disabled}
                onChange={() => !disabled && onChange?.(opt.value)}
                style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
              />
              {/* Custom Shadcn Radio Circle */}
              <span
                style={{
                  marginTop: '2px',
                  width: '1rem',
                  height: '1rem',
                  borderRadius: '9999px',
                  border: `1px solid ${error ? 'var(--destructive)' : isSelected ? 'var(--primary)' : 'var(--border)'}`,
                  background: 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: 'var(--shadow-xs)',
                  transition: 'border-color var(--transition-fast)',
                }}
              >
                {isSelected && (
                  <span
                    style={{
                      width: '0.5rem',
                      height: '0.5rem',
                      borderRadius: '9999px',
                      background: 'var(--primary)',
                    }}
                  />
                )}
              </span>
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 'var(--text-sm)', color: 'var(--foreground)', lineHeight: 1.4 }}>
                  {opt.label}
                </span>
                {opt.description && (
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
                    {opt.description}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0, fontWeight: 500 }}>
          {error}
        </p>
      )}
      {!error && helpText && (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0 }}>
          {helpText}
        </p>
      )}
    </div>
  );
}
