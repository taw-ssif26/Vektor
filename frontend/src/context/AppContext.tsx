'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  role: 'student' | 'instructor' | 'admin';
  status: string;
  phone?: string | null;
  institution?: string | null;
  unread_notifications: number;
  student_profile?: {
    student_code: string;
    department?: string | null;
    batch_year?: string | null;
    bio?: string | null;
    bonus_points: number;
    manual_score_adjustment: number;
  } | null;
  instructor_profile?: {
    title?: string | null;
    specialization?: string | null;
    bio?: string | null;
    can_award_certificates: boolean;
    can_manage_contests: boolean;
  } | null;
}

interface AppContextType {
  user: AuthUser | null;
  loadingUser: boolean;
  refreshUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState<boolean>(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [toasts, setToasts] = useState<Array<{ id: number; msg: string; type: string }>>([]);

  const toast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AuthUser; csrf_token: string }>('/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('vektor_theme') : null;
    const initial = saved === 'light' ? 'light' : 'dark';
    setTheme(initial);
    document.documentElement.classList.toggle('dark', initial === 'dark');
    refreshUser();
  }, [refreshUser]);

  // Global Hidden Easter Egg Keyboard Chord: Alt + Shift + K -> triggers VEKTOR::KERNEL_2026 for logged-in students
  useEffect(() => {
    const onKeyDown = async (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'k') {
        if (user?.role === 'student') {
          try {
            const res = await apiFetch('/student/easter-eggs/claim', {
              method: 'POST',
              body: JSON.stringify({ trigger_key: 'VEKTOR::KERNEL_2026' }),
            });
            toast(res.message || 'Kernel Easter Egg Unlocked!', 'success');
            refreshUser();
          } catch {
            // ignore
          }
        } else {
          toast('Kernel diagnostic shortcut detected (Alt+Shift+K). Log in as a student to claim points.', 'info');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user, toast, refreshUser]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('vektor_theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
  }, []);

  return (
    <AppContext.Provider
      value={{ user, loadingUser, refreshUser, logout, theme, toggleTheme, toast }}
    >
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium shadow-lg transition-all ${
              t.type === 'error'
                ? 'bg-red-50 dark:bg-red-950/95 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'
                : t.type === 'success'
                ? 'bg-[#effbf3] dark:bg-[#0d281a]/95 border-[#bbf7d0] dark:border-green-700/60 text-zinc-900 dark:text-green-100'
                : 'bg-[#eff6ff] dark:bg-[#0f1d3d]/95 border-[#bfdbfe] dark:border-blue-700/60 text-zinc-900 dark:text-blue-100'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                t.type === 'error'
                  ? 'bg-red-600'
                  : t.type === 'success'
                  ? 'bg-[#16a34a]'
                  : 'bg-[#2563eb]'
              }`}
            >
              {t.type === 'error' ? '!' : t.type === 'success' ? '✓' : 'i'}
            </span>
            <span className="flex-1 leading-snug">{t.msg}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white text-xs px-1"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
