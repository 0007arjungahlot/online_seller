import React, { useState } from 'react';
import type { StatusBoardBlock } from '../../schema/presets';
import { Button } from '../../primitives/Button';
import { BoardCard } from './BoardCard';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface StatusBoardPresetProps {
  block: StatusBoardBlock;
  /** [FIX-1] Live columns injected via dataKey from DynamicScreen */
  liveColumns?: StatusBoardBlock['columns'];
  onAction: (action: string, payload: unknown) => void;
}

type BoardColumn = NonNullable<StatusBoardBlock['columns']>[0];

// ── StatusBoardPreset ─────────────────────────────────────────────────────────

/**
 * [FIX-1] Reads from static `block.columns` or `liveColumns` injected via dataKey.
 * Drag-and-drop between columns when `block.draggable = true`.
 */
export function StatusBoardPreset({ block, liveColumns, onAction }: StatusBoardPresetProps): React.JSX.Element {
  // [FIX-1] Prefer live columns if available
  const initialColumns = (liveColumns ?? block.columns ?? []) as BoardColumn[];
  const [columns, setColumns] = useState<BoardColumn[]>(initialColumns);

  // Update columns when live data changes
  React.useEffect(() => {
    if (liveColumns) setColumns(liveColumns as BoardColumn[]);
  }, [liveColumns]);

  // ── Drag and drop ──────────────────────────────────────────────────────────

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);

  function handleDragStart(e: React.DragEvent, itemId: string) {
    setDraggingId(itemId);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragOver(e: React.DragEvent, colId: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColId(colId);
  }

  function handleDrop(e: React.DragEvent, targetColId: string) {
    e.preventDefault();
    if (!draggingId) return;

    let sourceColId = '';
    let movedItem: BoardColumn['items'][0] | null = null;

    const newColumns = columns.map((col) => {
      const itemIdx = col.items.findIndex((it) => it.id === draggingId);
      if (itemIdx !== -1) {
        sourceColId = col.id;
        movedItem = col.items[itemIdx];
        return { ...col, items: col.items.filter((_, i) => i !== itemIdx) };
      }
      return col;
    });

    if (sourceColId === targetColId || !movedItem) {
      setDraggingId(null);
      setDragOverColId(null);
      return;
    }

    const finalColumns = newColumns.map((col) => {
      if (col.id === targetColId) {
        return { ...col, items: [...col.items, movedItem!] };
      }
      return col;
    });

    setColumns(finalColumns);
    setDraggingId(null);
    setDragOverColId(null);

    if (block.onCardMoveAction) {
      onAction(block.onCardMoveAction, { cardId: draggingId, newColumnId: targetColId, oldColumnId: sourceColId });
    }
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverColId(null);
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      {block.title && (
        <h2
          style={{
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--font-semibold)',
            color: 'var(--foreground)',
            margin: '0 0 var(--space-4)',
          }}
        >
          {block.title}
        </h2>
      )}

      <div
        style={{
          display: 'flex',
          gap: 'var(--space-4)',
          overflowX: 'auto',
          alignItems: 'flex-start',
          paddingBottom: 'var(--space-2)',
        }}
      >
        {columns.map((col) => {
          const isDragTarget = dragOverColId === col.id;

          return (
            <div
              key={col.id}
              onDragOver={block.draggable ? (e) => handleDragOver(e, col.id) : undefined}
              onDrop={block.draggable ? (e) => handleDrop(e, col.id) : undefined}
              style={{
                minWidth: '260px',
                maxWidth: '300px',
                flex: '0 0 auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
                background: isDragTarget ? 'color-mix(in oklab, var(--primary) 5%, transparent)' : 'var(--muted)',
                borderRadius: 'calc(var(--radius) + 4px)',
                padding: 'var(--space-3)',
                border: `1px solid ${isDragTarget ? 'var(--primary)' : 'var(--border)'}`,
                transition: 'border-color var(--transition-fast), background var(--transition-fast)',
              }}
            >
              {/* Column header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 'var(--space-1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  {col.accentColor && (
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '9999px',
                        background: col.accentColor,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <h3
                    style={{
                      fontSize: 'var(--text-sm)',
                      fontWeight: 'var(--font-semibold)',
                      color: 'var(--foreground)',
                      margin: 0,
                    }}
                  >
                    {col.title}
                  </h3>
                  <span
                    style={{
                      fontSize: 'var(--text-xs)',
                      color: 'var(--muted-foreground)',
                      background: 'var(--border)',
                      borderRadius: '9999px',
                      padding: '1px 6px',
                    }}
                  >
                    {col.items.length}
                    {col.maxItems ? `/${col.maxItems}` : ''}
                  </span>
                </div>
                {col.headerAction && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onAction(col.headerAction!.action, { columnId: col.id })}
                  >
                    {col.headerAction.label}
                  </Button>
                )}
              </div>

              {/* Cards */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-2)',
                  minHeight: '4rem',
                }}
              >
                {col.items.map((item) => (
                  <BoardCard
                    key={item.id}
                    item={item}
                    accentColor={col.accentColor}
                    draggable={block.draggable}
                    onDragStart={block.draggable ? handleDragStart : undefined}
                    onAction={onAction}
                  />
                ))}

                {col.items.length === 0 && (
                  <div
                    style={{
                      padding: 'var(--space-6)',
                      textAlign: 'center',
                      fontSize: 'var(--text-xs)',
                      color: 'var(--muted-foreground)',
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius)',
                    }}
                  >
                    No items
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hidden drag-end target to cancel drag */}
      {block.draggable && draggingId && (
        <div
          onDragEnd={handleDragEnd}
          style={{ position: 'fixed', inset: 0, zIndex: -1 }}
        />
      )}
    </div>
  );
}
