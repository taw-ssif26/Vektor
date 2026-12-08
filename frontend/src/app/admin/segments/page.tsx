'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Edit3, Eye, Plus, Save, Trash2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminSegmentsAndPreviewPage() {
  const { toast } = useApp();
  const [segments, setSegments] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [previewData, setPreviewData] = useState<any>(null);
  const [editingSeg, setEditingSeg] = useState<any>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [accent, setAccent] = useState('#235347');
  const [status, setStatus] = useState('active');
  const [visibility, setVisibility] = useState('public');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [instIds, setInstIds] = useState<number[]>([]);

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const load = () => {
    apiFetch('/admin/segments').then(setSegments).catch(() => {});
    apiFetch('/admin/staff')
      .then((s) => setStaff((s || []).filter((x: any) => x.role === 'instructor')))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingSeg(null);
    setShowCreate(false);
    setName('');
    setDescription('');
    setObjectivesText('');
    setAccent('#235347');
    setStatus('active');
    setVisibility('public');
    setDisplayOrder(0);
    setInstIds([]);
  };

  const startEdit = (seg: any) => {
    setEditingSeg(seg);
    setShowCreate(true);
    setName(seg.name || '');
    setDescription(seg.description || '');
    setObjectivesText((seg.objectives || []).join('\n'));
    setAccent(seg.accent_color || '#235347');
    setStatus(seg.status || 'active');
    setVisibility(seg.visibility || 'public');
    setDisplayOrder(seg.display_order || 0);
    setInstIds(seg.instructor_ids || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      description,
      accent_color: accent,
      objectives: objectivesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      status,
      visibility,
      display_order: Number(displayOrder),
      instructor_ids: instIds,
    };

    try {
      if (editingSeg) {
        await apiFetch(`/admin/segments/${editingSeg.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast('Segment updated!', 'success');
      } else {
        await apiFetch('/admin/segments', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Segment created!', 'success');
      }
      resetForm();
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this segment and all tutorials inside it?')) return;
    try {
      await apiFetch(`/admin/segments/${id}`, { method: 'DELETE' });
      toast('Segment deleted.', 'info');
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
            Learning Tracks &amp; Safe Student Preview
          </div>
          <h1 className="text-2xl font-bold mt-0.5">Learning Segments</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> New Segment
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleSubmit} className="monolith-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">
              {editingSeg ? `Edit Segment: ${editingSeg.name}` : 'Create Learning Segment'}
            </h2>
            <button type="button" onClick={resetForm} className="text-xs text-zinc-500 flex items-center gap-1">
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Segment Name (e.g. HTML Fundamentals)"
              className={`sm:col-span-2 ${inputCls}`}
            />
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <input
              type="text"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              placeholder="#235347"
              className={`${inputCls} font-mono`}
            />
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Segment description..."
            className={inputCls}
          />

          <textarea
            rows={3}
            value={objectivesText}
            onChange={(e) => setObjectivesText(e.target.value)}
            placeholder="Learning objectives (one per line)..."
            className={inputCls}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Display Order</label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Visibility</label>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className={inputCls}>
                <option value="public">Public on Landing Page</option>
                <option value="enrolled_only">Enrolled Students Only</option>
              </select>
            </div>
          </div>

          {staff.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-zinc-500">Assigned Instructors</div>
              <div className="flex flex-wrap gap-2">
                {staff.map((inst) => {
                  const checked = instIds.includes(inst.id);
                  return (
                    <label
                      key={inst.id}
                      className={`px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        checked
                          ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-blue-300 font-semibold'
                          : 'border-zinc-200 dark:border-[#235347] text-zinc-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setInstIds((prev) =>
                            e.target.checked ? [...prev, inst.id] : prev.filter((x) => x !== inst.id)
                          )
                        }
                        className="hidden"
                      />
                      {inst.full_name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" /> {editingSeg ? 'Save Changes' : 'Create Segment'}
            </button>
          </div>
        </form>
      )}

      {segments.length === 0 ? (
        <div className="monolith-card p-8 text-center text-xs text-zinc-500">
          No segments created yet. Click <strong>New Segment</strong> to create your first learning track.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {segments.map((s) => (
            <div key={s.id} className="monolith-card p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-blue-300 text-[11px] font-semibold uppercase">
                    {s.status}
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    {s.tutorials_count} tutorials · {s.enrolled_count} students
                  </span>
                </div>
                <h3 className="text-lg font-bold">{s.name}</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">{s.description}</p>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-[#235347] flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => openStudentPreview(s.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-[#235347] hover:border-emerald-500"
                >
                  <Eye className="w-3.5 h-3.5" /> Student Preview
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(s)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-[#235347] hover:border-emerald-500"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s.id)}
                    className="p-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewData && (
        <div className="monolith-card p-6 space-y-4 border-emerald-500">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">
              Safe Student-View Diagnostics — {previewData.segment?.name}
            </h2>
            <button
              type="button"
              onClick={() => setPreviewData(null)}
              className="text-xs text-zinc-500 hover:text-white"
            >
              Close
            </button>
          </div>
          {previewData.diagnostics?.length > 0 && (
            <div className="space-y-1.5">
              {previewData.diagnostics.map((d: string, i: number) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-300 bg-amber-500/10 px-3 py-2 rounded-lg"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{d}</span>
                </div>
              ))}
            </div>
          )}
          <div className="text-xs text-zinc-500">
            Published Tutorials Visible to Enrolled Students: {previewData.visible_tutorials?.length || 0}
          </div>
        </div>
      )}
    </div>
  );
}
