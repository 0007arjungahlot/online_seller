import React from 'react';

export interface SliderProps {
  id?: string;
  name?: string;
  label?: string;
  helpText?: string;
  error?: string;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
  showValue?: boolean;
}

export function Slider({
  id,
  name,
  label,
  helpText,
  error,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue = 0,
  onChange,
  disabled = false,
  showValue = true,
}: SliderProps): React.JSX.Element {
  const inputId = id ?? name ?? undefined;
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const resolvedValue = isControlled ? value : internalValue;

  const pct = ((resolvedValue - min) / (max - min)) * 100;

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = Number(e.target.value);
    if (!isControlled) setInternalValue(next);
    onChange?.(next);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', width: '100%' }}>
      {(label || showValue) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {label && (
            <label
              htmlFor={inputId}
              style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--font-medium)',
                color: 'var(--foreground)',
              }}
            >
              {label}
            </label>
          )}
          {showValue && (
            <span
              style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--font-semibold)',
                color: 'var(--primary)',
                minWidth: '2.5rem',
                textAlign: 'right',
              }}
            >
              {resolvedValue}
            </span>
          )}
        </div>
      )}
      <div style={{ position: 'relative', height: '1.5rem', display: 'flex', alignItems: 'center' }}>
        {/* Track background */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: '4px',
            borderRadius: '9999px',
            background: 'var(--border)',
            overflow: 'hidden',
          }}
        >
          {/* Filled portion */}
          <div
            style={{
              height: '100%',
              width: `${pct}%`,
              background: 'var(--primary)',
              borderRadius: '9999px',
              transition: 'width var(--transition-fast)',
            }}
          />
        </div>
        <input
          type="range"
          id={inputId}
          name={name}
          min={min}
          max={max}
          step={step}
          value={resolvedValue}
          disabled={disabled}
          onChange={handleChange}
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            height: '1.5rem',
            appearance: 'none',
            WebkitAppearance: 'none',
            background: 'transparent',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.55 : 1,
            // thumb styles via CSS injection — handled by index.css additions
          }}
        />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 'var(--text-xs)',
          color: 'var(--muted-foreground)',
        }}
      >
        <span>{min}</span>
        <span>{max}</span>
      </div>
      {error && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0 }}>{error}</p>}
      {!error && helpText && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0 }}>{helpText}</p>}
    </div>
  );
}
