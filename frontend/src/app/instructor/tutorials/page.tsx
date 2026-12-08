'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Edit3, Eye, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function InstructorTutorialsListPage() {
  const { toast } = useApp();
  const [segments, setSegments] = useState<any[]>([]);
  const [tutorials, setTutorials] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);

  const [segId, setSegId] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState('published');
  const [minutes, setMinutes] = useState(35);

  const load = () => {
    apiFetch('/instructor/dashboard')
      .then((res) => {
        setSegments(res.segments || []);
        if (!segId && res.segments?.[0]) setSegId(res.segments[0].id);
      })
      .catch(() => {});
    apiFetch('/instructor/tutorials')
      .then(setTutorials)
      .catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/instructor/tutorials', {
        method: 'POST',
        body: JSON.stringify({
          segment_id: Number(segId),
          title,
          summary,
          status,
          estimated_minutes: Number(minutes),
        }),
      });
      toast('Tutorial module created!', 'success');
      setShowNew(false);
      setTitle('');
      setSummary('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this tutorial and its attached questions?')) return;
    try {
      await apiFetch(`/instructor/tutorials/${id}`, { method: 'DELETE' });
      toast('Tutorial deleted', 'info');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Curriculum Builder</div>
          <h1 className="text-2xl font-bold mt-1">Tutorials, Videos, Resources & Questions</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> New Tutorial
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-emerald-500/40 bg-white dark:bg-[#131026] p-5 space-y-4"
        >
          <h2 className="font-bold text-sm">Create Tutorial Module</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Segment</label>
              <select
                value={segId}
                onChange={(e) => setSegId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              >
                {segments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Estimated Minutes</label>
              <input
                type="number"
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="02. Responsive Flexbox & Custom Properties"
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Summary</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
          >
            Create & Configure
          </button>
        </form>
      )}

      <div className="space-y-3">
        {tutorials.map((t) => (
          <div
            key={t.id}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-emerald-500">{t.segment_name}</span>
                <span>·</span>
                <span
                  className={`px-2 py-0.5 rounded uppercase ${
                    t.status === 'published'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {t.status}
                </span>
              </div>
              <h3 className="font-bold text-base">{t.title}</h3>
              <div className="text-xs font-mono text-zinc-500">
                {t.videos_count} Videos · {t.resources_count} Resources · {t.questions_count} Questions
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/student/tutorials/${t.id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 text-xs"
              >
                <Eye className="w-3.5 h-3.5" /> Student View
              </Link>
              <Link
                href={`/instructor/tutorials/${t.id}`}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                <Edit3 className="w-3.5 h-3.5" /> Studio Editor
              </Link>
              <button
                type="button"
                onClick={() => handleDelete(t.id)}
                className="p-1.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-500 hover:text-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
