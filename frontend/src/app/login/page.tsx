'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { MonolithMark, PublicNavbar } from '@/components/Shells';
import { RoleShellSkeleton } from '@/components/DataStates';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, any>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

export default function LoginPage() {
  const { user, loadingUser, refreshUser, toast, theme } = useApp();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brandName, setBrandName] = useState('CodeSphere');

  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string>('');
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const widgetContainerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  // Redirect authenticated users immediately so they never see the sign-in screen
  useEffect(() => {
    if (!loadingUser && user) {
      const target =
        user.role === 'admin'
          ? '/admin'
          : user.role === 'instructor'
          ? '/instructor'
          : '/student';
      router.replace(target);
    }
  }, [loadingUser, user, router]);

  useEffect(() => {
    apiFetch('/public/landing')
      .then((res) => {
        if (res?.settings?.platform_name) setBrandName(res.settings.platform_name);
      })
      .catch(() => {});

    apiFetch('/auth/config')
      .then((cfg) => {
        const key =
          cfg?.turnstile_enabled && cfg?.turnstile_site_key
            ? String(cfg.turnstile_site_key).trim()
            : '';
        setTurnstileSiteKey(key);
      })
      .catch(() => {
        setTurnstileSiteKey('');
      });
  }, []);

  // Dynamically load & render Cloudflare Turnstile widget ONLY when backend enforces Turnstile with a valid site key
  useEffect(() => {
    if (loadingUser || user || !turnstileSiteKey || typeof window === 'undefined') return;

    const mountWidget = () => {
      if (!window.turnstile || !widgetContainerRef.current) return;
      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
      }
      widgetIdRef.current = window.turnstile.render(widgetContainerRef.current, {
        sitekey: turnstileSiteKey,
        theme: theme === 'dark' ? 'dark' : 'light',
        callback: (tok: string) => setTurnstileToken(tok),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken(''),
      });
    };

    if (window.turnstile) {
      mountWidget();
      return;
    }

    const existing = document.getElementById('cf-turnstile-script') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', mountWidget);
      return () => existing.removeEventListener('load', mountWidget);
    }

    const script = document.createElement('script');
    script.id = 'cf-turnstile-script';
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = mountWidget;
    document.head.appendChild(script);
  }, [turnstileSiteKey, theme]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (turnstileSiteKey && !turnstileToken) {
      setError('Please complete the Cloudflare security check below before signing in.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier,
          password,
          turnstile_token: turnstileToken || undefined,
        }),
      });
      await refreshUser();
      toast(`Welcome back, ${res.user.full_name}`, 'success');
      if (res.user.role === 'admin') router.replace('/admin');
      else if (res.user.role === 'instructor') router.replace('/instructor');
      else router.replace('/student');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
      if (turnstileSiteKey && window.turnstile && widgetIdRef.current) {
        try {
          window.turnstile.reset(widgetIdRef.current);
          setTurnstileToken('');
        } catch {
          // ignore
        }
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadingUser || user) {
    return <RoleShellSkeleton />;
  }

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 star-arc-overlay" />

        <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden monolith-card shadow-2xl">
          {/* Left Botanical Pine & Sage Showcase */}
          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[520px] bg-gradient-to-br from-[#051F20] via-[#0B2B26] to-[#163832] flex flex-col justify-between p-6 sm:p-10 overflow-hidden border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-[#235347]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-12 w-72 h-72 rounded-full bg-[#8EB69B]/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 w-64 h-64 rounded-full bg-[#235347]/45 blur-3xl"
            />

            <div className="relative z-10 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#163832]/85 border border-[#8EB69B]/40 text-[#DAF1DE] font-mono text-[11px] tracking-[0.12em]">
                <Sparkles className="w-3.5 h-3.5 text-[#8EB69B]" />
                <span>LEARN • PRACTICE • COMPETE</span>
              </div>
            </div>

            <div className="relative z-10 my-auto py-8 flex flex-col items-center text-center space-y-4">
              <div className="w-24 h-24 rounded-2xl bg-[#163832] border border-[#8EB69B]/45 shadow-portal flex items-center justify-center">
                <MonolithMark size={60} />
              </div>
              <div className="space-y-2 max-w-sm">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#DAF1DE] leading-tight">
                  Welcome to {brandName}
                </h2>
                <p className="text-xs sm:text-sm text-[#8EB69B] leading-relaxed">
                  Sign in with your administrator-provisioned account to access interactive tutorials, the multi-file coding playground, certificates, and the Grand Contest.
                </p>
              </div>
            </div>

            <div className="relative z-10 text-center editorial-serif italic text-base text-[#8EB69B]">
              Built for Learners. Designed for Champions.
            </div>
          </div>

          {/* Right Sign-In Form */}
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-6 bg-white dark:bg-[#0B2B26]">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider font-semibold text-[#235347] dark:text-[#8EB69B] mb-1">
                <ShieldCheck className="w-4 h-4" /> Secure Authentication
              </span>
              <h1 className="font-display text-2xl font-bold text-[#051F20] dark:text-[#DAF1DE]">
                Sign in to your account
              </h1>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-[#8EB69B] mt-1">
                Public registration is disabled. Use your Student ID or registered email address.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#163832] dark:text-[#DAF1DE] mb-1.5">
                  Email or Student ID
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@institution.edu or CS-2026-001"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4FAF6] dark:bg-[#051F20] border border-zinc-200 dark:border-[#235347] text-sm text-[#051F20] dark:text-[#DAF1DE] focus:outline-none focus:border-[#8EB69B]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#163832] dark:text-[#DAF1DE]">Password</label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-[#235347] dark:text-[#8EB69B] hover:underline"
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
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4FAF6] dark:bg-[#051F20] border border-zinc-200 dark:border-[#235347] text-sm text-[#051F20] dark:text-[#DAF1DE] focus:outline-none focus:border-[#8EB69B]"
                />
              </div>

              {turnstileSiteKey && (
                <div className="pt-1 flex justify-center">
                  <div ref={widgetContainerRef} />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg btn-royal text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition-all"
              >
                <Lock className="w-4 h-4" />
                <span>{loading ? 'Signing in...' : 'Login'}</span>
              </button>
            </form>

            <div className="pt-4 border-t border-zinc-200/80 dark:border-[#235347] flex items-center justify-between text-xs text-zinc-500 dark:text-[#8EB69B]">
              <span>Need account access?</span>
              <Link href="/contact" className="text-[#235347] dark:text-[#DAF1DE] font-semibold hover:underline">
                Contact Platform Administration →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
