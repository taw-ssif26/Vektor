'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Shield } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminStaffManagementPage() {
  const { toast } = useApp();
  const [staff, setStaff] = useState<any[]>([]);
  const [segments, setSegments] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'instructor' | 'admin'>('instructor');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('Instructor');
  const [segIds, setSegIds] = useState<number[]>([]);

  const load = () => {
    apiFetch('/admin/staff').then(setStaff).catch(() => {});
    apiFetch('/admin/segments').then(setSegments).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          email,
          role,
          password,
          title,
          segment_ids: segIds,
          can_award_certificates: true,
          can_manage_contests: true,
        }),
      });
      toast(`Created ${role} account`, 'success');
      setShowNew(false);
      setFullName('');
      setEmail('');
      setPassword('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">RBAC & Faculty Scope</div>
          <h1 className="text-2xl font-bold mt-1">Instructors & Administrators</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Staff Account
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
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="faculty@vektor.academy"
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            >
              <option value="instructor">Instructor</option>
              <option value="admin">Administrator</option>
            </select>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 8 chars)"
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Faculty Title"
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
          </div>

          {role === 'instructor' && (
            <div className="flex flex-wrap gap-2">
              {segments.map((s) => {
                const checked = segIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className={`px-3 py-1 rounded border text-xs cursor-pointer ${
                      checked ? 'border-emerald-500 text-emerald-400' : 'border-zinc-700 text-zinc-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSegIds((prev) =>
                          checked ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                        )
                      }
                      className="hidden"
                    />
                    {s.name}
                  </label>
                );
              })}
            </div>
          )}

          <button type="submit" className="px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold">
            Create Staff Account
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {staff.map((u) => (
          <div
            key={u.id}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-mono uppercase text-emerald-500">
                <Shield className="w-3.5 h-3.5" /> {u.role}
              </span>
              <span className="font-mono text-xs text-zinc-500">{u.status}</span>
            </div>
            <div>
              <div className="font-bold text-base">{u.full_name}</div>
              <div className="text-xs font-mono text-zinc-500">{u.email}</div>
              {u.title && <div className="text-xs text-zinc-400 mt-1">{u.title}</div>}
            </div>
            {u.assigned_segments?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {u.assigned_segments.map((s: any) => (
                  <span key={s.id} className="px-2 py-0.5 rounded bg-zinc-800 text-[11px] font-mono">
                    {s.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
