'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { PaginationBar, TableRowsSkeleton } from '@/components/DataStates';

export default function AdminStudentsManagementPage() {
  const { toast } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<any[]>([]);
  const [segments, setSegments] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkSegmentId, setBulkSegmentId] = useState<string>('');
  const [showCreate, setShowCreate] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);

  // Create student state
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [initPw, setInitPw] = useState('');
  const [chosenSegs, setChosenSegs] = useState<number[]>([]);

  // Edit password field
  const [editPassword, setEditPassword] = useState('');

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter) params.set('status_filter', statusFilter);
    if (segmentFilter) params.set('segment_id', segmentFilter);

    apiFetch(`/admin/students?${params.toString()}`)
      .then((res) => {
        setStudents(res.items || []);
        setTotal(typeof res.total === 'number' ? res.total : (res.items || []).length);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    apiFetch('/admin/segments')
      .then((segs) => {
        setSegments(segs || []);
        if (!bulkSegmentId && segs?.[0]) setBulkSegmentId(String(segs[0].id));
      })
      .catch(() => {});
  }, [search, statusFilter, segmentFilter, page, pageSize, bulkSegmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/admin/students', {
        method: 'POST',
        body: JSON.stringify({
          student_code: code,
          full_name: fullName,
          email,
          phone: phone || null,
          institution: institution || null,
          initial_password: initPw || null,
          segment_ids: chosenSegs,
          send_invitation: true,
        }),
      });
      toast(`Provisioned ${res.student_code} (${res.email})`, 'success');
      setShowCreate(false);
      setCode('');
      setFullName('');
      setEmail('');
      setPhone('');
      setInstitution('');
      setInitPw('');
      setChosenSegs([]);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      await apiFetch(`/admin/students/${editingStudent.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          student_code: editingStudent.student_code,
          email: editingStudent.email,
          full_name: editingStudent.full_name,
          phone: editingStudent.phone || '',
          institution: editingStudent.institution || '',
          department: editingStudent.department || '',
          batch_year: editingStudent.batch_year || '',
          status: editingStudent.status,
          segment_ids: editingStudent.segment_ids || [],
          manual_score_adjustment: Number(editingStudent.manual_score_adjustment || 0),
          new_password: editPassword || null,
        }),
      });
      toast('Student account updated!', 'success');
      setEditingStudent(null);
      setEditPassword('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDeleteStudent = async (stu: any) => {
    if (!confirm(`Permanently delete student ${stu.full_name} (${stu.student_code})?`)) return;
    try {
      await apiFetch(`/admin/students/${stu.id}`, { method: 'DELETE' });
      toast('Student deleted.', 'info');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const runBulk = async (action: string) => {
    if (selectedIds.length === 0) {
      toast('Select at least one student first.', 'error');
      return;
    }
    const res = await apiFetch('/admin/students/bulk-action', {
      method: 'POST',
      body: JSON.stringify({
        student_ids: selectedIds,
        action,
        segment_id: bulkSegmentId ? Number(bulkSegmentId) : null,
      }),
    });
    toast(`Bulk ${action} applied to ${res.affected} student(s)`, 'success');
    setSelectedIds([]);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
            Admin-Managed Provisioning
          </div>
          <h1 className="text-2xl font-bold mt-0.5">Student Accounts, Credentials &amp; Segments</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Provision Student
        </button>
      </div>

      {/* Create Student Panel */}
      {showCreate && (
        <form onSubmit={handleCreateStudent} className="monolith-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">Create Student Account</h2>
            <button type="button" onClick={() => setShowCreate(false)} className="text-xs text-zinc-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Student ID (e.g. CS-2026-001)"
              className={`${inputCls} font-mono`}
            />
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
              placeholder="student@institution.edu"
              className={inputCls}
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (optional)"
              className={inputCls}
            />
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Institution (optional)"
              className={inputCls}
            />
            <input
              type="password"
              value={initPw}
              onChange={(e) => setInitPw(e.target.value)}
              placeholder="Initial Password (leave empty to send invite)"
              className={inputCls}
            />
          </div>

          {segments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {segments.map((s) => {
                const checked = chosenSegs.includes(s.id);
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
                        setChosenSegs((prev) =>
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
              Create Student Account
            </button>
          </div>
        </form>
      )}

      {/* Edit Student Drawer/Card */}
      {editingStudent && (
        <form onSubmit={handleSaveEdit} className="monolith-card p-6 space-y-4 border-emerald-500">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">Edit Student — {editingStudent.full_name}</h2>
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="text-xs text-zinc-500 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Student ID</label>
              <input
                type="text"
                value={editingStudent.student_code || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, student_code: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Full Name</label>
              <input
                type="text"
                value={editingStudent.full_name || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, full_name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Email</label>
              <input
                type="email"
                value={editingStudent.email || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Phone</label>
              <input
                type="text"
                value={editingStudent.phone || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Institution</label>
              <input
                type="text"
                value={editingStudent.institution || ''}
                onChange={(e) => setEditingStudent({ ...editingStudent, institution: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Status</label>
              <select
                value={editingStudent.status || 'active'}
                onChange={(e) => setEditingStudent({ ...editingStudent, status: e.target.value })}
                className={inputCls}
              >
                <option value="active">Active</option>
                <option value="invited">Invited</option>
                <option value="suspended">Suspended</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                Manual Score Adjustment
              </label>
              <input
                type="number"
                step="0.5"
                value={editingStudent.manual_score_adjustment ?? 0}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    manual_score_adjustment: Number(e.target.value),
                  })
                }
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                Set / Reset Password (optional)
              </label>
              <input
                type="password"
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
                placeholder="Leave blank to keep current password"
                className={inputCls}
              />
            </div>
          </div>

          {segments.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-zinc-500">Enrolled Segments</div>
              <div className="flex flex-wrap gap-2">
                {segments.map((s) => {
                  const curIds: number[] = editingStudent.segment_ids || [];
                  const checked = curIds.includes(s.id);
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
                          setEditingStudent({
                            ...editingStudent,
                            segment_ids: e.target.checked
                              ? [...curIds, s.id]
                              : curIds.filter((x) => x !== s.id),
                          })
                        }
                        className="hidden"
                      />
                      {s.name}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" /> Save Student Record
            </button>
          </div>
        </form>
      )}

      {/* Search, Filters & Bulk Bar */}
      <div className="monolith-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Student ID, name, email, or institution..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </select>

          {segments.length > 0 && (
            <select
              value={segmentFilter}
              onChange={(e) => {
                setSegmentFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs"
            >
              <option value="">All Segments</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {segments.length > 0 && (
            <>
              <select
                value={bulkSegmentId}
                onChange={(e) => setBulkSegmentId(e.target.value)}
                className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26]"
              >
                {segments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => runBulk('assign_segment')}
                className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] hover:border-emerald-500 font-semibold"
              >
                Assign Segment
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => runBulk('activate')}
            className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] hover:border-emerald-500 font-semibold"
          >
            Activate Selected
          </button>
          <button
            type="button"
            onClick={() => runBulk('suspend')}
            className="px-3 py-2 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 font-semibold"
          >
            Suspend Selected
          </button>
        </div>
      </div>

      {/* Students Table */}
      <div className="monolith-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-[#0B2B26] text-zinc-500 font-mono uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 w-8">
                  <input
                    type="checkbox"
                    checked={students.length > 0 && selectedIds.length === students.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? students.map((s) => s.id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Institution</th>
                <th className="px-4 py-3">Segments</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-[#235347]">
              {loading ? (
                <TableRowsSkeleton rows={6} cols={6} />
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-xs text-zinc-500">
                    {search || statusFilter || segmentFilter
                      ? 'No student records match the active search or filters.'
                      : 'No student accounts yet. Click Provision Student or use CSV Import to onboard participants.'}
                  </td>
                </tr>
              ) : (
                students.map((stu) => (
                  <tr key={stu.id} className="hover:bg-[#F4FAF6]/70 dark:hover:bg-[#163832]/40 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(stu.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, stu.id] : prev.filter((x) => x !== stu.id)
                          )
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{stu.full_name}</div>
                      <div className="text-[11px] font-mono text-zinc-500">
                        {stu.student_code} · {stu.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-500">{stu.institution || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[11px]">
                        {(stu.segments || []).map((sg: any) => sg.name).join(', ') || 'None'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          stu.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#DAF1DE]'
                            : stu.status === 'invited'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                            : 'bg-red-500/15 text-red-500'
                        }`}
                      >
                        {stu.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingStudent({
                            ...stu,
                            segment_ids: (stu.segments || []).map((sg: any) => sg.id),
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-[#235347] hover:border-emerald-500"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(stu)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-500/30 text-red-500 hover:bg-red-500/10"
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

        {!loading && total > 0 && (
          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 20, 50, 100]}
            itemLabel="students"
          />
        )}
      </div>
    </div>
  );
}
