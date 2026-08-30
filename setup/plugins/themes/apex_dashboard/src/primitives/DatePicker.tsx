import React, { useState, useRef, useEffect } from 'react';

export interface DatePickerProps {
  id?: string;
  name?: string;
  label?: string;
  helpText?: string;
  error?: string;
  value?: string;           // ISO date string: 'YYYY-MM-DD'
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  min?: string;
  max?: string;
}

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const DOW = ['Su','Mo','Tu','We','Th','Fr','Sa'];

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function toDisplay(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function DatePicker({
  id, name, label, helpText, error, value = '', onChange,
  placeholder = 'DD/MM/YYYY', disabled = false, min, max,
}: DatePickerProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const today = new Date();
  const initDate = value ? new Date(value + 'T00:00:00') : today;
  const [viewYear, setViewYear] = useState(initDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initDate.getMonth());
  const containerRef = useRef<HTMLDivElement>(null);
  const inputId = id ?? name ?? undefined;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  function selectDate(y: number, m: number, d: number) {
    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    onChange?.(iso);
    setOpen(false);
  }

  function prevMonth() {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else setViewMonth(m => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else setViewMonth(m => m + 1);
  }

  const firstDow = new Date(viewYear, viewMonth, 1).getDay();
  const numDays = daysInMonth(viewYear, viewMonth);
  const cells: Array<number | null> = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: numDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedIso = value || '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', width: '100%' }}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-medium)', color: 'var(--foreground)' }}>
          {label}
        </label>
      )}
      <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
        <button
          id={inputId}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen(p => !p)}
          style={{
            width: '100%',
            height: '2.25rem',
            padding: '0 var(--space-3)',
            fontSize: 'var(--text-sm)',
            fontFamily: 'var(--font-sans)',
            color: value ? 'var(--foreground)' : 'var(--muted-foreground)',
            background: 'var(--input)',
            border: `1px solid ${error ? 'var(--destructive)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)',
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-2)',
            opacity: disabled ? 0.55 : 1,
            boxSizing: 'border-box',
            outline: 'none',
          }}
        >
          <span>{value ? toDisplay(value) : placeholder}</span>
          {/* Calendar icon */}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--muted-foreground)', flexShrink: 0 }}>
            <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </button>

        {open && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 0,
              zIndex: 9999,
              background: 'var(--popover)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              boxShadow: 'var(--shadow-lg)',
              padding: 'var(--space-3)',
              width: '240px',
            }}
          >
            {/* Month navigation */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
              <button type="button" onClick={prevMonth} style={navBtnStyle}>&#8249;</button>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: 'var(--foreground)' }}>
                {MONTHS[viewMonth]} {viewYear}
              </span>
              <button type="button" onClick={nextMonth} style={navBtnStyle}>&#8250;</button>
            </div>
            {/* Day-of-week headers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '2px' }}>
              {DOW.map(d => (
                <div key={d} style={{ textAlign: 'center', fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', fontWeight: 600, padding: '2px 0' }}>
                  {d}
                </div>
              ))}
            </div>
            {/* Calendar grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
              {cells.map((day, i) => {
                if (day === null) return <div key={`empty-${i}`} />;
                const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isSelected = iso === selectedIso;
                const isToday = iso === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                const disabled_ = (min && iso < min) || (max && iso > max);
                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={!!disabled_}
                    onClick={() => selectDate(viewYear, viewMonth, day)}
                    style={{
                      padding: '4px 2px',
                      borderRadius: 'calc(var(--radius) - 2px)',
                      fontSize: 'var(--text-xs)',
                      fontWeight: isSelected || isToday ? 600 : 400,
                      border: isToday && !isSelected ? '1px solid var(--primary)' : '1px solid transparent',
                      background: isSelected ? 'var(--primary)' : 'transparent',
                      color: isSelected ? 'var(--primary-foreground)' : disabled_ ? 'var(--muted-foreground)' : 'var(--foreground)',
                      cursor: disabled_ ? 'not-allowed' : 'pointer',
                      opacity: disabled_ ? 0.4 : 1,
                      textAlign: 'center',
                      transition: 'background var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => { if (!isSelected && !disabled_) (e.currentTarget).style.background = 'var(--accent)'; }}
                    onMouseLeave={(e) => { if (!isSelected) (e.currentTarget).style.background = 'transparent'; }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      {error && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0 }}>{error}</p>}
      {!error && helpText && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0 }}>{helpText}</p>}
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  fontSize: '1.25rem',
  lineHeight: 1,
  color: 'var(--foreground)',
  padding: '2px 6px',
  borderRadius: 'var(--radius)',
  display: 'flex',
  alignItems: 'center',
};
