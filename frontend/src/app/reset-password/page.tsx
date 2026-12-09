'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PublicNavbar } from '@/components/Shells';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

function ResetPasswordInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { toast } = useApp();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const mode = params.get('mode') === 'setup' ? 'Activate Student Account' : 'Set New Password';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password: password }),
      });
      toast('Password configured! You may now sign in.', 'success');
      router.push('/login');
    } catch (err: any) {
      toast(err.message || 'Invalid or expired token', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-8 space-y-5">
      <h1 className="text-xl font-bold">{mode}</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Invitation / Reset Token</label>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">
            New Password (min 8 characters)
          </label>
          <input
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
        >
          {loading ? 'Saving...' : 'Confirm Password'}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />
      <div className="flex-1 flex items-center justify-center p-4">
        <Suspense
          fallback={
            <div className="w-full max-w-md monolith-card p-7 space-y-4">
              <div className="h-6 w-48 rounded skeleton-shimmer" />
              <div className="h-10 w-full rounded-lg skeleton-shimmer" />
              <div className="h-10 w-full rounded-lg skeleton-shimmer" />
            </div>
          }
        >
          <ResetPasswordInner />
        </Suspense>
      </div>
    </div>
  );
}
