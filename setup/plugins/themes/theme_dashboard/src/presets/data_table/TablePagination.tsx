import React from 'react';

export interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  pageSize: number | 'all';
  totalRows: number;
  pageSizeOptions: Array<number | 'all'>;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number | 'all') => void;
}

// ── 5-Window Page Number Generator ───────────────────────────────────────────

/**
 * Generates up to 5 adjacent page number buttons centered on the current page.
 *
 * Algorithm: window = [current - 2, current - 1, current, current + 1, current + 2]
 * Clamped to [1, totalPages] and always produces at most 5 entries.
 *
 * Examples (totalPages=10):
 *   current=1  → [1, 2, 3, 4, 5]
 *   current=5  → [3, 4, 5, 6, 7]
 *   current=10 → [6, 7, 8, 9, 10]
 *   totalPages=3, current=2 → [1, 2, 3]
 */
function getWindowPages(currentPage: number, totalPages: number): number[] {
  if (totalPages <= 0) return [];

  // Ideal window start: center current page with 2 on each side
  let start = currentPage - 2;
  let end = currentPage + 2;

  // Clamp to valid range
  if (start < 1) {
    end = Math.min(end + (1 - start), totalPages);
    start = 1;
  }
  if (end > totalPages) {
    start = Math.max(start - (end - totalPages), 1);
    end = totalPages;
  }

  const pages: number[] = [];
  for (let p = start; p <= end; p++) pages.push(p);
  return pages;
}

// ── TablePagination ───────────────────────────────────────────────────────────

/**
 * [Enhancement-3] Smart 5-window pagination control.
 *
 * Features:
 * - Auto-hides when totalRows <= 10 (no pagination needed for tiny datasets)
 * - Shows up to 5 adjacent page number buttons centered on current page
 * - "All" option in page-size selector renders all rows on one page
 * - First/Prev/Next/Last navigation arrows with disabled states
 */
export function TablePagination({
  currentPage,
  totalPages,
  pageSize,
  totalRows,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
}: TablePaginationProps): React.JSX.Element | null {
  // [Enhancement-3] Auto-hide for small datasets
  if (totalRows <= 10) return null;

  const isAll = pageSize === 'all';
  const effectiveTotalPages = isAll ? 1 : totalPages;
  const effectiveCurrentPage = isAll ? 1 : currentPage;

  const startRow = isAll ? 1 : (currentPage - 1) * (pageSize as number) + 1;
  const endRow = isAll ? totalRows : Math.min(currentPage * (pageSize as number), totalRows);

  const windowPages = isAll ? [1] : getWindowPages(effectiveCurrentPage, effectiveTotalPages);
  const isFirst = effectiveCurrentPage === 1;
  const isLast = effectiveCurrentPage >= effectiveTotalPages;

  // ── Button styles ─────────────────────────────────────────────────────────

  const btnBase: React.CSSProperties = {
    minWidth: '2rem',
    height: '2rem',
    padding: '0 6px',
    borderRadius: 'var(--radius)',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--foreground)',
    fontSize: 'var(--text-sm)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background var(--transition-fast), border-color var(--transition-fast)',
    fontFamily: 'var(--font-sans)',
    flexShrink: 0,
    userSelect: 'none',
  };

  const activeBtnStyle: React.CSSProperties = {
    ...btnBase,
    background: 'var(--primary)',
    color: 'var(--primary-foreground)',
    borderColor: 'var(--primary)',
    fontWeight: 'var(--font-semibold)',
    cursor: 'default',
  };

  const disabledBtnStyle: React.CSSProperties = {
    ...btnBase,
    opacity: 0.35,
    cursor: 'not-allowed',
    pointerEvents: 'none',
  };

  function NavButton({
    label,
    title: titleAttr,
    onClick,
    disabled,
  }: {
    label: string;
    title?: string;
    onClick: () => void;
    disabled: boolean;
  }): React.JSX.Element {
    return (
      <button
        type="button"
        style={disabled ? disabledBtnStyle : btnBase}
        disabled={disabled}
        onClick={onClick}
        aria-label={titleAttr ?? label}
        title={titleAttr}
        onMouseEnter={(e) => { if (!disabled) (e.currentTarget).style.background = 'var(--accent)'; }}
        onMouseLeave={(e) => { if (!disabled) (e.currentTarget).style.background = 'transparent'; }}
      >
        {label}
      </button>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-3)',
        padding: 'var(--space-3) var(--space-4)',
        borderTop: '1px solid var(--border)',
        flexWrap: 'wrap',
      }}
    >
      {/* Left: row count + page-size selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>
          {totalRows === 0
            ? 'No rows'
            : isAll
            ? `All ${totalRows} rows`
            : `${startRow}–${endRow} of ${totalRows}`}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>
            Rows per page:
          </span>
          <select
            value={isAll ? 'all' : String(pageSize)}
            onChange={(e) => {
              const val = e.target.value;
              onPageSizeChange(val === 'all' ? 'all' : Number(val));
            }}
            style={{
              height: '1.75rem',
              fontSize: 'var(--text-xs)',
              padding: '0 var(--space-2)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--input)',
              color: 'var(--foreground)',
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              outline: 'none',
            }}
          >
            {pageSizeOptions.map((opt) => (
              <option key={String(opt)} value={String(opt)}>
                {opt === 'all' ? 'All' : opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: navigation */}
      {!isAll && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {/* First */}
          <NavButton
            label="«"
            title="First page"
            disabled={isFirst}
            onClick={() => onPageChange(1)}
          />
          {/* Previous */}
          <NavButton
            label="‹"
            title="Previous page"
            disabled={isFirst}
            onClick={() => onPageChange(currentPage - 1)}
          />

          {/* 5-window page number buttons */}
          {windowPages.map((p) => (
            <button
              key={p}
              type="button"
              style={p === currentPage ? activeBtnStyle : btnBase}
              onClick={() => p !== currentPage && onPageChange(p)}
              aria-label={`Page ${p}`}
              aria-current={p === currentPage ? 'page' : undefined}
              onMouseEnter={(e) => { if (p !== currentPage) (e.currentTarget).style.background = 'var(--accent)'; }}
              onMouseLeave={(e) => { if (p !== currentPage) (e.currentTarget).style.background = 'transparent'; }}
            >
              {p}
            </button>
          ))}

          {/* Next */}
          <NavButton
            label="›"
            title="Next page"
            disabled={isLast}
            onClick={() => onPageChange(currentPage + 1)}
          />
          {/* Last */}
          <NavButton
            label="»"
            title="Last page"
            disabled={isLast}
            onClick={() => onPageChange(effectiveTotalPages)}
          />
        </div>
      )}
    </div>
  );
}
