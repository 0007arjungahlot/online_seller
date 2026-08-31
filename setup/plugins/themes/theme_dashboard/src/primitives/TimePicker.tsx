import React, { useState } from 'react';

export interface TimePickerProps {
  id?: string;
  name?: string;
  label?: string;
  helpText?: string;
  error?: string;
  value?: string;          // 'HH:MM' 24h format
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  use12Hour?: boolean;
  className?: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function TimePicker({
  id, name, label, helpText, error,
  value = '', onChange,
  disabled = false, use12Hour = false,
  className,
}: TimePickerProps): React.JSX.Element {
  const inputId = id ?? name ?? undefined;

  // Parse HH:MM
  const [hStr, mStr] = (value || '00:00').split(':');
  const parsedH = parseInt(hStr || '0', 10);
  const parsedM = parseInt(mStr || '0', 10);

  const [hours, setHours] = useState(parsedH);
  const [minutes, setMinutes] = useState(parsedM);
  const [period, setPeriod] = useState<'AM' | 'PM'>(parsedH >= 12 ? 'PM' : 'AM');

  function emitChange(h: number, m: number, p?: 'AM' | 'PM') {
    let finalH = h;
    if (use12Hour) {
      const currentPeriod = p ?? period;
      if (currentPeriod === 'AM' && h === 12) finalH = 0;
      if (currentPeriod === 'PM' && h !== 12) finalH = h + 12;
    }
    onChange?.(`${pad(finalH)}:${pad(m)}`);
  }

  function changeHours(delta: number) {
    const limit = use12Hour ? 12 : 23;
    const base = use12Hour ? 1 : 0;
    const next = hours + delta;
    const clamped = next > limit ? base : next < base ? limit : next;
    setHours(clamped);
    emitChange(clamped, minutes);
  }

  function changeMinutes(delta: number) {
    const next = (minutes + delta + 60) % 60;
    setMinutes(next);
    emitChange(hours, next);
  }

  function togglePeriod() {
    const next: 'AM' | 'PM' = period === 'AM' ? 'PM' : 'AM';
    setPeriod(next);
    emitChange(hours, minutes, next);
  }

  const displayH = use12Hour ? (hours === 0 ? 12 : hours > 12 ? hours - 12 : hours) : hours;

  const spinnerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
  };

  const upDownBtn: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    color: 'var(--muted-foreground)',
    padding: '2px 4px',
    borderRadius: 'calc(var(--radius) - 4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
  };

  const digitStyle: React.CSSProperties = {
    fontSize: 'var(--text-lg)',
    fontWeight: 600,
    color: 'var(--foreground)',
    minWidth: '1.75rem',
    textAlign: 'center',
    lineHeight: 1,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', width: '100%' }} className={className}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--foreground)' }}>
          {label}
        </label>
      )}
      <div
        id={inputId}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'var(--space-2)',
          background: 'transparent',
          border: `1px solid ${error ? 'var(--destructive)' : 'var(--border)'}`,
          borderRadius: 'calc(var(--radius) - 2px)',
          padding: '4px 10px',
          width: 'fit-content',
          opacity: disabled ? 0.5 : 1,
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        {/* Hours spinner */}
        <div style={spinnerStyle}>
          <button type="button" style={upDownBtn} disabled={disabled} onClick={() => changeHours(1)} aria-label="Increase hours">
            ▲
          </button>
          <span style={digitStyle}>{pad(displayH)}</span>
          <button type="button" style={upDownBtn} disabled={disabled} onClick={() => changeHours(-1)} aria-label="Decrease hours">
            ▼
          </button>
        </div>
        <span style={{ fontSize: 'var(--text-lg)', fontWeight: 600, color: 'var(--foreground)' }}>:</span>
        {/* Minutes spinner */}
        <div style={spinnerStyle}>
          <button type="button" style={upDownBtn} disabled={disabled} onClick={() => changeMinutes(1)} aria-label="Increase minutes">
            ▲
          </button>
          <span style={digitStyle}>{pad(minutes)}</span>
          <button type="button" style={upDownBtn} disabled={disabled} onClick={() => changeMinutes(-1)} aria-label="Decrease minutes">
            ▼
          </button>
        </div>
        {/* AM/PM toggle */}
        {use12Hour && (
          <button
            type="button"
            disabled={disabled}
            onClick={togglePeriod}
            style={{
              fontSize: 'var(--text-xs)',
              fontWeight: 600,
              color: 'var(--primary)',
              background: 'color-mix(in oklab, var(--primary) 12%, transparent)',
              border: '1px solid color-mix(in oklab, var(--primary) 25%, transparent)',
              borderRadius: 'calc(var(--radius) - 4px)',
              padding: '2px 6px',
              cursor: disabled ? 'not-allowed' : 'pointer',
              marginLeft: '4px',
            }}
          >
            {period}
          </button>
        )}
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
