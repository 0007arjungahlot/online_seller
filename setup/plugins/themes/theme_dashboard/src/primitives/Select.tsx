import React, { useState, useRef, useEffect } from 'react';
import { cn } from './utils';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps {
  id?: string;
  name?: string;
  label?: string;
  helpText?: string;
  error?: string;
  placeholder?: string;
  options: Array<string | SelectOption>;
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  multiple?: boolean;
  searchable?: boolean;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function normalizeOptions(options: Array<string | SelectOption>): SelectOption[] {
  return options.map((o) => (typeof o === 'string' ? { label: o, value: o } : o));
}

// ── Component ─────────────────────────────────────────────────────────────────

export function Select({
  id,
  name,
  label,
  helpText,
  error,
  placeholder = 'Select…',
  options,
  value,
  onChange,
  multiple = false,
  searchable = false,
  disabled = false,
  className,
  style,
}: SelectProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const normalizedOptions = normalizeOptions(options);

  const selectedValues = multiple
    ? Array.isArray(value) ? value : value ? [value] : []
    : typeof value === 'string' ? [value] : [];

  const filteredOptions = searchable && search
    ? normalizedOptions.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : normalizedOptions;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function toggleValue(val: string) {
    if (!onChange) return;
    if (multiple) {
      const current = Array.isArray(value) ? value : value ? [value] : [];
      const next = current.includes(val)
        ? current.filter((v) => v !== val)
        : [...current, val];
      onChange(next);
    } else {
      onChange(val);
      setOpen(false);
    }
  }

  const displayLabel = selectedValues.length === 0
    ? placeholder
    : selectedValues.length === 1
    ? normalizedOptions.find((o) => o.value === selectedValues[0])?.label ?? selectedValues[0]
    : `${selectedValues.length} selected`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', width: '100%', ...style }} className={cn("space-y-1.5", className)}>
      {label && (
        <label
          htmlFor={id ?? name}
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 500,
            color: 'var(--foreground)',
            cursor: 'pointer',
            lineHeight: 1.4,
          }}
        >
          {label}
        </label>
      )}

      <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
        {/* Trigger button */}
        <button
          id={id ?? name}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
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
            color: selectedValues.length === 0 ? 'var(--muted-foreground)' : 'var(--foreground)',
            background: 'transparent',
            border: `1px solid ${error ? 'var(--destructive)' : open ? 'var(--ring)' : 'var(--border)'}`,
            borderRadius: 'calc(var(--radius) - 2px)',
            boxShadow: open ? '0 0 0 2px color-mix(in oklab, var(--ring) 20%, transparent)' : 'none',
            outline: 'none',
            cursor: disabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-2)',
            opacity: disabled ? 0.5 : 1,
            transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {displayLabel}
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              color: 'var(--muted-foreground)',
              flexShrink: 0,
              transform: open ? 'rotate(180deg)' : 'none',
              transition: 'transform var(--transition-fast)',
            }}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {/* Dropdown panel */}
        {open && (
          <div
            role="listbox"
            aria-multiselectable={multiple}
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              left: 0,
              right: 0,
              zIndex: 9999,
              background: 'var(--popover)',
              color: 'var(--popover-foreground)',
              border: '1px solid var(--border)',
              borderRadius: 'calc(var(--radius) - 2px)',
              boxShadow: 'var(--shadow-lg)',
              padding: '4px',
              maxHeight: '14rem',
              overflowY: 'auto',
            }}
            className="animate-in fade-in-0 zoom-in-95 duration-100"
          >
            {searchable && (
              <div style={{ padding: '2px 4px 6px 4px', borderBottom: '1px solid var(--border)', marginBottom: '4px' }}>
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoFocus
                  style={{
                    width: '100%',
                    height: '1.875rem',
                    padding: '0 var(--space-2)',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--foreground)',
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    borderRadius: 'calc(var(--radius) - 4px)',
                    outline: 'none',
                  }}
                />
              </div>
            )}

            {filteredOptions.length === 0 ? (
              <div style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', textAlign: 'center' }}>
                No options found
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selectedValues.includes(opt.value);
                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => toggleValue(opt.value)}
                    style={{
                      padding: '6px 8px',
                      fontSize: 'var(--text-sm)',
                      borderRadius: 'calc(var(--radius) - 4px)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isSelected ? 'var(--accent)' : 'transparent',
                      color: isSelected ? 'var(--accent-foreground)' : 'var(--popover-foreground)',
                      fontWeight: isSelected ? 500 : 400,
                      transition: 'background var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.background = 'color-mix(in oklab, var(--accent) 50%, transparent)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span>{opt.label}</span>
                    {isSelected && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                );
              })
            )}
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
