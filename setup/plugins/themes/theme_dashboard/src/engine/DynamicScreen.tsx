import React, { useState, useCallback } from 'react';
import type { ScreenSchema } from '../schema/schema';
import { BlockRenderer } from './BlockRenderer';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DynamicScreenProps {
  /** The full typed schema describing this screen's content */
  schema: ScreenSchema;

  /**
   * [FIX-1] Live data injection — keys match `dataKey` in DataTableBlock / StatusBoardBlock.
   * Example: { orders_table: ordersRows, tenants_board: tenantsRows }
   */
  data?: Record<string, unknown[]>;

  /**
   * Single action callback — receives action name + payload from any preset interaction.
   * The portal routes action names to the appropriate event bus emit or data mutation.
   */
  onAction?: (action: string, payload: unknown) => void;

  /**
   * [Enhancement-1] Custom slot components keyed by slotId.
   * When a schema section has `type: 'custom_slot'`, the engine renders
   * the matching JSX from this map. Zero schema or orchestrator changes required.
   *
   * @example
   * <DynamicScreen
   *   schema={mySchema}
   *   slots={{
   *     email_canvas:    <EmailDragDropBuilder />,
   *     pos_cashier_pad: <LivePOSKeyboard />,
   *   }}
   * />
   */
  slots?: Record<string, React.ReactNode>;
}

// ── DynamicScreen ─────────────────────────────────────────────────────────────

/**
 * Root schema renderer.
 *
 * Responsibilities:
 * - Renders ScreenSchema sections in order via BlockRenderer
 * - Renders the optional screen header (title, badge, action buttons)
 * - Manages filterState: Record<filterId, Record<filterKey, value>>
 *   so FilterBarPreset changes are automatically applied to the linked DataTablePreset (FIX-3)
 * - Injects live data from the `data` prop into DataTableBlock / StatusBoardBlock (FIX-1)
 */
export function DynamicScreen({ schema, data = {}, onAction, slots = {} }: DynamicScreenProps): React.JSX.Element {
  const { screen } = schema;

  /**
   * [FIX-3] filterState: keyed by filterId → active filter key/value pairs.
   * When a FilterBarPreset with associatedTableId emits a change, this state
   * is updated and the associated DataTablePreset receives the filters.
   *
   * We store it as filterId → filters so BlockRenderer can pass the right
   * filters to the right DataTablePreset.
   *
   * The mapping from filterId → tableId is managed in BlockRenderer:
   * it matches filterState[tableId] where tableId = filterBar.associatedTableId.
   */
  const [filterState, setFilterState] = useState<Record<string, Record<string, unknown>>>({});

  const handleFilterChange = useCallback(
    (filterId: string, filters: Record<string, unknown>) => {
      // Find the FilterBarBlock by id to get its associatedTableId
      const filterBar = screen.sections.find(
        (s) => s.type === 'filter_bar' && (s as { id: string }).id === filterId,
      ) as { associatedTableId?: string } | undefined;

      const targetId = filterBar?.associatedTableId ?? filterId;
      setFilterState((prev) => ({ ...prev, [targetId]: filters }));
    },
    [screen.sections],
  );

  const handleAction = useCallback(
    (action: string, payload: unknown) => {
      onAction?.(action, payload);
    },
    [onAction],
  );

  // Badge variant → Badge component variant mapping
  const badgeVariantMap: Record<string, 'primary' | 'success' | 'warning' | 'destructive'> = {
    blue_pill:    'primary',
    green_pill:   'success',
    warning_pill: 'warning',
    red_pill:     'destructive',
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--section-gap, 1.75rem)',
        width: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
      }}
    >
      {/* Screen Header */}
      {screen.header && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
            paddingBottom: '0.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h1
              style={{
                fontSize: '1.5rem',
                fontWeight: 700,
                color: 'var(--foreground)',
                margin: 0,
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
              }}
            >
              {screen.header.title}
            </h1>
            {screen.header.badge && (
              <Badge variant={badgeVariantMap[screen.header.badge.variant] ?? 'default'}>
                {screen.header.badge.text}
              </Badge>
            )}
          </div>

          {screen.header.actions && screen.header.actions.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {screen.header.actions.map((btn, i) => (
                <Button
                  key={i}
                  variant={
                    btn.variant === 'primary' ? 'default' :
                    btn.variant === 'destructive' ? 'destructive' :
                    (btn.variant as 'secondary' | 'ghost' | 'outline' | undefined) ?? 'default'
                  }
                  onClick={() => handleAction(btn.action, {})}
                >
                  {btn.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sections */}
      {screen.sections.map((section, idx) => (
        <BlockRenderer
          key={idx}
          section={section}
          liveData={data}
          filterState={filterState}
          onAction={handleAction}
          onFilterChange={handleFilterChange}
          slots={slots}
        />
      ))}
    </div>
  );
}
