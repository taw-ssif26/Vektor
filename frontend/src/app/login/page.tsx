'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ShieldCheck, Sparkles, Terminal } from 'lucide-react';
import { MonolithMark, PublicNavbar } from '@/components/Shells';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function LoginPage() {
  const { refreshUser, toast } = useApp();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      await refreshUser();
      toast(`Welcome back, ${res.user.full_name}`, 'success');
      if (res.user.role === 'admin') router.push('/admin');
      else if (res.user.role === 'instructor') router.push('/instructor');
      else router.push('/student');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (id: string, pw: string) => {
    setIdentifier(id);
    setPassword(pw);
  };

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 star-arc-overlay"
        />

        <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden monolith-card shadow-2xl">
          {/* Left Cosmic Showcase */}
          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[540px] bg-gradient-to-br from-[#1b1440] via-[#110e29] to-[#090814] flex flex-col justify-between p-6 sm:p-10 overflow-hidden border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-72 h-72 rounded-full bg-violet-500/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl"
            />

            <div className="relative z-10 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono text-[11px]">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                <span>LEARN • PRACTICE • COMPETE</span>
              </div>
            </div>

            {/* Glowing Centered Emblem */}
            <div className="relative z-10 my-auto py-8 flex flex-col items-center text-center space-y-4">
              <div className="w-24 h-24 rounded-3xl bg-[#181338] border border-emerald-400/40 shadow-portal flex items-center justify-center">
                <MonolithMark size={64} />
              </div>
              <div className="space-y-2 max-w-sm">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  Welcome Back to Vektor
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  Continue your interactive HTML, CSS &amp; JavaScript segments, run multi-file code, unlock completion badges, and compete in the Grand Contest.
                </p>
              </div>
            </div>

            <div className="relative z-10 text-center text-[11px] font-mono text-emerald-300/80">
              Built for Learners. Designed for Champions.
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6 bg-white/95 dark:bg-[#121024]/95">
            <div className="space-y-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-500 dark:text-emerald-300">
                  <Lock className="w-3.5 h-3.5" /> PROVISIONED ACCESS ONLY
                </div>
                <h1 className="text-2xl font-bold">Sign In</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Enter the email address or Student ID provisioned by your administrator.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-red-400 text-xs">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Email or Student ID
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="VK-2026-001 or name@domain.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0d0b1e] text-sm focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-mono uppercase text-zinc-500 dark:text-zinc-400">
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-emerald-500 dark:text-emerald-300 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0d0b1e] text-sm focus:outline-none focus:border-emerald-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-full btn-violet-glow disabled:opacity-50 text-white font-semibold text-sm transition-all"
                >
                  {loading ? 'Signing In...' : 'Sign In →'}
                </button>
              </form>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Public student self-registration is disabled. Contact Event Operations if you have not received your invitation link.
                </span>
              </div>
            </div>

            {/* Quick Role Evaluation Helper */}
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#0d0b1e]/90 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-mono text-zinc-500 dark:text-zinc-400">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>DEMO ACCOUNTS (CLICK TO FILL)</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => quickFill('VK-2026-001', 'Student@Vektor2026!')}
                  className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-emerald-400 text-left transition-colors"
                >
                  <div className="font-semibold">Student</div>
                  <div className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                    VK-2026-001
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('instructor@vektor.academy', 'Inst@Vektor2026!')}
                  className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-emerald-400 text-left transition-colors"
                >
                  <div className="font-semibold">Instructor</div>
                  <div className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                    Tariq Hasan
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('admin@vektor.academy', 'Admin@Vektor2026!')}
                  className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-emerald-400 text-left transition-colors"
                >
                  <div className="font-semibold">Admin</div>
                  <div className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                    Nadia Rahman
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
