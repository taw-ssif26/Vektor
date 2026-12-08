'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { KeyRound, Plus, Search, ShieldBan, UserCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminStudentsManagementPage() {
  const { toast } = useApp();
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [segments, setSegments] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkSegmentId, setBulkSegmentId] = useState<string>('');
  const [showCreate, setShowCreate] = useState(false);

  // Manual student creation state
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [initPw, setInitPw] = useState('');
  const [chosenSegs, setChosenSegs] = useState<number[]>([]);

  const load = useCallback(() => {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    apiFetch(`/admin/students${q}`)
      .then((res) => setStudents(res.items || []))
      .catch(() => {});
    apiFetch('/admin/segments')
      .then((segs) => {
        setSegments(segs || []);
        if (!bulkSegmentId && segs?.[0]) setBulkSegmentId(String(segs[0].id));
      })
      .catch(() => {});
  }, [search, bulkSegmentId]);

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
      setInitPw('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const toggleStatus = async (stu: any) => {
    const next = stu.status === 'suspended' ? 'active' : 'suspended';
    await apiFetch(`/admin/students/${stu.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    toast(`Account ${stu.student_code} -> ${next}`, 'info');
    load();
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
          <div className="text-xs font-mono uppercase text-emerald-500">
            Admin-Managed Provisioning
          </div>
          <h1 className="text-2xl font-bold mt-1">Student Accounts & Segment Assignments</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Create Student Account
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateStudent}
          className="rounded-xl border border-emerald-500/40 bg-white dark:bg-[#131026] p-6 space-y-4"
        >
          <h2 className="font-bold text-sm">Provision Individual Student Account</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Student ID (e.g. VK-2026-050)"
              className="px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
            />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@domain.edu"
              className="px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Institution (optional)"
              className="px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
            <input
              type="password"
              value={initPw}
              onChange={(e) => setInitPw(e.target.value)}
              placeholder="Optional initial password (or invite link)"
              className="px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
          </div>

          <div>
            <div className="text-xs font-mono text-zinc-500 mb-1.5">Assign Initial Segments</div>
            <div className="flex flex-wrap gap-2">
              {segments.map((seg) => {
                const checked = chosenSegs.includes(seg.id);
                return (
                  <label
                    key={seg.id}
                    className={`px-3 py-1.5 rounded border text-xs cursor-pointer ${
                      checked
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                        : 'border-zinc-700 text-zinc-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setChosenSegs((prev) =>
                          checked ? prev.filter((x) => x !== seg.id) : [...prev, seg.id]
                        )
                      }
                      className="hidden"
                    />
                    {seg.name}
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
          >
            Provision & Send Invitation
          </button>
        </form>
      )}

      {/* Search & Bulk Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, email, institution..."
            className="w-full pl-9 pr-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={bulkSegmentId}
            onChange={(e) => setBulkSegmentId(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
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
            className="px-3 py-1.5 rounded bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
          >
            Bulk Assign Segment
          </button>
          <button
            type="button"
            onClick={() => runBulk('send_invitations')}
            className="px-3 py-1.5 rounded bg-emerald-600/20 border border-emerald-500/40 text-emerald-400"
          >
            Resend Invites
          </button>
        </div>
      </div>

      {/* Students Table */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-zinc-800 font-mono text-zinc-500 bg-zinc-50 dark:bg-[#15151a]">
            <tr>
              <th className="px-3 py-3">
                <input
                  type="checkbox"
                  checked={students.length > 0 && selectedIds.length === students.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? students.map((s) => s.id) : [])
                  }
                />
              </th>
              <th className="px-3 py-3">STUDENT</th>
              <th className="px-3 py-3">SEGMENTS</th>
              <th className="px-3 py-3">STATUS</th>
              <th className="px-3 py-3">INVITATION / SETUP</th>
              <th className="px-3 py-3 text-right">CONTROLS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
            {students.map((stu) => (
              <tr key={stu.id}>
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(stu.id)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked
                          ? [...prev, stu.id]
                          : prev.filter((id) => id !== stu.id)
                      )
                    }
                  />
                </td>
                <td className="px-3 py-3">
                  <div className="font-semibold">{stu.full_name}</div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    {stu.student_code} · {stu.email}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(stu.segments || []).map((sg: any) => (
                      <span
                        key={sg.id}
                        className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[10px]"
                      >
                        {sg.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-3 font-mono uppercase">
                  <span
                    className={
                      stu.status === 'active'
                        ? 'text-emerald-500'
                        : stu.status === 'suspended'
                        ? 'text-red-400'
                        : 'text-amber-400'
                    }
                  >
                    {stu.status}
                  </span>
                </td>
                <td className="px-3 py-3 font-mono text-[11px]">
                  {stu.invitation?.dev_setup_token ? (
                    <Link
                      href={`/reset-password?token=${stu.invitation.dev_setup_token}&mode=setup`}
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                    >
                      <KeyRound className="w-3 h-3" /> Setup Link
                    </Link>
                  ) : (
                    <span className="text-zinc-500">
                      {stu.first_login_at ? 'Activated' : stu.invitation?.delivery_status || '—'}
                    </span>
                  )}
                </td>
                <td className="px-3 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => toggleStatus(stu)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-700 text-xs hover:border-red-500"
                  >
                    {stu.status === 'suspended' ? (
                      <>
                        <UserCheck className="w-3 h-3 text-emerald-400" /> Activate
                      </>
                    ) : (
                      <>
                        <ShieldBan className="w-3 h-3 text-red-400" /> Suspend
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
