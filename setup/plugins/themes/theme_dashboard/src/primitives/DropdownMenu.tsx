import React, { useState, useRef, useEffect } from 'react';
import { cn } from './utils';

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
  className?: string;
}

export function DropdownMenu({
  items,
  onSelect,
  trigger,
  placement = 'bottom-end',
  disabled = false,
  className,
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
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex' }} className={className}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => { e.stopPropagation(); setOpen((p) => !p); }}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "inline-flex items-center justify-center rounded-md p-1.5 text-sm font-medium transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:pointer-events-none disabled:opacity-50",
        )}
        style={{
          cursor: disabled ? 'not-allowed' : 'pointer',
          color: 'var(--muted-foreground)',
        }}
      >
        {trigger ?? (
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
          className="z-50 min-w-[8rem] overflow-hidden rounded-md border border-[var(--border)] bg-[var(--popover)] text-[var(--popover-foreground)] p-1 shadow-md animate-in fade-in-0 zoom-in-95 duration-100"
          style={{
            position: 'absolute',
            ...placementStyle,
            minWidth: '160px',
            borderRadius: 'calc(var(--radius) - 2px)',
          }}
        >
          {items.map((item) => (
            <button
              key={item.action}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                if (!item.disabled) {
                  onSelect(item.action);
                  setOpen(false);
                }
              }}
              className={cn(
                "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm px-2.5 py-1.5 text-sm outline-none transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)] disabled:pointer-events-none disabled:opacity-50",
                item.variant === 'destructive' && "text-[var(--destructive)] hover:bg-[var(--destructive)]/10 hover:text-[var(--destructive)]",
              )}
              style={{
                textAlign: 'left',
                border: 'none',
                background: 'transparent',
                borderRadius: 'calc(var(--radius) - 4px)',
                color: item.variant === 'destructive' ? 'var(--destructive)' : 'var(--popover-foreground)',
              }}
            >
              {item.icon && <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>{item.icon}</span>}
              <span style={{ flex: 1 }}>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
