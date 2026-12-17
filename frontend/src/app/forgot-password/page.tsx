'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PublicNavbar } from '@/components/Shells';
import { RoleShellSkeleton } from '@/components/DataStates';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function ForgotPasswordPage() {
  const { user, loadingUser } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loadingUser && user) {
      router.replace(
        user.role === 'admin'
          ? '/admin'
          : user.role === 'instructor'
          ? '/instructor'
          : '/student'
      );
    }
  }, [loadingUser, user, router]);

  if (loadingUser || user) {
    return <RoleShellSkeleton />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-8 space-y-5">
          <h1 className="text-xl font-bold">Password Recovery</h1>
          <p className="text-xs text-zinc-500">
            Enter your provisioned email address to receive a time-limited reset link.
          </p>
          {result ? (
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                {result.message}
              </div>
              {result.dev_reset_token && (
                <Link
                  href={`/reset-password?token=${result.dev_reset_token}`}
                  className="block text-center py-2 rounded bg-zinc-800 text-emerald-400 font-mono"
                >
                  Dev Preview: Open Reset Link Directly →
                </Link>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@vektor.academy"
                className="w-full px-3.5 py-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}
          <Link href="/login" className="block text-xs text-zinc-500 hover:underline">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
