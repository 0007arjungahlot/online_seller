import React, { useState, useMemo } from 'react';
import type { DataTableBlock, TableColumnType } from '../../schema/presets';
import { Badge } from '../../primitives/Badge';
import { Button } from '../../primitives/Button';
import { Modal } from '../../primitives/Modal';
import { DropdownMenu } from '../../primitives/DropdownMenu';
import { Card } from '../../primitives/Card';
import { TablePagination } from './TablePagination';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DataTablePresetProps {
  block: DataTableBlock;
  /** [FIX-3] Applied filter state from an associated FilterBarPreset */
  appliedFilters?: Record<string, unknown>;
  onAction: (action: string, payload: unknown) => void;
}

type SortConfig = { key: string; dir: 'asc' | 'desc' } | null;

// ── Cell Renderers ────────────────────────────────────────────────────────────

function CellValue({
  value,
  colType,
  badgeMap,
  rowActions,
  row,
  onAction,
  onDestructiveRequest,
}: {
  value: unknown;
  colType?: TableColumnType;
  badgeMap?: Record<string, 'success' | 'warning' | 'danger' | 'neutral' | 'info'>;
  rowActions?: DataTableBlock['columns'][0]['rowActions'];
  row: Record<string, unknown>;
  onAction: (action: string, payload: unknown) => void;
  onDestructiveRequest?: (action: string, row: Record<string, unknown>) => void;
}): React.JSX.Element {
  const str = value !== null && value !== undefined ? String(value) : '—';

  switch (colType) {
    case 'badge': {
      const variant = badgeMap?.[str] ?? 'default';
      const variantMap: Record<string, 'success' | 'warning' | 'destructive' | 'default'> = {
        success: 'success',
        warning: 'warning',
        danger:  'destructive',
        neutral: 'default',
        info:    'default',
      };
      return <Badge variant={variantMap[variant] ?? 'default'}>{str}</Badge>;
    }

    case 'avatar_text': {
      const initials = str.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span
            style={{
              width: '1.75rem',
              height: '1.75rem',
              borderRadius: '9999px',
              background: 'color-mix(in oklab, var(--primary) 15%, transparent)',
              color: 'var(--primary)',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--font-semibold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {initials}
          </span>
          <span>{str}</span>
        </div>
      );
    }

    case 'boolean':
      return value ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted-foreground)" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
      );

    case 'currency':
      return <span>{typeof value === 'number' ? `$${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : str}</span>;

    case 'date': {
      const d = value ? new Date(String(value)) : null;
      return <span>{d && !isNaN(d.getTime()) ? d.toLocaleDateString() : str}</span>;
    }

    case 'datetime': {
      const d = value ? new Date(String(value)) : null;
      return <span>{d && !isNaN(d.getTime()) ? d.toLocaleString() : str}</span>;
    }

    case 'actions_dropdown':
      return (
        <DropdownMenu
          items={(rowActions ?? []).map((a) => ({
            label: a.label,
            action: a.action,
            variant: (a.variant as 'default' | 'destructive' | undefined) ?? 'default',
          }))}
          onSelect={(action) => {
            const actionDef = rowActions?.find((a) => a.action === action);
            if (actionDef?.variant === 'destructive' && onDestructiveRequest) {
              onDestructiveRequest(action, row);
            } else {
              onAction(action, row);
            }
          }}
        />
      );

    default:
      return <span>{str}</span>;
  }
}

// ── DataTablePreset ───────────────────────────────────────────────────────────

/**
 * [FIX-1] Reads data from static `block.data` or pre-resolved live data.
 * [FIX-3] Applies `appliedFilters` from associated FilterBarPreset.
 */
export function DataTablePreset({ block, appliedFilters, onAction }: DataTablePresetProps): React.JSX.Element {
  const rawData = (block.data ?? []) as Record<string, unknown>[];

  const pageSizeOptions: Array<number | 'all'> = (block.pagination?.pageSizeOptions ?? [10, 25, 50, 100]) as Array<number | 'all'>;
  const defaultPageSize: number | 'all' = (block.pagination?.defaultPageSize ?? 25) as number | 'all';

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortConfig>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(defaultPageSize);
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [confirmAction, setConfirmAction] = useState<{ action: string; row: Record<string, unknown> } | null>(null);

  // ── Filter + search + sort ─────────────────────────────────────────────────

  const processedData = useMemo(() => {
    let rows = [...rawData];

    // Apply external filter_bar filters (FIX-3)
    if (appliedFilters) {
      for (const [key, filterVal] of Object.entries(appliedFilters)) {
        if (!filterVal || filterVal === '') continue;
        if (key === '__search__') {
          const q = String(filterVal).toLowerCase();
          rows = rows.filter((row) =>
            Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q)),
          );
        } else {
          rows = rows.filter((row) => {
            const cellVal = String(row[key] ?? '').toLowerCase();
            return cellVal.includes(String(filterVal).toLowerCase());
          });
        }
      }
    }

    // Apply internal toolbar search
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter((row) =>
        Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q)),
      );
    }

    // Apply internal toolbar filter dropdowns
    for (const [key, val] of Object.entries(filterValues)) {
      if (!val) continue;
      rows = rows.filter((row) => String(row[key] ?? '') === val);
    }

    // Sort
    if (sort) {
      rows = [...rows].sort((a, b) => {
        const av = a[sort.key];
        const bv = b[sort.key];
        const cmp = String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
        return sort.dir === 'asc' ? cmp : -cmp;
      });
    }

    return rows;
  }, [rawData, search, sort, filterValues, appliedFilters]);

  const isAll = pageSize === 'all';
  const totalPages = isAll ? 1 : Math.max(1, Math.ceil(processedData.length / (pageSize as number)));
  const paginatedData = block.pagination?.enabled !== false
    ? (isAll ? processedData : processedData.slice((page - 1) * (pageSize as number), page * (pageSize as number)))
    : processedData;

  function toggleSort(key: string) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
    setPage(1);
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  const thStyle: React.CSSProperties = {
    padding: 'var(--space-3) var(--space-4)',
    textAlign: 'left',
    fontSize: 'var(--text-xs)',
    fontWeight: 'var(--font-semibold)',
    color: 'var(--muted-foreground)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    whiteSpace: 'nowrap',
    background: 'var(--muted)',
    borderBottom: '1px solid var(--border)',
  };

  const tdStyle: React.CSSProperties = {
    padding: 'var(--space-3) var(--space-4)',
    fontSize: 'var(--text-sm)',
    color: 'var(--foreground)',
    borderBottom: '1px solid var(--border)',
    verticalAlign: 'middle',
  };

  return (
    <>
      <Card style={{ overflow: 'hidden' }}>
        {/* Toolbar */}
        {(block.title || block.toolbar) && (
          <div
            style={{
              padding: 'var(--space-4)',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap', flex: 1 }}>
              {block.title && (
                <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-semibold)', color: 'var(--foreground)', margin: 0, flexShrink: 0 }}>
                  {block.title}
                </h3>
              )}
              {block.toolbar?.showSearch && (
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: '1 1 200px', maxWidth: '320px' }}>
                  <svg
                    style={{ position: 'absolute', left: 'var(--space-2)', color: 'var(--muted-foreground)', pointerEvents: 'none' }}
                    width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    placeholder={block.toolbar.searchPlaceholder ?? 'Search…'}
                    style={{
                      width: '100%',
                      height: '2rem',
                      paddingLeft: 'calc(var(--space-2) * 2 + 14px)',
                      paddingRight: 'var(--space-3)',
                      fontSize: 'var(--text-sm)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)',
                      background: 'var(--input)',
                      color: 'var(--foreground)',
                      outline: 'none',
                      fontFamily: 'var(--font-sans)',
                    }}
                  />
                </div>
              )}
              {block.toolbar?.filters?.map((filter) => (
                <select
                  key={filter.key}
                  value={filterValues[filter.key] ?? ''}
                  onChange={(e) => { setFilterValues((p) => ({ ...p, [filter.key]: e.target.value })); setPage(1); }}
                  style={{
                    height: '2rem',
                    padding: '0 var(--space-2)',
                    fontSize: 'var(--text-sm)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    background: 'var(--input)',
                    color: 'var(--foreground)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-sans)',
                    outline: 'none',
                  }}
                >
                  <option value="">{filter.label}</option>
                  {filter.options?.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              ))}
            </div>
            {block.toolbar?.actions && block.toolbar.actions.length > 0 && (
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexShrink: 0 }}>
                {block.toolbar.actions.map((btn, i) => (
                  <Button
                    key={i}
                    variant={btn.variant === 'primary' ? 'default' : btn.variant as 'secondary' | 'ghost' | 'outline' | 'destructive' | undefined ?? 'default'}
                    size="sm"
                    onClick={() => onAction(btn.action, {})}
                  >
                    {btn.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {block.columns.map((col) => (
                  <th
                    key={col.key}
                    style={{
                      ...thStyle,
                      width: col.width,
                      cursor: col.sortable ? 'pointer' : undefined,
                    }}
                    onClick={col.sortable ? () => toggleSort(col.key) : undefined}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {col.label}
                      {col.sortable && (
                        <span style={{ color: sort?.key === col.key ? 'var(--primary)' : 'var(--border)', fontSize: '0.65rem' }}>
                          {sort?.key === col.key ? (sort.dir === 'asc' ? '▲' : '▼') : '⇅'}
                        </span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginatedData.length === 0 ? (
                <tr>
                  <td
                    colSpan={block.columns.length}
                    style={{ ...tdStyle, textAlign: 'center', padding: 'var(--space-12)', color: 'var(--muted-foreground)' }}
                  >
                    {block.emptyState ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <p style={{ fontWeight: 'var(--font-semibold)', color: 'var(--foreground)', margin: 0 }}>{block.emptyState.title}</p>
                        {block.emptyState.subtitle && <p style={{ margin: 0 }}>{block.emptyState.subtitle}</p>}
                        {block.emptyState.action && (
                          <Button variant="default" size="sm" onClick={() => onAction(block.emptyState!.action!.action, {})}>
                            {block.emptyState.action.label}
                          </Button>
                        )}
                      </div>
                    ) : (
                      'No data'
                    )}
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    style={{ transition: 'background var(--transition-fast)' }}
                    onMouseEnter={(e) => { (e.currentTarget).style.background = 'var(--accent)'; }}
                    onMouseLeave={(e) => { (e.currentTarget).style.background = 'transparent'; }}
                  >
                    {block.columns.map((col) => (
                      <td key={col.key} style={tdStyle}>
                        <CellValue
                          value={row[col.key]}
                          colType={col.type}
                          badgeMap={col.badgeMap}
                          rowActions={col.rowActions}
                          row={row}
                          onAction={onAction}
                          onDestructiveRequest={(action, r) => setConfirmAction({ action, row: r })}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination — auto-hides when totalRows <= 10 via TablePagination itself */}
        {block.pagination?.enabled !== false && (
          <TablePagination
            currentPage={page}
            totalPages={totalPages}
            pageSize={pageSize}
            totalRows={processedData.length}
            pageSizeOptions={pageSizeOptions}
            onPageChange={(p) => setPage(p)}
            onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
          />
        )}
      </Card>

      {/* Destructive action confirmation modal */}
      <Modal
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        title="Confirm Action"
        description="This action is irreversible. Are you sure you want to proceed?"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (confirmAction) {
                  onAction(confirmAction.action, confirmAction.row);
                  setConfirmAction(null);
                }
              }}
            >
              Confirm
            </Button>
          </>
        }
      />
    </>
  );
}
