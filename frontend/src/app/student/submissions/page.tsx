'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';

export default function StudentSubmissionsHistoryPage() {
  const [rows, setRows] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/student/submissions')
      .then(setRows)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">Evaluation Ledger</div>
        <h1 className="text-2xl font-bold mt-1">Submission History & Marks</h1>
      </div>

      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-zinc-800 font-mono text-zinc-500 bg-zinc-50 dark:bg-[#15151a]">
            <tr>
              <th className="px-4 py-3">QUESTION</th>
              <th className="px-4 py-3">TYPE</th>
              <th className="px-4 py-3">VER</th>
              <th className="px-4 py-3">STATUS</th>
              <th className="px-4 py-3">SCORE</th>
              <th className="px-4 py-3">INSTRUCTOR / ENGINE FEEDBACK</th>
              <th className="px-4 py-3">SUBMITTED</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{r.question_title}</td>
                <td className="px-4 py-3 font-mono uppercase text-zinc-500">{r.question_type}</td>
                <td className="px-4 py-3 font-mono">v{r.version}</td>
                <td className="px-4 py-3 font-mono">
                  {r.results_published ? (
                    <span className="inline-flex items-center gap-1 text-emerald-500">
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
