'use client';

import React, { useEffect, useState } from 'react';
import { Award, Edit3, Plus, Save, Sparkles, Trash2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminAchievementsPage() {
  const { toast } = useApp();
  const [items, setItems] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('completion_badge');
  const [points, setPoints] = useState(40);
  const [isHidden, setIsHidden] = useState(false);
  const [trigger, setTrigger] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [grantCode, setGrantCode] = useState('');
  const [grantStudentId, setGrantStudentId] = useState('');

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#22345e] bg-zinc-50 dark:bg-[#0f1833] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const load = () => {
    apiFetch('/admin/achievements')
      .then((res) => {
        setItems(res || []);
        if (!grantCode && res?.[0]) setGrantCode(res[0].code);
      })
      .catch(() => {});
    apiFetch('/admin/students')
      .then((res) => {
        const list = res.items || [];
        setStudents(list);
        if (!grantStudentId && list[0]) setGrantStudentId(String(list[0].id));
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setTitle('');
    setDesc('');
    setCategory('completion_badge');
    setPoints(40);
    setIsHidden(false);
    setTrigger('');
    setIsActive(true);
  };

  const startEdit = (a: any) => {
    setEditingId(a.id);
    setCode(a.code || '');
    setTitle(a.title || '');
    setDesc(a.description || '');
    setCategory(a.category || 'completion_badge');
    setPoints(a.points ?? 25);
    setIsHidden(Boolean(a.is_hidden));
    setTrigger(a.secret_trigger || '');
    setIsActive(Boolean(a.is_active));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code,
      title,
      description: desc,
      category,
      icon_name: 'Sparkles',
      points: Number(points),
      is_hidden: isHidden,
      secret_trigger: trigger || null,
      is_active: isActive,
    };
    try {
      if (editingId) {
        await apiFetch(`/admin/achievements/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast('Badge / achievement updated!', 'success');
      } else {
        await apiFetch('/admin/achievements', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Badge / achievement created!', 'success');
      }
      resetForm();
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantCode || !grantStudentId) return;
    try {
      await apiFetch(`/admin/achievements/${encodeURIComponent(grantCode)}/grant`, {
        method: 'POST',
        body: JSON.stringify({ student_id: Number(grantStudentId) }),
      });
      toast(`Granted ${grantCode} to student!`, 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
          Completion Badges, Side Quests &amp; Hidden Triggers
        </div>
        <h1 className="text-2xl font-bold mt-0.5">Badges, Points &amp; Easter Egg Management</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-8 monolith-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              <span>{editingId ? 'Edit Badge / Quest' : 'Create New Badge or Quest'}</span>
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-zinc-500 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CODE (e.g. CSS_MASTER)"
              className={`${inputCls} font-mono`}
            />
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Badge Title"
              className={inputCls}
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              <option value="completion_badge">Completion Badge</option>
              <option value="milestone">Milestone</option>
              <option value="contest">Contest</option>
              <option value="side_quest">Side Quest</option>
              <option value="easter_egg">Easter Egg</option>
            </select>
            <input
              type="number"
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
              placeholder="Bonus Points"
              className={`${inputCls} font-mono`}
            />
          </div>

          <input
            type="text"
            required
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Badge description..."
            className={inputCls}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <input
              type="text"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              placeholder="Optional secret trigger key"
              className={`${inputCls} font-mono`}
            />
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHidden}
                  onChange={(e) => setIsHidden(e.target.checked)}
                  className="accent-emerald-600"
                />
                <span>Hidden until unlocked</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-emerald-600"
                />
                <span>Active</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
            >
              {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{editingId ? 'Save Changes' : 'Create Badge'}</span>
            </button>
          </div>
        </form>

        {/* Manual Grant Card */}
        <form onSubmit={handleGrant} className="lg:col-span-4 monolith-card p-6 space-y-3.5">
          <h2 className="font-bold text-sm flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-500" /> Manually Grant Badge
          </h2>
          <select value={grantCode} onChange={(e) => setGrantCode(e.target.value)} className={inputCls}>
            {items.map((a) => (
              <option key={a.id} value={a.code}>
                {a.title} (+{a.points} pts)
              </option>
            ))}
          </select>
          <select
            value={grantStudentId}
            onChange={(e) => setGrantStudentId(e.target.value)}
            className={inputCls}
          >
            <option value="">— Select Student —</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name} ({s.student_code})
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!students.length}
            className="w-full py-2 rounded-lg btn-royal text-white text-xs font-semibold disabled:opacity-50"
          >
            Grant Badge to Student
          </button>
        </form>
      </div>

      {/* All Badges List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((a) => (
          <div key={a.id} className="monolith-card p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-emerald-600 dark:text-blue-300 font-bold">{a.code}</span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300 font-semibold">
                  +{a.points} PTS
                </span>
              </div>
              <h3 className="font-bold text-sm">{a.title}</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">{a.description}</p>
            </div>
            <div className="pt-3 border-t border-zinc-200 dark:border-[#1c2c52] flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-mono text-[11px]">{a.unlocked_count} unlocked</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startEdit(a)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-[#243660]"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm(`Delete badge ${a.code}?`)) return;
                    await apiFetch(`/admin/achievements/${a.id}`, { method: 'DELETE' });
                    load();
                  }}
                  className="p-1.5 rounded border border-red-500/30 text-red-500"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
