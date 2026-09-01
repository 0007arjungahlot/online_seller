import React, { useState } from 'react';
import type { FilterBarBlock } from '../../schema/presets';
import { Button } from '../../primitives/Button';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface FilterBarPresetProps {
  block: FilterBarBlock;
  /**
   * [FIX-3] Called whenever any filter changes.
   * DynamicScreen uses this to update filterState[associatedTableId],
   * which is then passed as `appliedFilters` to the linked DataTablePreset.
   */
  onFilterChange: (filters: Record<string, unknown>) => void;
}

// ── Date range preset labels ──────────────────────────────────────────────────

const DATE_PRESET_LABELS: Record<string, string> = {
  '7d':     'Last 7 days',
  '30d':    'Last 30 days',
  '90d':    'Last 90 days',
  '1y':     'Last year',
  'custom': 'Custom range',
};

// ── FilterBarPreset ───────────────────────────────────────────────────────────

/**
 * [FIX-3] When `associatedTableId` is set on the FilterBarBlock, any filter
 * change emitted here is automatically wired to re-filter the linked DataTablePreset
 * by the DynamicScreen engine — no manual state management needed in portals.
 */
export function FilterBarPreset({ block, onFilterChange }: FilterBarPresetProps): React.JSX.Element {
  const [filterValues, setFilterValues] = useState<Record<string, unknown>>({});

  function updateFilter(key: string, value: unknown) {
    const next = { ...filterValues, [key]: value };
    // Remove empty values
    if (value === '' || value === null || value === undefined) {
      delete next[key];
    }
    setFilterValues(next);
    onFilterChange(next);
  }

  function clearAll() {
    setFilterValues({});
    onFilterChange({});
  }

  const hasActive = Object.keys(filterValues).length > 0;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3, 0.75rem)',
        flexWrap: 'wrap',
        padding: 'var(--space-3, 0.75rem) var(--space-4, 1rem)',
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius, 0.5rem)',
        boxShadow: 'var(--shadow-sm, 0 1px 3px rgba(0,0,0,0.1))',
        width: '100%',
        boxSizing: 'border-box',
        minWidth: 0,
      }}
    >
      {/* Filter icon */}
      <span style={{ color: 'var(--muted-foreground)', flexShrink: 0, display: 'flex', alignItems: 'center' }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
      </span>

      {block.filters.map((filter, idx) => {
        const currentVal = filterValues[filter.key];

        switch (filter.type) {
          case 'search':
            return (
              <div key={idx} style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: '1 1 180px', maxWidth: '280px' }}>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  style={{ position: 'absolute', left: 'var(--space-2)', color: 'var(--muted-foreground)', pointerEvents: 'none' }}
                >
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  value={String(currentVal ?? '')}
                  onChange={(e) => updateFilter(filter.key, e.target.value || undefined)}
                  placeholder={filter.placeholder ?? 'Search…'}
                  style={{
                    width: '100%',
                    height: '2.125rem',
                    paddingLeft: 'calc(var(--space-2) * 2 + 13px)',
                    paddingRight: 'var(--space-2)',
                    fontSize: 'var(--text-xs)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    background: 'var(--muted)',
                    color: 'var(--foreground)',
                    outline: 'none',
                    fontFamily: 'var(--font-sans)',
                  }}
                />
              </div>
            );

          case 'select':
            return (
              <select
                key={idx}
                value={String(currentVal ?? '')}
                onChange={(e) => updateFilter(filter.key, e.target.value || undefined)}
                style={{
                  height: '2.125rem',
                  padding: '0 var(--space-3)',
                  fontSize: 'var(--text-xs)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  background: currentVal ? 'color-mix(in oklch, var(--primary) 12%, var(--card))' : 'var(--card)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  outline: 'none',
                }}
              >
                <option value="" style={{ background: 'var(--card)', color: 'var(--foreground)' }}>{filter.label}</option>
                {filter.options.map((opt) => (
                  <option key={opt} value={opt} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>{opt}</option>
                ))}
              </select>
            );

          case 'date_range':
            return (
              <select
                key={idx}
                value={String(currentVal ?? '')}
                onChange={(e) => updateFilter(filter.key, e.target.value || undefined)}
                style={{
                  height: '2.125rem',
                  padding: '0 var(--space-3)',
                  fontSize: 'var(--text-xs)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  background: currentVal ? 'color-mix(in oklch, var(--primary) 12%, var(--card))' : 'var(--card)',
                  color: 'var(--foreground)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  outline: 'none',
                }}
              >
                <option value="" style={{ background: 'var(--card)', color: 'var(--foreground)' }}>{filter.label}</option>
                {(filter.presets ?? ['7d', '30d', '90d', '1y']).map((preset) => (
                  <option key={preset} value={preset} style={{ background: 'var(--card)', color: 'var(--foreground)' }}>
                    {DATE_PRESET_LABELS[preset] ?? preset}
                  </option>
                ))}
              </select>
            );

          case 'toggle': {
            const isOn = Boolean(currentVal);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => updateFilter(filter.key, isOn ? undefined : true)}
                style={{
                  height: '2rem',
                  padding: '0 var(--space-3)',
                  fontSize: 'var(--text-sm)',
                  fontFamily: 'var(--font-sans)',
                  border: `1px solid ${isOn ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius)',
                  background: isOn
                    ? 'color-mix(in oklab, var(--primary) 12%, transparent)'
                    : 'var(--input)',
                  color: isOn ? 'var(--primary)' : 'var(--foreground)',
                  cursor: 'pointer',
                  fontWeight: isOn ? 'var(--font-semibold)' : 'var(--font-normal)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {filter.label}
              </button>
            );
          }

          default:
            return null;
        }
      })}

      {/* Active filter indicator */}
      {hasActive && (
        <span
          style={{
            fontSize: 'var(--text-xs)',
            color: 'var(--primary)',
            background: 'color-mix(in oklab, var(--primary) 10%, transparent)',
            borderRadius: '9999px',
            padding: '2px 8px',
            fontWeight: 'var(--font-semibold)',
          }}
        >
          {Object.keys(filterValues).length} active
        </span>
      )}

      {/* Clear all */}
      {hasActive && (
        <Button variant="ghost" size="sm" onClick={clearAll}>
          Clear all
        </Button>
      )}
    </div>
  );
}
