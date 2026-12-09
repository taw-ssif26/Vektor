'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { CardGridSkeleton } from '@/components/DataStates';

export default function StudentSegmentsListPage() {
  const [segments, setSegments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch('/student/segments')
      .then(setSegments)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">Authorized Curriculum</div>
        <h1 className="text-2xl font-bold mt-1">My Assigned Segments</h1>
      </div>

      {loading ? (
        <CardGridSkeleton count={2} />
      ) : segments.length === 0 ? (
        <div className="monolith-card p-10 text-center text-xs text-zinc-500">
          No segments assigned to your account yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {segments.map((seg) => (
          <div
            key={seg.id}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 uppercase">
                  {seg.registration_status}
                </span>
                <span className="text-zinc-500">
                  {seg.tutorials_completed}/{seg.tutorials_total} Tutorials Completed
                </span>
              </div>
              <h2 className="text-xl font-bold">{seg.name}</h2>
              <p className="text-xs text-zinc-500 leading-relaxed">{seg.description}</p>
              <ul className="space-y-1">
                {(seg.objectives || []).map((o: string, idx: number) => (
                  <li key={idx} className="flex items-center gap-2 text-xs text-zinc-500">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${seg.completion_percent}%` }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500">
                  Instructors: {(seg.instructors || []).join(', ') || 'Faculty'}
                </span>
                <Link
                  href={`/student/segments/${seg.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Enter Segment <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
          ))}
        </div>
      )}
    </div>
  );
}
