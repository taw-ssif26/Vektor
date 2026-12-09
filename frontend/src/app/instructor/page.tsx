'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Layers, UserCheck } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { StatCardsSkeleton } from '@/components/DataStates';

export default function InstructorDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch('/instructor/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Faculty Workspace</div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">Instructor Curriculum & Grading</h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/instructor/tutorials"
            className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            + Manage Tutorials & Questions
          </Link>
        </div>
      </div>

      {loading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['Assigned Segments', m.assigned_segments ?? 0],
            ['Tutorials Total', m.tutorials_total ?? 0],
            ['Published Modules', m.tutorials_published ?? 0],
            ['Segment Enrollments', m.enrolled_registrations ?? 0],
            ['Pending Evaluations', m.pending_evaluations ?? 0],
          ].map(([lbl, val]) => (
            <div
              key={String(lbl)}
              className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26]"
            >
              <div className="text-[11px] font-mono uppercase text-zinc-500">{lbl}</div>
              <div className="text-2xl font-bold font-mono mt-1">{val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-5 space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-500" /> Authorized Segments
          </h2>
          <div className="space-y-2.5">
            {(data?.segments || []).map((s: any) => (
              <div
                key={s.id}
                className="p-3.5 rounded border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-sm">{s.name}</div>
                  <div className="text-zinc-500 font-mono mt-0.5">
                    {s.tutorials_count} tutorials · {s.students_count} students
                  </div>
                </div>
                <Link
                  href={`/instructor/tutorials?segment_id=${s.id}`}
                  className="text-emerald-500 font-mono hover:underline"
                >
                  Open →
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-500" /> Manual & Hybrid Evaluation Queue
            </h2>
            <Link
              href="/instructor/submissions"
              className="text-xs font-mono text-emerald-500 hover:underline"
            >
              Full Queue →
            </Link>
          </div>

          {(data?.pending_queue || []).length === 0 ? (
            <p className="text-xs text-zinc-500 py-4">All student submissions are up to date.</p>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
              {data.pending_queue.map((item: any) => (
                <div
                  key={item.submission_id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold">{item.question_title}</div>
                    <div className="text-zinc-500 font-mono">
                      {item.student_name} · {item.question_type} · {formatDateTime(item.submitted_at)}
                    </div>
                  </div>
                  <Link
                    href={`/instructor/submissions/${item.submission_id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold"
                  >
                    Grade ({item.max_marks}p) <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
