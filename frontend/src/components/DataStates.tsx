'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

/**
 * Shimmering Botanical Skeleton Primitive (`#DAF1DE` in Light Mode / `#163832 -> #235347` in Dark Mode).
 */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-lg ${className}`.trim()}
    />
  );
}

export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={`grid grid-cols-2 lg:grid-cols-${count} gap-4`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-[#D4E6DA] dark:border-[#235347] bg-white/95 dark:bg-[#0B2B26]/90 px-5 py-4 flex items-center gap-4"
        >
          <Skeleton className="w-10 h-10 rounded-lg shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({
  count = 6,
  cols = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
}: {
  count?: number;
  cols?: string;
}) {
  return (
    <div className={`grid ${cols} gap-6`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="monolith-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-20 rounded-md" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="h-6 w-3/4" />
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-5/6" />
          </div>
          <div className="pt-3 border-t border-zinc-200/70 dark:border-[#235347] flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-24 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableRowsSkeleton({
  rows = 6,
  cols = 6,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="border-b border-zinc-200/60 dark:border-[#235347]/60 last:border-b-0">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="px-4 py-3.5">
              {cIdx === 0 ? (
                <Skeleton className="h-4 w-8" />
              ) : cIdx === 1 ? (
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
              ) : (
                <Skeleton className="h-4 w-20" />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function DetailWorkspaceSkeleton() {
  return (
    <div className="space-y-6">
      <div className="monolith-card p-6 sm:p-8 space-y-4">
        <Skeleton className="h-4 w-32 rounded-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 monolith-card p-6 space-y-4">
          <Skeleton className="aspect-video w-full rounded-xl" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-4/5" />
        </div>
        <div className="lg:col-span-5 monolith-card p-6 space-y-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function RoleShellSkeleton() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row tech-grid-bg">
      <aside className="w-full lg:w-64 shrink-0 bg-gradient-to-b from-[#0B2B26] via-[#082320] to-[#051F20] border-b lg:border-b-0 lg:border-r border-[#235347]/80 p-4 space-y-4">
        <div className="h-10 flex items-center justify-between border-b border-[#235347]/70 pb-3">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-6 w-6 rounded-full" />
        </div>
        <div className="hidden lg:flex flex-col gap-2 pt-2">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-lg" />
          ))}
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-8 w-64" />
        </div>
        <StatCardsSkeleton count={4} />
        <CardGridSkeleton count={6} />
      </main>
    </div>
  );
}

/**
 * Reusable Botanical Pagination Bar with First/Prev/Page Numbers/Next/Last,
 * Range Summary (`Showing 1–20 of 142`), and Page-Size Selector.
 */
export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  itemLabel = 'records',
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(total, safePage * pageSize);

  // Build compact visible page window around current page
  const getPageNumbers = () => {
    const pages: number[] = [];
    const windowStart = Math.max(1, safePage - 2);
    const windowEnd = Math.min(totalPages, safePage + 2);
    for (let p = windowStart; p <= windowEnd; p += 1) {
      pages.push(p);
    }
    return pages;
  };

  if (total <= 0) return null;

  const btnBase =
    'inline-flex items-center justify-center min-w-[30px] h-7 px-2 rounded-md border text-xs font-mono transition-colors disabled:opacity-40 disabled:pointer-events-none';
  const btnIdle =
    'border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-[#163832] dark:text-[#DAF1DE] hover:border-[#8EB69B]';
  const btnActive =
    'border-[#235347] dark:border-[#8EB69B] bg-[#235347] dark:bg-[#DAF1DE] text-[#DAF1DE] dark:text-[#051F20] font-bold';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-zinc-200/80 dark:border-[#235347]/80 bg-[#F4FAF6]/80 dark:bg-[#051F20]/55 text-xs">
      <div className="flex flex-wrap items-center gap-3 text-zinc-600 dark:text-[#8EB69B] font-mono text-[11px]">
        <span>
          Showing <strong className="text-[#051F20] dark:text-[#DAF1DE]">{startIdx}</strong>–
          <strong className="text-[#051F20] dark:text-[#DAF1DE]">{endIdx}</strong> of{' '}
          <strong className="text-[#051F20] dark:text-[#DAF1DE]">{total}</strong> {itemLabel}
        </span>

        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span className="text-zinc-500 dark:text-[#8EB69B]/80">Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="h-7 px-2 rounded-md border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-[11px] font-mono text-[#051F20] dark:text-[#DAF1DE] focus:outline-none focus:border-[#8EB69B]"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          title="First Page"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          className={`${btnBase} ${btnIdle}`}
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Previous Page"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className={`${btnBase} ${btnIdle}`}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {getPageNumbers().map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`${btnBase} ${num === safePage ? btnActive : btnIdle}`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          title="Next Page"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className={`${btnBase} ${btnIdle}`}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Last Page"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(totalPages)}
          className={`${btnBase} ${btnIdle}`}
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
