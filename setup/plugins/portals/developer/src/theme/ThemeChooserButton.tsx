import React, { useState, useRef, useEffect } from 'react';
import { useThemeChoice, type ThemeChoice } from './ThemeChoiceContext';

export function ThemeChooserButton(): React.JSX.Element {
  const { themeChoice, setThemeChoice } = useThemeChoice();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const themes: Array<{ id: ThemeChoice; name: string; tag: string; desc: string }> = [
    {
      id: 'shadcn',
      name: 'Apex Shadcn',
      tag: 'Modern',
      desc: 'OKLCH tokens, color presets & edge collapse',
    },
    {
      id: 'apex',
      name: 'Apex Classic',
      tag: 'Original',
      desc: 'Standard Apex dashboard layout & palette',
    },
  ];

  const currentTheme = themes.find((t) => t.id === themeChoice) || themes[0];

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-flex', zIndex: 50 }}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          height: '2rem',
          padding: '0 10px',
          background: 'var(--card)',
          color: 'var(--foreground)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          boxShadow: 'var(--shadow-sm)',
          cursor: 'pointer',
          fontSize: 'var(--text-xs)',
          fontWeight: 500,
          fontFamily: 'var(--font-sans)',
          whiteSpace: 'nowrap',
          transition: 'background var(--transition-fast), border-color var(--transition-fast)',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--card)'; }}
        title="Switch active theme plugin"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ flexShrink: 0 }}
        >
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
        </svg>
        <span>Theme: <strong style={{ fontWeight: 600 }}>{currentTheme.name.replace('Apex ', '')}</strong></span>
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform var(--transition-fast)',
            color: 'var(--muted-foreground)',
            flexShrink: 0,
          }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Popover Menu */}
      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            width: '270px',
            background: 'var(--popover)',
            color: 'var(--popover-foreground)',
            border: '1px solid var(--border)',
            borderRadius: 'calc(var(--radius) + 2px)',
            boxShadow: 'var(--shadow-xl)',
            padding: '6px',
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            boxSizing: 'border-box',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '6px 8px',
              borderBottom: '1px solid var(--border)',
              marginBottom: '2px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--muted-foreground)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Choose Active Theme
            </span>
          </div>

          {/* Theme list */}
          {themes.map((t) => {
            const isSelected = themeChoice === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setThemeChoice(t.id);
                  setOpen(false);
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius)',
                  border: `1px solid ${isSelected ? 'var(--primary)' : 'transparent'}`,
                  background: isSelected
                    ? 'color-mix(in oklab, var(--primary) 12%, transparent)'
                    : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background var(--transition-fast), border-color var(--transition-fast)',
                  outline: 'none',
                  fontFamily: 'var(--font-sans)',
                  width: '100%',
                  boxSizing: 'border-box',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.background = 'var(--accent)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.background = 'transparent';
                  }
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--foreground)' }}>
                    {t.name}
                  </span>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 600,
                      padding: '2px 6px',
                      borderRadius: 'calc(var(--radius) - 4px)',
                      background: isSelected ? 'var(--primary)' : 'var(--muted)',
                      color: isSelected ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                    }}
                  >
                    {t.tag}
                  </span>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--muted-foreground)', lineHeight: 1.3 }}>
                  {t.desc}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
