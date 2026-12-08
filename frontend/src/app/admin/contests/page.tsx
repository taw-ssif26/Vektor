'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Plus, Trophy } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminContestsPage() {
  const { toast } = useApp();
  const [contests, setContests] = useState<any[]>([]);
  const [qContestId, setQContestId] = useState<number | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qType, setQType] = useState('textbox');
  const [qMarks, setQMarks] = useState(25);
  const [qAccepted, setQAccepted] = useState('');

  const load = () => {
    apiFetch('/admin/contests').then(setContests).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const updateContestState = async (c: any, patch: Record<string, any>) => {
    try {
      await apiFetch(`/admin/contests/${c.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: c.title,
          subtitle: c.subtitle,
          description: c.description,
          instructions: c.instructions,
          rules: c.rules,
          is_grand_contest: c.is_grand_contest,
          status: c.status,
          eligibility_mode: c.eligibility_mode,
          eligible_segment_ids: c.eligible_segment_ids,
          start_at: c.start_at,
          end_at: c.end_at,
          duration_minutes: c.duration_minutes,
          allow_late_submissions: c.allow_late_submissions,
          results_published: c.results_published,
          leaderboard_visible: c.leaderboard_visible,
          ...patch,
        }),
      });
      toast('Contest operational state updated!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleAddContestProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qContestId) return;
    try {
      await apiFetch('/instructor/questions', {
        method: 'POST',
        body: JSON.stringify({
          contest_id: qContestId,
          title: qTitle,
          prompt_markdown: qPrompt,
          question_type: qType,
          marks: Number(qMarks),
          evaluation_mode: qType === 'descriptive' ? 'manual' : 'auto',
          config:
            qType === 'textbox'
              ? { accepted_answers: qAccepted.split('|').map((s) => s.trim()) }
              : {},
        }),
      });
      toast('Contest problem added!', 'success');
      setQTitle('');
      setQPrompt('');
      setQContestId(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-amber-500">Grand Contest Operations</div>
        <h1 className="text-2xl font-bold mt-1">Contest Control, Deadlines & Result Publication</h1>
      </div>

      {contests.map((c) => (
        <div
          key={c.id}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 uppercase">
                <Trophy className="w-3.5 h-3.5" /> {c.status} · {c.participants_count} Active Participants
              </span>
              <h2 className="text-xl font-bold mt-0.5">{c.title}</h2>
              <div className="text-xs font-mono text-zinc-500 mt-0.5">
                {formatDateTime(c.start_at)} → {formatDateTime(c.end_at)} ({c.duration_minutes}m)
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/student/contests/${c.id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-zinc-700 text-xs font-mono"
              >
                <Eye className="w-3.5 h-3.5" /> Preview Arena
              </Link>
              {['active', 'paused', 'ended'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => updateContestState(c, { status: st })}
                  className={`px-3 py-1.5 rounded text-xs font-mono uppercase border ${
                    c.status === st
                      ? 'bg-amber-500 text-zinc-950 border-amber-500 font-bold'
                      : 'border-zinc-700 text-zinc-400'
                  }`}
                >
                  {st}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  updateContestState(c, { results_published: !c.results_published })
                }
                className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold"
              >
                {c.results_published ? 'Unpublish Results' : 'Publish Official Results'}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-mono uppercase text-zinc-500">
                Contest Problems ({c.questions?.length || 0})
              </div>
              <button
                type="button"
                onClick={() => setQContestId(qContestId === c.id ? null : c.id)}
                className="inline-flex items-center gap-1 text-xs font-mono text-emerald-500 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add Problem
              </button>
            </div>

            {c.questions?.map((q: any, idx: number) => (
              <div
                key={q.id}
                className="p-3 rounded border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs"
              >
                <span>
                  <strong className="font-mono text-amber-400 mr-2">P{idx + 1}</strong>
                  {q.title}
                </span>
                <span className="font-mono text-zinc-500">
                  {q.question_type} · {q.marks} pts · {q.evaluation_mode}
                </span>
              </div>
            ))}
          </div>

          {qContestId === c.id && (
            <form
              onSubmit={handleAddContestProblem}
              className="p-4 rounded border border-emerald-500/40 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  placeholder="Problem title"
                  className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
                />
                <select
                  value={qType}
                  onChange={(e) => setQType(e.target.value)}
                  className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
                >
                  <option value="textbox">Short Answer</option>
                  <option value="descriptive">Descriptive Architecture Task</option>
                </select>
                <input
                  type="number"
                  value={qMarks}
                  onChange={(e) => setQMarks(Number(e.target.value))}
                  className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
                />
              </div>
              <textarea
                rows={2}
                required
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder="Problem specification..."
                className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
              />
              {qType === 'textbox' && (
                <input
                  type="text"
                  required
                  value={qAccepted}
                  onChange={(e) => setQAccepted(e.target.value)}
                  placeholder="Accepted answers (pipe-separated)"
                  className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
                />
              )}
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold"
              >
                Save Contest Problem
              </button>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}
