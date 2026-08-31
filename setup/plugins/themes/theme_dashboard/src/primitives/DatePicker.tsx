import React, { useState, useRef, useEffect } from 'react';
import { cn } from './utils';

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
  className?: string;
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
  placeholder = 'Pick a date', disabled = false, min, max, className,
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
    if (min && iso < min) return;
    if (max && iso > max) return;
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

  const navBtnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1.75rem',
    height: '1.75rem',
    borderRadius: 'calc(var(--radius) - 4px)',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--foreground)',
    cursor: 'pointer',
    fontSize: '0.875rem',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', width: '100%' }} className={className}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--foreground)' }}>
          {label}
        </label>
      )}
      <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
        <button
          id={inputId}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen(p => !p)}
          className={cn(
            "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-[var(--border)] bg-transparent px-3 py-2 text-sm shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-[var(--destructive)] focus:ring-[var(--destructive)]",
          )}
          style={{
            width: '100%',
            height: '2.25rem',
            padding: '0 var(--space-3)',
            fontSize: 'var(--text-sm)',
            fontFamily: 'var(--font-sans)',
            color: value ? 'var(--foreground)' : 'var(--muted-foreground)',
            background: 'transparent',
            border: `1px solid ${error ? 'var(--destructive)' : open ? 'var(--ring)' : 'var(--border)'}`,
            borderRadius: 'calc(var(--radius) - 2px)',
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-2)',
            opacity: disabled ? 0.5 : 1,
            boxSizing: 'border-box',
            outline: 'none',
          }}
        >
          <span>{value ? toDisplay(value) : placeholder}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--muted-foreground)', flexShrink: 0 }}>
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
              color: 'var(--popover-foreground)',
              border: '1px solid var(--border)',
              borderRadius: 'calc(var(--radius) - 2px)',
              boxShadow: 'var(--shadow-lg)',
              padding: 'var(--space-3)',
              width: '260px',
            }}
            className="animate-in fade-in-0 zoom-in-95 duration-100"
          >
            {/* Month navigation */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
              <button type="button" onClick={prevMonth} style={navBtnStyle}>&#8249;</button>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--foreground)' }}>
                {MONTHS[viewMonth]} {viewYear}
              </span>
              <button type="button" onClick={nextMonth} style={navBtnStyle}>&#8250;</button>
            </div>
            {/* Day-of-week headers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
              {DOW.map(d => (
                <div key={d} style={{ textAlign: 'center', fontSize: '10px', color: 'var(--muted-foreground)', fontWeight: 600, padding: '2px 0' }}>
                  {d}
                </div>
              ))}
            </div>
            {/* Calendar grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
              {cells.map((d, i) => {
                if (!d) return <div key={i} />;
                const cellIso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                const isSelected = cellIso === selectedIso;
                const isToday = cellIso === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                const isDisabled = (min && cellIso < min) || (max && cellIso > max);
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!!isDisabled}
                    onClick={() => selectDate(viewYear, viewMonth, d)}
                    style={{
                      height: '1.875rem',
                      width: '1.875rem',
                      borderRadius: 'calc(var(--radius) - 4px)',
                      border: isToday && !isSelected ? '1px solid var(--border)' : '1px solid transparent',
                      background: isSelected ? 'var(--primary)' : 'transparent',
                      color: isSelected ? 'var(--primary-foreground)' : isDisabled ? 'var(--muted-foreground)' : 'var(--foreground)',
                      opacity: isDisabled ? 0.3 : 1,
                      fontSize: 'var(--text-xs)',
                      fontWeight: isSelected || isToday ? 600 : 400,
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: 'auto',
                      transition: 'background var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected && !isDisabled) e.currentTarget.style.background = 'var(--accent)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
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
