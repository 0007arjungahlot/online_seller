import { useMemo, useState, type ReactNode } from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  pageSize?: number;
  getRowId?: (row: T) => string | number;
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  pageSize,
  getRowId,
}: DataTableProps<T>) {
  const [page, setPage] = useState(0);

  const totalPages = pageSize ? Math.max(1, Math.ceil(data.length / pageSize)) : 1;
  const rows = useMemo(() => {
    if (!pageSize) return data;
    const start = page * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, page, pageSize]);

  return (
    <div className="overflow-hidden rounded-[var(--theme-radius)] border border-[var(--theme-border)] font-[var(--theme-font-sans)]">
      <table className="w-full text-sm">
        <thead className="bg-[var(--theme-bg-app)] text-left text-[var(--theme-text-muted)]">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-2 font-medium">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--theme-border)] bg-[var(--theme-bg-card)]">
          {rows.map((row, i) => (
            <tr key={getRowId ? getRowId(row) : i} className="text-[var(--theme-text-primary)]">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-2">
                  {col.render ? col.render(row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {pageSize && totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t border-[var(--theme-border)] px-4 py-2 text-sm text-[var(--theme-text-muted)]">
          <button
            className="disabled:opacity-40"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            Prev
          </button>
          <span>
            {page + 1} / {totalPages}
          </span>
          <button
            className="disabled:opacity-40"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
