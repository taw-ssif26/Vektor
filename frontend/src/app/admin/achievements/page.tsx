'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminAchievementsPage() {
  const { toast } = useApp();
  const [items, setItems] = useState<any[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [points, setPoints] = useState(30);
  const [isHidden, setIsHidden] = useState(true);
  const [trigger, setTrigger] = useState('');

  const load = () => {
    apiFetch('/admin/achievements').then(setItems).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/achievements', {
        method: 'POST',
        body: JSON.stringify({
          code,
          title,
          description: desc,
          category: isHidden ? 'easter_egg' : 'side_quest',
          points: Number(points),
          is_hidden: isHidden,
          secret_trigger: trigger || null,
        }),
      });
      toast('Side quest / Easter egg created!', 'success');
      setCode('');
      setTitle('');
      setDesc('');
      setTrigger('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">
          Side Quests & Backend-Validated Triggers
        </div>
        <h1 className="text-2xl font-bold mt-1">Achievements & Easter Egg Configuration</h1>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-6 space-y-4"
      >
        <h2 className="font-bold text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-emerald-500" /> Create New Quest or Hidden Signal
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="CODE (e.g. CSS_WIZARD)"
            className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
          />
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Badge Title"
            className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          />
          <input
            type="number"
            value={points}
            onChange={(e) => setPoints(Number(e.target.value))}
            placeholder="Points"
            className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
          />
          <input
            type="text"
            value={trigger}
            onChange={(e) => setTrigger(e.target.value)}
            placeholder="Secret trigger string (optional)"
            className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
          />
        </div>
        <input
          type="text"
          required
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Description shown once unlocked..."
          className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
        />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isHidden}
              onChange={(e) => setIsHidden(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Redact details from students until discovered (Easter Egg mode)</span>
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
          >
            Save Achievement
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((a) => (
          <div
            key={a.id}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 space-y-2 text-xs"
          >
            <div className="flex items-center justify-between font-mono">
              <span className="text-emerald-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> {a.code}
              </span>
              <span>
                +{a.points} pts · {a.unlocked_count} unlocked
              </span>
            </div>
            <div className="font-bold text-sm">{a.title}</div>
            <p className="text-zinc-500">{a.description}</p>
            {a.secret_trigger && (
              <div className="font-mono text-[11px] text-amber-400">
                Trigger Key: {a.secret_trigger}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
