'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Shield, Smartphone } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function StudentProfilePage() {
  const { user, refreshUser, logout, toast } = useApp();
  const router = useRouter();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [bio, setBio] = useState(user?.student_profile?.bio || '');

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);

  const loadSessions = () => {
    apiFetch('/auth/sessions')
      .then(setSessions)
      .catch(() => {});
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ full_name: fullName, phone, institution, bio }),
      });
      await refreshUser();
      toast('Profile updated', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: curPw, new_password: newPw }),
      });
      setCurPw('');
      setNewPw('');
      toast('Password updated and other sessions revoked.', 'success');
      loadSessions();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const revokeSession = async (id: number) => {
    await apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' });
    loadSessions();
    toast('Session revoked', 'info');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Account &amp; Security</div>
          <h1 className="text-2xl font-bold mt-1">Participant Profile &amp; Sessions</h1>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            toast('Signed out successfully.', 'info');
            router.push('/login');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-300 text-xs font-semibold transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out of This Device
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4"
        >
          <h2 className="font-bold text-base">Identity & Institution</h2>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono text-zinc-500 bg-zinc-50 dark:bg-zinc-900 p-3 rounded">
            <div>ID: {user?.student_profile?.student_code || user?.role}</div>
            <div>EMAIL: {user?.email}</div>
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Institution</label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            Save Profile
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4"
        >
          <h2 className="font-bold text-base flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" /> Change Password (Argon2id)
          </h2>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={curPw}
              onChange={(e) => setCurPw(e.target.value)}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              minLength={8}
              required
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold"
          >
            Update Password
          </button>
        </form>
      </div>

      {/* Active Sessions */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4">
        <h2 className="font-bold text-base flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-emerald-500" /> Active Authenticated Sessions
        </h2>
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
          {sessions.map((s) => (
            <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono">
                  {s.ip_address || 'Local'} {s.is_current && <span className="text-emerald-500">(Current Session)</span>}
                </div>
                <div className="text-zinc-500 truncate max-w-lg">{s.user_agent}</div>
                <div className="text-[11px] text-zinc-500 font-mono">
                  Created {formatDateTime(s.created_at)}
                </div>
              </div>
              {!s.is_current && (
                <button
                  type="button"
                  onClick={() => revokeSession(s.id)}
                  className="px-3 py-1 rounded border border-red-500/40 text-red-400 hover:bg-red-500/10"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
