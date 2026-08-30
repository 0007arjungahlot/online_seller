import React, { useState, useRef, useEffect } from 'react';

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

  const triggerStyle: React.CSSProperties = {
    width: '100%',
    height: '2.25rem',
    padding: '0 var(--space-3)',
    fontSize: 'var(--text-sm)',
    fontFamily: 'var(--font-sans)',
    color: selectedValues.length === 0 ? 'var(--muted-foreground)' : 'var(--foreground)',
    background: 'var(--input)',
    border: `1px solid ${error ? 'var(--destructive)' : 'var(--border)'}`,
    borderRadius: 'var(--radius)',
    outline: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--space-2)',
    opacity: disabled ? 0.55 : 1,
    boxSizing: 'border-box' as const,
    transition: 'border-color var(--transition-fast)',
  };

  const dropdownStyle: React.CSSProperties = {
    position: 'absolute',
    top: 'calc(100% + 4px)',
    left: 0,
    right: 0,
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-md)',
    zIndex: 9999,
    maxHeight: '240px',
    overflowY: 'auto',
    padding: 'var(--space-1) 0',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', width: '100%' }}>
      {label && (
        <label
          htmlFor={id ?? name}
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 'var(--font-medium)',
            color: 'var(--foreground)',
          }}
        >
          {label}
        </label>
      )}
      <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
        <button
          id={id ?? name}
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((prev) => !prev)}
          style={triggerStyle}
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {displayLabel}
          </span>
          {/* chevron */}
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{
              flexShrink: 0,
              color: 'var(--muted-foreground)',
              transform: open ? 'rotate(180deg)' : 'none',
              transition: 'transform var(--transition-fast)',
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {open && (
          <div style={dropdownStyle} role="listbox">
            {searchable && (
              <div style={{ padding: 'var(--space-2) var(--space-3)' }}>
                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search…"
                  style={{
                    width: '100%',
                    padding: 'var(--space-1) var(--space-2)',
                    fontSize: 'var(--text-sm)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    background: 'var(--input)',
                    color: 'var(--foreground)',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            )}
            {filteredOptions.length === 0 && (
              <p style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)' }}>
                No options
              </p>
            )}
            {filteredOptions.map((opt) => {
              const isSelected = selectedValues.includes(opt.value);
              return (
                <div
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => toggleValue(opt.value)}
                  style={{
                    padding: 'var(--space-2) var(--space-3)',
                    fontSize: 'var(--text-sm)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    background: isSelected ? 'var(--accent)' : 'transparent',
                    color: isSelected ? 'var(--accent-foreground)' : 'var(--foreground)',
                    transition: 'background var(--transition-fast)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = 'var(--accent)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = 'transparent';
                  }}
                >
                  {multiple && (
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                        background: isSelected ? 'var(--primary)' : 'transparent',
                        borderRadius: '3px',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isSelected && (
                        <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                          <polyline points="2,6 5,9 10,3" stroke="white" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      )}
                    </span>
                  )}
                  {opt.label}
                  {!multiple && isSelected && (
                    <svg
                      style={{ marginLeft: 'auto' }}
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="2.5"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {error && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--destructive)', margin: 0 }}>{error}</p>}
      {!error && helpText && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0 }}>{helpText}</p>}
    </div>
  );
}
