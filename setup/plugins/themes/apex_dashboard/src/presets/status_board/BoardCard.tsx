import React from 'react';
import type { StatusBoardBlock } from '../../schema/presets';
import { Badge } from '../../primitives/Badge';
import { Button } from '../../primitives/Button';

// ── Types ─────────────────────────────────────────────────────────────────────

type BoardColumn = NonNullable<StatusBoardBlock['columns']>[0];
type BoardItem = BoardColumn['items'][0];

export interface BoardCardProps {
  item: BoardItem;
  accentColor?: string;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent, itemId: string) => void;
  onAction: (action: string, payload: unknown) => void;
}

// ── BoardCard ──────────────────────────────────────────────────────────────────

export function BoardCard({ item, accentColor, draggable, onDragStart, onAction }: BoardCardProps): React.JSX.Element {
  const badgeVariantMap: Record<string, 'success' | 'warning' | 'destructive' | 'default'> = {
    success: 'success',
    warning: 'warning',
    danger: 'destructive',
    neutral: 'default',
  };

  return (
    <div
      draggable={draggable}
      onDragStart={draggable && onDragStart ? (e) => onDragStart(e, item.id) : undefined}
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: 'var(--space-3)',
        boxShadow: 'var(--shadow-sm)',
        cursor: draggable ? 'grab' : 'default',
        transition: 'box-shadow var(--transition-fast), transform var(--transition-fast)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
        borderLeft: accentColor ? `3px solid ${accentColor}` : undefined,
      }}
      onMouseEnter={(e) => {
        if (!draggable) return;
        (e.currentTarget as HTMLDivElement).style.boxShadow = 'var(--shadow-md)';
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = 'var(--shadow-sm)';
        (e.currentTarget as HTMLDivElement).style.transform = 'none';
      }}
    >
      {/* Title + badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
        <p style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-medium)', color: 'var(--foreground)', margin: 0, lineHeight: 1.4 }}>
          {item.title}
        </p>
        {item.badge && (
          <Badge variant={badgeVariantMap[item.badge.variant] ?? 'default'} size="sm">
            {item.badge.text}
          </Badge>
        )}
      </div>

      {/* Subtitle */}
      {item.subtitle && (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', margin: 0, lineHeight: 1.4 }}>
          {item.subtitle}
        </p>
      )}

      {/* Amount + avatar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
        {item.amount && (
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: 'var(--foreground)' }}>
            {item.amount}
          </span>
        )}
        {item.avatarText && (
          <span
            style={{
              width: '1.5rem',
              height: '1.5rem',
              borderRadius: '9999px',
              background: 'color-mix(in oklab, var(--primary) 15%, transparent)',
              color: 'var(--primary)',
              fontSize: '0.625rem',
              fontWeight: 'var(--font-bold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {item.avatarText.slice(0, 2).toUpperCase()}
          </span>
        )}
      </div>

      {/* Meta info */}
      {item.meta && Object.keys(item.meta).length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {Object.entries(item.meta).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)' }}>{k}</span>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--foreground)' }}>{v}</span>
            </div>
          ))}
        </div>
      )}

      {/* Card actions */}
      {item.cardActions && item.cardActions.length > 0 && (
        <div style={{ display: 'flex', gap: 'var(--space-1)', marginTop: 'var(--space-1)', flexWrap: 'wrap' }}>
          {item.cardActions.map((action, i) => (
            <Button
              key={i}
              variant={action.variant === 'ghost' ? 'ghost' : 'default'}
              size="sm"
              onClick={() => onAction(action.action, { cardId: item.id, ...item })}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
