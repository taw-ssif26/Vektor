'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';

export default function InstructorSubmissionsPage() {
  const [filter, setFilter] = useState<string>('');
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    const q = filter ? `?status_filter=${filter}` : '';
    apiFetch(`/instructor/submissions${q}`)
      .then(setRows)
      .catch(() => {});
  }, [filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Evaluation Suite</div>
          <h1 className="text-2xl font-bold mt-1">Student Submissions & Review Queue</h1>
        </div>
        <div className="flex gap-2">
          {[
            ['', 'All'],
            ['pending_manual', 'Pending Manual'],
            ['auto_graded', 'Auto-Graded'],
            ['published', 'Published'],
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`px-3 py-1.5 rounded text-xs font-mono border ${
                filter === val
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-zinc-800 font-mono text-zinc-500 bg-zinc-50 dark:bg-[#15151a]">
            <tr>
              <th className="px-4 py-3">STUDENT</th>
              <th className="px-4 py-3">QUESTION</th>
              <th className="px-4 py-3">TYPE / MODE</th>
              <th className="px-4 py-3">STATUS</th>
              <th className="px-4 py-3">MARKS</th>
              <th className="px-4 py-3">SUBMITTED</th>
              <th className="px-4 py-3 text-right">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{r.student_name}</div>
                  <div className="font-mono text-[11px] text-zinc-500">{r.student_code}</div>
                </td>
                <td className="px-4 py-3 font-medium">
                  {r.question_title} <span className="font-mono text-zinc-500">(v{r.version})</span>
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
                    <span className="inline-flex items-center gap-1 text-emerald-500">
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
                    className="inline-flex items-center gap-1 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                  >
                    Inspect & Grade <ArrowRight className="w-3 h-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
