import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import GlassSelect from './GlassSelect.jsx';

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, currentPage]);
  if (currentPage - 1 > 1) pages.add(currentPage - 1);
  if (currentPage + 1 < totalPages) pages.add(currentPage + 1);
  if (currentPage <= 3) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1);
    pages.add(totalPages - 2);
    pages.add(totalPages - 3);
  }

  const sorted = Array.from(pages).sort((a, b) => a - b);
  const result = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push('...');
    }
    result.push(sorted[i]);
  }
  return result;
}

export default function Pagination({
  currentPage,
  totalItems,
  pageSize,
  pageSizeOptions = [20, 30, 60, 100],
  onPageChange,
  onPageSizeChange,
  isDark = true,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);
  const pageItems = buildPageNumbers(currentPage, totalPages);

  const btnBase = isDark
    ? 'border-line bg-surface text-ink hover:border-line-hover'
    : 'border-cream-line bg-white text-cream-ink hover:bg-cream';
  const btnActive = isDark
    ? 'border-ink bg-ink text-canvas font-semibold'
    : 'border-cream-ink bg-cream-ink text-white font-semibold';
  const btnDisabled = 'opacity-40 cursor-not-allowed pointer-events-none';
  const metaText = isDark ? 'text-muted' : 'text-cream-muted';

  return (
    <div className="flex flex-col items-center justify-between gap-4 pt-6 sm:flex-row">
      {/* Range & Page Size */}
      <div className={`flex flex-wrap items-center justify-center gap-3 font-mono text-[11.5px] ${metaText}`}>
        <span>
          Showing{' '}
          <strong className={isDark ? 'text-ink' : 'text-cream-ink'}>
            {startItem.toLocaleString()}–{endItem.toLocaleString()}
          </strong>{' '}
          of{' '}
          <strong className={isDark ? 'text-ink' : 'text-cream-ink'}>
            {totalItems.toLocaleString()}
          </strong>
        </span>

        {onPageSizeChange && (
          <div className="inline-flex items-center gap-1.5">
            <span>Per page</span>
            <GlassSelect
              value={pageSize}
              onChange={(val) => onPageSizeChange(Number(val))}
              ariaLabel="Jobs per page"
              isDark={isDark}
              size="sm"
              menuPlacement="top"
              options={pageSizeOptions.map((size) => ({ value: size, label: String(size) }))}
              className="w-[4.5rem]"
            />
          </div>
        )}
      </div>

      {/* Page Controls */}
      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Previous page"
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${btnBase} ${
              currentPage <= 1 ? btnDisabled : ''
            }`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {pageItems.map((item, idx) =>
            item === '...' ? (
              <span
                key={`ellipsis-${idx}`}
                className={`px-1.5 font-mono text-xs select-none ${metaText}`}
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === currentPage ? 'page' : undefined}
                className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg border px-2 font-mono text-xs transition-colors ${
                  item === currentPage ? btnActive : btnBase
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Next page"
            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${btnBase} ${
              currentPage >= totalPages ? btnDisabled : ''
            }`}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </nav>
      )}
    </div>
  );
}
