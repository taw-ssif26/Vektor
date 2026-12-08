'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Eye, Plus } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminSegmentsAndPreviewPage() {
  const { toast } = useApp();
  const [segments, setSegments] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [previewData, setPreviewData] = useState<any>(null);
  const [showNew, setShowNew] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [accent, setAccent] = useState('#10b981');
  const [instIds, setInstIds] = useState<number[]>([]);

  const load = () => {
    apiFetch('/admin/segments').then(setSegments).catch(() => {});
    apiFetch('/admin/staff')
      .then((s) => setStaff((s || []).filter((x: any) => x.role === 'instructor')))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/segments', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description,
          accent_color: accent,
          objectives: [],
          status: 'active',
          visibility: 'public',
          instructor_ids: instIds,
        }),
      });
      toast('Segment created!', 'success');
      setShowNew(false);
      setName('');
      setDescription('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const openStudentPreview = async (segId: number) => {
    const res = await apiFetch(`/admin/preview/segments/${segId}`);
    setPreviewData(res);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">
            Learning Tracks & Safe Student Preview
          </div>
          <h1 className="text-2xl font-bold mt-1">Segment Management</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Create Segment
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-emerald-500/40 bg-white dark:bg-[#131026] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Segment Name"
              className="sm:col-span-2 px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
            <input
              type="text"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              placeholder="#10b981"
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
            />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Segment description..."
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          />
          <div className="flex flex-wrap gap-2">
            {staff.map((inst) => {
              const checked = instIds.includes(inst.id);
              return (
                <label
                  key={inst.id}
                  className={`px-3 py-1 rounded border text-xs cursor-pointer ${
                    checked ? 'border-emerald-500 text-emerald-400' : 'border-zinc-700 text-zinc-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setInstIds((prev) =>
                        checked ? prev.filter((x) => x !== inst.id) : [...prev, inst.id]
                      )
                    }
                    className="hidden"
                  />
                  {inst.full_name}
                </label>
              );
            })}
          </div>
          <button type="submit" className="px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold">
            Save Segment
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {segments.map((s) => (
          <div
            key={s.id}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="uppercase text-emerald-500">{s.status}</span>
                <span className="text-zinc-500">{s.students_count} Students</span>
              </div>
              <h3 className="font-bold text-base">{s.name}</h3>
              <p className="text-xs text-zinc-500">{s.description}</p>
              <div className="text-xs text-zinc-500 font-mono">
                Instructors: {s.instructors?.map((i: any) => i.full_name).join(', ') || 'None'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => openStudentPreview(s.id)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-emerald-500/40 text-emerald-500 text-xs font-mono hover:bg-emerald-500/10"
            >
              <Eye className="w-3.5 h-3.5" /> Safe Student Preview
            </button>
          </div>
        ))}
      </div>

      {/* Safe Student Preview Diagnostic Panel */}
      {previewData && (
        <div className="rounded-xl border border-emerald-500/40 bg-zinc-950 text-zinc-100 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-emerald-400">
                SAFE STUDENT PREVIEW (ZERO STUDENT IMPERSONATION)
              </div>
              <h2 className="text-lg font-bold">{previewData.segment.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => setPreviewData(null)}
              className="text-xs font-mono text-zinc-400 hover:text-white"
            >
              Close Preview ✕
            </button>
          </div>

          {previewData.diagnostics?.length > 0 && (
            <div className="p-3 rounded border border-amber-500/40 bg-amber-500/10 text-amber-300 text-xs space-y-1">
              {previewData.diagnostics.map((d: string, i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {d}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2.5 text-xs">
            <div className="font-mono text-zinc-400">
              VISIBLE PUBLISHED TUTORIALS ({previewData.visible_tutorials?.length || 0})
            </div>
            {previewData.visible_tutorials?.map((t: any) => (
              <div key={t.id} className="p-3 rounded border border-zinc-800 bg-zinc-900/70">
                <div className="font-semibold">{t.title}</div>
                <div className="text-zinc-400 font-mono mt-1">
                  Videos: {t.videos.length} | Resources: {t.resources.length} | Questions:{' '}
                  {t.questions.length}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
