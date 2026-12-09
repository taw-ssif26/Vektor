'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Search } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { PaginationBar, TableRowsSkeleton } from '@/components/DataStates';

export default function StudentSubmissionsHistoryPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (search.trim()) params.set('search', search.trim());

    apiFetch(`/student/submissions?${params.toString()}`)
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
  }, [search, page, pageSize]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Evaluation Ledger</div>
          <h1 className="font-display text-2xl font-bold mt-1">Submission History &amp; Marks</h1>
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search question or format..."
            className="w-full pl-8 pr-3.5 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs focus:outline-none focus:border-[#8EB69B]"
          />
        </div>
      </div>

      <div className="monolith-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-[#235347] font-mono text-zinc-500 dark:text-[#8EB69B] bg-[#F4FAF6] dark:bg-[#051F20]/50 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Question</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Ver</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Instructor / Engine Feedback</th>
                <th className="px-4 py-3">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-[#235347]/70">
              {loading ? (
                <TableRowsSkeleton rows={6} cols={7} />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                    {search
                      ? 'No submissions match your search.'
                      : 'No submissions recorded yet. Solve tutorial assessments or contest problems to track your history.'}
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-[#F4FAF6]/70 dark:hover:bg-[#163832]/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-semibold">{r.question_title}</td>
                    <td className="px-4 py-3 font-mono uppercase text-zinc-500">
                      {r.question_type}
                    </td>
                    <td className="px-4 py-3 font-mono">v{r.version}</td>
                    <td className="px-4 py-3 font-mono">
                      {r.results_published ? (
                        <span className="inline-flex items-center gap-1 text-emerald-500 dark:text-[#DAF1DE]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <Clock className="w-3.5 h-3.5" /> {r.evaluation_status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold">
                      {r.marks_awarded !== null ? `${r.marks_awarded} / ${r.max_marks}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 max-w-xs truncate" title={r.feedback}>
                      {r.feedback}
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-500">
                      {formatDateTime(r.submitted_at)}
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
            pageSizeOptions={[10, 15, 30, 50]}
            itemLabel="submissions"
          />
        )}
      </div>
    </div>
  );
}
