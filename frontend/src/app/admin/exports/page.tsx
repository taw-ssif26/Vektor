'use client';

import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiFetch } from '@/lib/api';

const EXPORT_DATASETS = [
  ['students', 'All Provisioned Students', 'Includes student IDs, emails, status, login timestamps, and segment lists.'],
  ['instructors', 'Faculty & Instructors', 'All instructor profiles and authorized segment scopes.'],
  ['segment_registrations', 'Segment Registrations', 'Enrollment status and completion timestamps per segment.'],
  ['tutorial_completion', 'Tutorial Progress & Completion', 'Granular student-by-tutorial completion percentages.'],
  ['submissions', 'Question Submissions & Evaluations', 'Complete submission ledger with versions, scores, and status.'],
  ['contest_results', 'Grand Contest Participants & Rankings', 'Contest standings with tie-break timestamps.'],
  ['leaderboard', 'Official Event Leaderboard', 'Practice, contest, achievement, and manual adjustment breakdown.'],
  ['certificates', 'Issued Certificates Registry', 'Verification codes, recipients, templates, and issuance timestamps.'],
  ['achievements', 'Earned Achievements & Easter Eggs', 'All student side-quest and hidden signal unlocks.'],
];

export default function AdminCsvExportsCenterPage() {
  const [segments, setSegments] = useState<any[]>([]);
  const [segmentId, setSegmentId] = useState<string>('');
  const [onlyNeverLogged, setOnlyNeverLogged] = useState(false);
  const [onlyPending, setOnlyPending] = useState(false);

  useEffect(() => {
    apiFetch('/admin/segments').then(setSegments).catch(() => {});
  }, []);

  const buildHref = (dataset: string) => {
    const p = new URLSearchParams();
    if (segmentId) p.set('segment_id', segmentId);
    if (onlyNeverLogged && dataset === 'students') p.set('only_never_logged_in', 'true');
    if (onlyPending && dataset === 'submissions') p.set('only_pending', 'true');
    const qs = p.toString();
    return `/api/v1/admin/exports/${dataset}.csv${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">
          Formula-Safe UTF-8 Backend CSV Streams
        </div>
        <h1 className="text-2xl font-bold mt-1">CSV Data Export Center</h1>
      </div>

      {/* Filters */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-4 flex flex-wrap items-center gap-4 text-xs">
        <div>
          <span className="font-mono text-zinc-500 mr-2">SEGMENT FILTER:</span>
          <select
            value={segmentId}
            onChange={(e) => setSegmentId(e.target.value)}
            className="px-3 py-1.5 rounded border border-zinc-700 bg-zinc-950"
          >
            <option value="">All Segments</option>
            {segments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyNeverLogged}
            onChange={(e) => setOnlyNeverLogged(e.target.checked)}
            className="accent-emerald-500"
          />
          <span>Students who never logged in</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyPending}
            onChange={(e) => setOnlyPending(e.target.checked)}
            className="accent-emerald-500"
          />
          <span>Pending evaluations only</span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {EXPORT_DATASETS.map(([slug, title, desc]) => (
          <div
            key={slug}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="font-bold text-sm">{title}</div>
              <p className="text-xs text-zinc-500 mt-1">{desc}</p>
            </div>
            <a
              href={buildHref(slug)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Download {slug}.csv
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
