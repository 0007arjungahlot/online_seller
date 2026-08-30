import React from 'react';
import type {
  TitleSection,
  SectionHeaderBlock,
  GridBlock,
  CustomSlotBlock,
} from '../schema/schema';
import type {
  DynamicFormBlock,
  MultiStepFormBlock,
  DataTableBlock,
  StatusBoardBlock,
  FilterBarBlock,
} from '../schema/presets';
import { GridRenderer } from './GridRenderer';
import { DynamicFormPreset } from '../presets/dynamic_form/DynamicFormPreset';
import { MultiStepFormPreset } from '../presets/multi_step_form/MultiStepFormPreset';
import { DataTablePreset } from '../presets/data_table/DataTablePreset';
import { StatusBoardPreset } from '../presets/status_board/StatusBoardPreset';
import { FilterBarPreset } from '../presets/filter_bar/FilterBarPreset';

// ── Types ─────────────────────────────────────────────────────────────────────

type AnySection =
  | TitleSection
  | SectionHeaderBlock
  | GridBlock
  | CustomSlotBlock
  | DynamicFormBlock
  | MultiStepFormBlock
  | DataTableBlock
  | StatusBoardBlock
  | FilterBarBlock;

export interface BlockRendererProps {
  section: AnySection;
  /** [FIX-1] Live data from DynamicScreen — keys match dataKey on DataTableBlock / StatusBoardBlock */
  liveData: Record<string, unknown[]>;
  /** [FIX-3] Current filter state per filterId — managed by DynamicScreen for auto filter_bar wiring */
  filterState: Record<string, Record<string, unknown>>;
  /** Unified action callback emitted upward */
  onAction: (action: string, payload: unknown) => void;
  /** [FIX-3] Called when a FilterBarPreset emits a filter change, so DynamicScreen can update filterState */
  onFilterChange: (filterId: string, filters: Record<string, unknown>) => void;
  /**
   * [Enhancement-1] Custom slot components keyed by slotId.
   * Provided by the portal via DynamicScreen's `slots` prop.
   */
  slots?: Record<string, React.ReactNode>;
}

// ── Section renderers ─────────────────────────────────────────────────────────

function TitleRenderer({ block }: { block: TitleSection }): React.JSX.Element {
  return (
    <div style={{ marginBottom: 'var(--space-2)' }}>
      <h1
        style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-bold)',
          color: 'var(--foreground)',
          margin: 0,
          lineHeight: 1.2,
        }}
      >
        {block.heading}
      </h1>
      {block.subheading && (
        <p
          style={{
            fontSize: 'var(--text-base)',
            color: 'var(--muted-foreground)',
            marginTop: 'var(--space-1)',
            marginBottom: 0,
          }}
        >
          {block.subheading}
        </p>
      )}
    </div>
  );
}

function SectionHeaderRenderer({ block }: { block: SectionHeaderBlock }): React.JSX.Element {
  return (
    <div
      style={{
        paddingTop: 'var(--space-4)',
        paddingBottom: 'var(--space-2)',
        borderBottom: '1px solid var(--border)',
        marginBottom: 'var(--space-4)',
      }}
    >
      <h2
        style={{
          fontSize: 'var(--text-lg)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--foreground)',
          margin: 0,
        }}
      >
        {block.title}
      </h2>
      {block.subtitle && (
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', margin: '4px 0 0' }}>
          {block.subtitle}
        </p>
      )}
    </div>
  );
}

// ── BlockRenderer ─────────────────────────────────────────────────────────────

/**
 * Dispatches each schema section to its correct renderer.
 *
 * [FIX-3] filter_bar → data_table wiring:
 * When a FilterBarBlock has `associatedTableId`, the filter state is passed to the
 * linked DataTableBlock. FilterBarPreset emits changes up via `onFilterChange`,
 * DynamicScreen updates filterState in its own state, and this BlockRenderer reads
 * `filterState[block.id]` when rendering a `data_table` that has an associated filter bar.
 */
export function BlockRenderer({
  section,
  liveData,
  filterState,
  onAction,
  onFilterChange,
  slots = {},
}: BlockRendererProps): React.JSX.Element {
  switch (section.type) {
    case 'title':
      return <TitleRenderer block={section as TitleSection} />;

    case 'section_header':
      return <SectionHeaderRenderer block={section as SectionHeaderBlock} />;

    case 'grid':
      return <GridRenderer block={section as GridBlock} />;

    case 'dynamic_form':
      return (
        <DynamicFormPreset
          block={section as DynamicFormBlock}
          onAction={onAction}
        />
      );

    case 'multi_step_form':
      return (
        <MultiStepFormPreset
          block={section as MultiStepFormBlock}
          onAction={onAction}
        />
      );

    case 'data_table': {
      const tableBlock = section as DataTableBlock;
      // [FIX-1] Inject live data via dataKey if provided
      const resolvedData = tableBlock.dataKey
        ? (liveData[tableBlock.dataKey] as Record<string, unknown>[] | undefined) ?? tableBlock.data ?? []
        : tableBlock.data ?? [];
      // [FIX-3] Apply filter state from associated filter_bar
      const appliedFilters = filterState[tableBlock.id];
      return (
        <DataTablePreset
          block={{ ...tableBlock, data: resolvedData }}
          appliedFilters={appliedFilters}
          onAction={onAction}
        />
      );
    }

    case 'status_board': {
      const boardBlock = section as StatusBoardBlock;
      // [FIX-1] Inject live data via dataKey if provided
      const liveColumns = boardBlock.dataKey
        ? (liveData[boardBlock.dataKey] as StatusBoardBlock['columns'] | undefined)
        : undefined;
      return (
        <StatusBoardPreset
          block={boardBlock}
          liveColumns={liveColumns}
          onAction={onAction}
        />
      );
    }

    case 'filter_bar': {
      const filterBlock = section as FilterBarBlock;
      return (
        <FilterBarPreset
          block={filterBlock}
          onFilterChange={(filters) => {
            // [FIX-3] Update DynamicScreen's filterState
            onFilterChange(filterBlock.id, filters);
            // Also emit to portal if onFilterChange action is set
            if (filterBlock.onFilterChange) {
              onAction(filterBlock.onFilterChange, {
                filterId: filterBlock.id,
                associatedTableId: filterBlock.associatedTableId,
                filters,
              });
            }
          }}
        />
      );
    }

    case 'custom_slot': {
      const slotBlock = section as CustomSlotBlock;
      const slotContent = slots[slotBlock.slotId];
      const wrapInCard = slotBlock.wrapInCard !== false; // default true

      const inner = slotContent ?? (
        // Developer fallback — shown when slot is declared in schema but not provided
        <div
          style={{
            padding: 'var(--space-6)',
            textAlign: 'center',
            color: 'var(--muted-foreground)',
            fontSize: 'var(--text-sm)',
            border: '2px dashed var(--border)',
            borderRadius: 'var(--radius)',
            minHeight: slotBlock.minHeight ?? '120px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ opacity: 0.5 }}>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 9h6M9 12h6M9 15h4" />
          </svg>
          <p style={{ margin: 0, fontFamily: 'var(--font-mono, monospace)', fontSize: 'var(--text-xs)' }}>
            Slot <strong>&ldquo;{slotBlock.slotId}&rdquo;</strong> declared in schema but not provided in{' '}
            <code>{'<DynamicScreen slots={{ ... }} />'}</code>
          </p>
        </div>
      );

      const body = wrapInCard ? (
        <div
          style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: 'calc(var(--radius) + 4px)',
            boxShadow: 'var(--shadow-sm)',
            overflow: 'hidden',
            minHeight: slotBlock.minHeight ?? '200px',
          }}
        >
          {inner}
        </div>
      ) : (
        <div style={{ minHeight: slotBlock.minHeight ?? '200px' }}>{inner}</div>
      );

      return (
        <div>
          {(slotBlock.title || slotBlock.subtitle) && (
            <div style={{ marginBottom: 'var(--space-3)' }}>
              {slotBlock.title && (
                <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--font-semibold)', color: 'var(--foreground)', margin: 0 }}>
                  {slotBlock.title}
                </h2>
              )}
              {slotBlock.subtitle && (
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', margin: '4px 0 0' }}>
                  {slotBlock.subtitle}
                </p>
              )}
            </div>
          )}
          {body}
        </div>
      );
    }

    default:
      return (
        <div
          style={{
            padding: 'var(--space-4)',
            color: 'var(--muted-foreground)',
            fontSize: 'var(--text-sm)',
            border: '1px dashed var(--border)',
            borderRadius: 'var(--radius)',
          }}
        >
          Unknown block type: {(section as AnySection & { type: string }).type}
        </div>
      );
  }
}
