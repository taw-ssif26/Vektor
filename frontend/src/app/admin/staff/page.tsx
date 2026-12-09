'use client';

import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { PaginationBar, TableRowsSkeleton } from '@/components/DataStates';

export default function AdminStaffManagementPage() {
  const { toast } = useApp();
  const [staff, setStaff] = useState<any[]>([]);
  const [segments, setSegments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [showCreate, setShowCreate] = useState(false);
  const [editingStaff, setEditingStaff] = useState<any>(null);
  const [resetPw, setResetPw] = useState('');

  // Create fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'instructor' | 'admin'>('instructor');
  const [password, setPassword] = useState('');
  const [title, setTitle] = useState('Instructor');
  const [specialization, setSpecialization] = useState('');
  const [segIds, setSegIds] = useState<number[]>([]);

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const load = () => {
    setLoading(true);
    apiFetch('/admin/staff')
      .then(setStaff)
      .catch(() => {})
      .finally(() => setLoading(false));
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
          specialization,
          segment_ids: segIds,
          can_award_certificates: true,
          can_manage_contests: true,
        }),
      });
      toast(`Created ${role} account`, 'success');
      setShowCreate(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setSegIds([]);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    try {
      await apiFetch(`/admin/staff/${editingStaff.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: editingStaff.full_name,
          email: editingStaff.email,
          role: editingStaff.role,
          title: editingStaff.title || '',
          specialization: editingStaff.specialization || '',
          status: editingStaff.status,
          segment_ids: editingStaff.segment_ids || [],
          can_award_certificates: Boolean(editingStaff.can_award_certificates),
          can_manage_contests: Boolean(editingStaff.can_manage_contests),
          password: resetPw || null,
        }),
      });
      toast('Staff account updated!', 'success');
      setEditingStaff(null);
      setResetPw('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (u: any) => {
    if (!confirm(`Delete staff account ${u.full_name} (${u.email})?`)) return;
    try {
      await apiFetch(`/admin/staff/${u.id}`, { method: 'DELETE' });
      toast('Staff account deleted.', 'info');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
            RBAC &amp; Faculty Scope
          </div>
          <h1 className="text-2xl font-bold mt-0.5">Instructors &amp; Administrators</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Staff Account
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="monolith-card p-6 space-y-4">
          <h2 className="font-bold text-sm">Create Instructor or Administrator</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className={inputCls}
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="instructor@codesphere.org"
              className={inputCls}
            />
            <select value={role} onChange={(e) => setRole(e.target.value as any)} className={inputCls}>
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
              className={inputCls}
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g. Head Instructor)"
              className={inputCls}
            />
            <input
              type="text"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder="Specialization"
              className={inputCls}
            />
          </div>

          {role === 'instructor' && segments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {segments.map((s) => {
                const checked = segIds.includes(s.id);
                return (
                  <label
                    key={s.id}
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
                        setSegIds((prev) =>
                          e.target.checked ? [...prev, s.id] : prev.filter((x) => x !== s.id)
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

          <div className="flex justify-end">
            <button type="submit" className="px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold">
              Create Account
            </button>
          </div>
        </form>
      )}

      {editingStaff && (
        <form onSubmit={handleSaveEdit} className="monolith-card p-6 space-y-4 border-emerald-500">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">Edit Staff Account — {editingStaff.full_name}</h2>
            <button
              type="button"
              onClick={() => setEditingStaff(null)}
              className="text-xs text-zinc-500 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={editingStaff.full_name || ''}
              onChange={(e) => setEditingStaff({ ...editingStaff, full_name: e.target.value })}
              placeholder="Full Name"
              className={inputCls}
            />
            <input
              type="email"
              value={editingStaff.email || ''}
              onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
              placeholder="Email"
              className={inputCls}
            />
            <select
              value={editingStaff.role}
              onChange={(e) => setEditingStaff({ ...editingStaff, role: e.target.value })}
              className={inputCls}
            >
              <option value="instructor">Instructor</option>
              <option value="admin">Administrator</option>
            </select>
            <input
              type="text"
              value={editingStaff.title || ''}
              onChange={(e) => setEditingStaff({ ...editingStaff, title: e.target.value })}
              placeholder="Title"
              className={inputCls}
            />
            <select
              value={editingStaff.status || 'active'}
              onChange={(e) => setEditingStaff({ ...editingStaff, status: e.target.value })}
              className={inputCls}
            >
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
            <input
              type="password"
              value={resetPw}
              onChange={(e) => setResetPw(e.target.value)}
              placeholder="New password (leave blank to keep)"
              className={inputCls}
            />
          </div>

          {editingStaff.role === 'instructor' && segments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {segments.map((s) => {
                const cur: number[] = editingStaff.segment_ids || [];
                const checked = cur.includes(s.id);
                return (
                  <label
                    key={s.id}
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
                        setEditingStaff({
                          ...editingStaff,
                          segment_ids: e.target.checked
                            ? [...cur, s.id]
                            : cur.filter((x) => x !== s.id),
                        })
                      }
                      className="hidden"
                    />
                    {s.name}
                  </label>
                );
              })}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" /> Save Changes
            </button>
          </div>
        </form>
      )}

      {(() => {
        const filtered = search.trim()
          ? staff.filter((u) => {
              const q = search.trim().toLowerCase();
              return (
                String(u.full_name || '').toLowerCase().includes(q) ||
                String(u.email || '').toLowerCase().includes(q) ||
                String(u.role || '').toLowerCase().includes(q) ||
                String(u.title || '').toLowerCase().includes(q)
              );
            })
          : staff;
        const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

        return (
          <div className="monolith-card overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-[#235347] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">Staff Directory ({filtered.length})</span>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter name, email, role..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs focus:outline-none focus:border-[#8EB69B]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-[#0B2B26] text-zinc-500 font-mono uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Name &amp; Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Title &amp; Segments</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-[#235347]">
                  {loading ? (
                    <TableRowsSkeleton rows={5} cols={5} />
                  ) : paged.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-zinc-500">
                        No staff members match your search.
                      </td>
                    </tr>
                  ) : (
                    paged.map((u) => (
                      <tr key={u.id} className="hover:bg-[#F4FAF6]/70 dark:hover:bg-[#163832]/40 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-semibold">{u.full_name}</div>
                          <div className="text-[11px] font-mono text-zinc-500">{u.email}</div>
                        </td>
                        <td className="px-4 py-3 uppercase font-mono text-[11px] font-bold">{u.role}</td>
                        <td className="px-4 py-3 text-zinc-500">
                          {u.title || '—'}
                          {u.assigned_segments?.length > 0 && (
                            <div className="text-[11px] font-mono">
                              Segments: {u.assigned_segments.map((sg: any) => sg.name).join(', ')}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-[#DAF1DE] text-[11px] font-semibold">
                            {u.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingStaff({
                                ...u,
                                segment_ids: (u.assigned_segments || []).map((sg: any) => sg.id),
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-[#235347]"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-500/30 text-red-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {!loading && filtered.length > 0 && (
              <PaginationBar
                page={page}
                pageSize={pageSize}
                total={filtered.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[10, 15, 30, 50]}
                itemLabel="staff"
              />
            )}
          </div>
        );
      })()}
    </div>
  );
}
