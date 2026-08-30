import React, { useState, useRef, useEffect } from 'react';

export interface DropdownMenuItem {
  label: string;
  action: string;
  variant?: 'default' | 'destructive';
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface DropdownMenuProps {
  items: DropdownMenuItem[];
  onSelect: (action: string) => void;
  trigger?: React.ReactNode;
  placement?: 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start';
  disabled?: boolean;
}

export function DropdownMenu({
  items,
  onSelect,
  trigger,
  placement = 'bottom-end',
  disabled = false,
}: DropdownMenuProps): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const placementStyle: React.CSSProperties =
    placement === 'bottom-end'  ? { top: 'calc(100% + 4px)', right: 0 } :
    placement === 'bottom-start'? { top: 'calc(100% + 4px)', left: 0 } :
    placement === 'top-end'     ? { bottom: 'calc(100% + 4px)', right: 0 } :
                                  { bottom: 'calc(100% + 4px)', left: 0 };

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex' }}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => { e.stopPropagation(); setOpen((p) => !p); }}
        aria-haspopup="menu"
        aria-expanded={open}
        style={{
          background: 'transparent',
          border: '1px solid transparent',
          cursor: disabled ? 'not-allowed' : 'pointer',
          borderRadius: 'var(--radius)',
          padding: '4px 6px',
          color: 'var(--muted-foreground)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.5 : 1,
          transition: 'background var(--transition-fast), color var(--transition-fast)',
        }}
        onMouseEnter={(e) => { if (!disabled) { e.currentTarget.style.background = 'var(--accent)'; e.currentTarget.style.color = 'var(--foreground)'; }}}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--muted-foreground)'; }}
      >
        {trigger ?? (
          // Default kebab (⋮)
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="5"  r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="12" cy="19" r="1.5" />
          </svg>
        )}
      </button>

      {/* Menu panel */}
      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            ...placementStyle,
            background: 'var(--popover)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-md)',
            zIndex: 9999,
            minWidth: '160px',
            padding: 'var(--space-1) 0',
            animation: 'dropdownIn 120ms ease-out forwards',
          }}
        >
          {items.map((item) => (
            <button
              key={item.action}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onSelect(item.action);
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: 'var(--space-2) var(--space-3)',
                fontSize: 'var(--text-sm)',
                fontFamily: 'var(--font-sans)',
                color: item.variant === 'destructive' ? 'var(--destructive)' : 'var(--foreground)',
                background: 'transparent',
                border: 'none',
                cursor: item.disabled ? 'not-allowed' : 'pointer',
                opacity: item.disabled ? 0.5 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                transition: 'background var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                if (!item.disabled) (e.currentTarget).style.background = item.variant === 'destructive'
                  ? 'color-mix(in oklab, var(--destructive) 10%, transparent)'
                  : 'var(--accent)';
              }}
              onMouseLeave={(e) => { (e.currentTarget).style.background = 'transparent'; }}
            >
              {item.icon && <span style={{ flexShrink: 0, color: 'inherit' }}>{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
      <style>{`@keyframes dropdownIn { from { opacity:0; transform:scale(0.96) translateY(-4px); } to { opacity:1; transform:scale(1) translateY(0); } }`}</style>
    </div>
  );
}
