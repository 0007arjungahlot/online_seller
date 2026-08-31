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
  className?: string;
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
  className,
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', width: '100%' }} className={className}>
      {(label || showValue) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {label && (
            <label
              htmlFor={inputId}
              style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                color: 'var(--foreground)',
              }}
            >
              {label}
            </label>
          )}
          {showValue && (
            <span
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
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
      <div style={{ position: 'relative', height: '1.25rem', display: 'flex', alignItems: 'center' }}>
        {/* Track background */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: '4px',
            borderRadius: '9999px',
            background: 'var(--secondary)',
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
        {/* Native range input overlay for interaction */}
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
            position: 'absolute',
            left: 0,
            right: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            cursor: disabled ? 'not-allowed' : 'pointer',
            margin: 0,
          }}
        />
        {/* Visual thumb */}
        <div
          style={{
            position: 'absolute',
            left: `calc(${pct}% - 8px)`,
            width: '16px',
            height: '16px',
            borderRadius: '9999px',
            background: 'var(--background)',
            border: '2px solid var(--primary)',
            boxShadow: 'var(--shadow-sm)',
            pointerEvents: 'none',
            transition: 'left var(--transition-fast)',
          }}
        />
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
