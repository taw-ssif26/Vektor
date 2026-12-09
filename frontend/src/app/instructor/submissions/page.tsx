'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, Search } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { PaginationBar, TableRowsSkeleton } from '@/components/DataStates';

export default function InstructorSubmissionsPage() {
  const [filter, setFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (filter) params.set('status_filter', filter);
    if (search.trim()) params.set('search', search.trim());

    apiFetch(`/instructor/submissions?${params.toString()}`)
      .then((res) => {
        if (Array.isArray(res)) {
          setRows(res);
          setTotal(res.length);
        } else {
          setRows(res.items || []);
          setTotal(typeof res.total === 'number' ? res.total : (res.items || []).length);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filter, search, page, pageSize]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Evaluation Suite</div>
          <h1 className="font-display text-2xl font-bold mt-1">
            Student Submissions &amp; Review Queue
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student or question..."
              className="pl-8 pr-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs focus:outline-none focus:border-[#8EB69B]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              ['', 'All'],
              ['pending_manual', 'Pending Manual'],
              ['auto_graded', 'Auto-Graded'],
              ['published', 'Published'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setFilter(val);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                  filter === val
                    ? 'btn-royal text-white border-transparent'
                    : 'border-zinc-300 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-zinc-500 dark:text-[#8EB69B]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="monolith-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-[#235347] font-mono text-zinc-500 dark:text-[#8EB69B] bg-[#F4FAF6] dark:bg-[#051F20]/50 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Question</th>
                <th className="px-4 py-3">Type / Mode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Marks</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-[#235347]/70">
              {loading ? (
                <TableRowsSkeleton rows={6} cols={7} />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    No submissions match your active filter.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-[#F4FAF6]/70 dark:hover:bg-[#163832]/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold">{r.student_name}</div>
                      <div className="font-mono text-[11px] text-zinc-500">{r.student_code}</div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {r.question_title}{' '}
                      <span className="font-mono text-zinc-500">(v{r.version})</span>
                    </td>
                    <td className="px-4 py-3 font-mono uppercase text-zinc-500">
                      {r.question_type} · {r.evaluation_mode}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {r.evaluation_status === 'pending_manual' ? (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <Clock className="w-3.5 h-3.5" /> Needs Review
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-500 dark:text-[#DAF1DE]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {r.evaluation_status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold">
                      {r.marks_awarded} / {r.max_marks}
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-500">
                      {formatDateTime(r.submitted_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/instructor/submissions/${r.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg btn-royal text-white font-semibold"
                      >
                        Inspect &amp; Grade <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && total > 0 && (
          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 20, 50, 100]}
            itemLabel="submissions"
          />
        )}
      </div>
    </div>
  );
}
