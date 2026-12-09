'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  GraduationCap,
  Layers,
  Lock,
  Megaphone,
  Trophy,
} from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { CardGridSkeleton, StatCardsSkeleton } from '@/components/DataStates';

export default function StudentDashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState<any>(null);
  const [certs, setCerts] = useState<any[]>([]);
  const [loadingDash, setLoadingDash] = useState<boolean>(true);

  useEffect(() => {
    if (user?.role === 'student') {
      setLoadingDash(true);
      Promise.all([
        apiFetch('/student/dashboard').then(setData).catch(() => {}),
        apiFetch('/student/certificates').then(setCerts).catch(() => {}),
      ]).finally(() => setLoadingDash(false));
    }
  }, [user]);

  if (user?.role !== 'student') {
    return (
      <div className="monolith-card rounded-2xl p-6 space-y-3">
        <h1 className="text-xl font-bold">Staff Workspace View</h1>
        <p className="text-xs text-zinc-400">
          You are signed in as {user?.role}. Use the standalone Code Runner or return to your console.
        </p>
        <Link
          href="/student/playground"
          className="inline-block px-5 py-2.5 rounded-full btn-violet-glow text-white text-xs font-semibold"
        >
          Open Multi-File Code Runner
        </Link>
      </div>
    );
  }

  const m = data?.metrics || {};
  const completionBadges = data?.completion_badges || [];
  const initials =
    user.full_name
      ?.split(' ')
      .map((n: string) => n[0])
      .slice(0, 2)
      .join('') || 'ST';

  return (
    <div className="space-y-7">
      {/* STUDENT DASHBOARD HERO CARD MATCHING `cdbt.png` */}
      <div className="monolith-card p-6 sm:p-8 space-y-6">
        {/* Welcome Header + Circular Overall Progress Ring */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#235347] to-[#163832] flex items-center justify-center text-lg font-extrabold text-white shadow-md">
              {initials}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold">
                Welcome back, {user.full_name?.split(' ')[0] || user.full_name}!
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Keep going on your learning journey. ({user.student_profile?.student_code})
              </p>
            </div>
          </div>

          {/* Circular Progress Gauge (`Overall Progress 72%`) */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 px-4 py-2 rounded-xl border border-zinc-200 dark:border-[#235347] bg-zinc-50/80 dark:bg-[#0B2B26]">
              <div className="text-right">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Overall Progress</div>
                <div className="text-lg font-extrabold font-mono text-zinc-900 dark:text-white">
                  {m.overall_completion_percent ?? 0}%
                </div>
              </div>
              <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
                <circle
                  cx="22"
                  cy="22"
                  r="17"
                  fill="none"
                  stroke="currentColor"
                  className="text-zinc-200 dark:text-[#235347]"
                  strokeWidth="4.5"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="17"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 17}
                  strokeDashoffset={
                    2 * Math.PI * 17 * (1 - Math.min(100, Math.max(0, m.overall_completion_percent ?? 0)) / 100)
                  }
                />
              </svg>
            </div>
          </div>
        </div>

        {/* 4 Clean Stat Cards: Segments | Tutorials | Total Marks | Certificates */}
        {loadingDash ? (
          <StatCardsSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              [m.enrolled_segments ?? 0, 'Segments'],
              [m.total_tutorials ?? 0, 'Tutorials'],
              [m.total_score ?? 0, 'Total Marks'],
              [certs.length ?? 0, 'Certificates'],
            ].map(([val, label]) => (
              <div
                key={String(label)}
                className="rounded-xl border border-zinc-200 dark:border-[#235347] bg-zinc-50/90 dark:bg-[#0B2B26] p-4 text-center space-y-0.5"
              >
                <div className="text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-white">
                  {val}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">{label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* COMPLETION BADGES SHOWCASE */}
      <div className="monolith-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <h2 className="text-base sm:text-lg font-bold">Completion Badges</h2>
          </div>
          <Link
            href="/student/achievements"
            className="text-xs font-semibold text-emerald-400 hover:underline"
          >
            All Badges &amp; Quests ({m.achievements_earned ?? 0}) →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {completionBadges.map((badge: any, idx: number) => {
            const Icon = idx === 0 ? Award : idx === 1 ? GraduationCap : Crown;
            return (
              <div
                key={badge.code}
                className={`rounded-xl border p-4 flex items-center gap-3.5 transition-all ${
                  badge.earned
                    ? 'border-[#22c55e]/50 bg-[#22c55e]/10 shadow-[0_0_24px_-8px_rgba(34,197,94,0.45)]'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0B2B26]/70 opacity-85'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    badge.earned
                      ? 'bg-gradient-to-br from-[#22c55e] to-emerald-600 text-zinc-950'
                      : 'bg-zinc-200 dark:bg-[#163832] text-zinc-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs sm:text-sm truncate">{badge.title}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 shrink-0">
                      +{badge.points} PTS
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {badge.subtitle}
                  </p>
                  <div className="mt-1.5 text-[10px] font-mono">
                    {badge.earned ? (
                      <span className="inline-flex items-center gap-1 text-[#22c55e] font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> EARNED &amp; VERIFIED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <Lock className="w-3 h-3" /> Complete requirements to unlock
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PANEL 5 SPLIT: MY SEGMENTS + CERTIFICATES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 monolith-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold">My Segments</h2>
            <Link href="/student/segments" className="text-xs font-semibold text-emerald-400 hover:underline">
              Explore All →
            </Link>
          </div>

          <div className="space-y-2.5">
            {(data?.segments || []).map((seg: any) => {
              const isDone = seg.completion_percent >= 100 || seg.registration_status === 'completed';
              return (
                <Link
                  key={seg.id}
                  href={`/student/segments/${seg.id}`}
                  className="flex items-center justify-between p-4 rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/70 dark:bg-[#0B2B26]/85 hover:border-emerald-400/60 transition-all group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm truncate group-hover:text-emerald-300 transition-colors">
                          {seg.name}
                        </span>
                        {isDone && <CheckCircle2 className="w-4 h-4 text-[#22c55e] shrink-0" />}
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                        {seg.tutorials_completed}/{seg.tutorials_total} Tutorials · {seg.completion_percent}%
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-emerald-300 shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Certificates Preview Card matching Panel 5 bottom-right */}
        <div className="lg:col-span-5 monolith-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold">Certificates</h2>
              <Link
                href="/student/certificates"
                className="text-xs font-semibold text-emerald-400 hover:underline"
              >
                View All →
              </Link>
            </div>

            {certs.length > 0 ? (
              <div className="space-y-3">
                {certs.slice(0, 2).map((c: any) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0B2B26] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-14 rounded-lg bg-gradient-to-b from-white to-[#DAF1DE] border border-[#8EB69B] flex flex-col items-center justify-center text-[#163832] shrink-0">
                        <Award className="w-5 h-5" />
                        <span className="text-[8px] font-mono font-bold mt-0.5">PDF</span>
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{c.context_name}</div>
                        <div className="text-xs text-[#22c55e] font-medium">Completed</div>
                        <div className="text-[10px] font-mono text-zinc-400 truncate">
                          {c.verification_code}
                        </div>
                      </div>
                    </div>
                    {c.download_url && (
                      <a
                        href={c.download_url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-[#163832] hover:bg-emerald-600 text-white border border-emerald-500/35 text-xs font-semibold shrink-0 transition-colors"
                      >
                        Download
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center space-y-2">
                <GraduationCap className="w-7 h-7 text-emerald-400 mx-auto" />
                <div className="text-xs font-semibold">No Certificates Issued Yet</div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Complete 100% of any assigned learning segment to automatically generate your official verifiable PDF certificate!
                </p>
              </div>
            )}
          </div>

          <Link
            href="/student/certificates"
            className="block text-center py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold transition-colors"
          >
            Open Certificate Vault ({m.certificates_earned ?? 0})
          </Link>
        </div>
      </div>

      {/* Announcements & Recent Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 monolith-card rounded-2xl p-6 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-emerald-400" /> Announcements
          </h3>
          <div className="space-y-2.5">
            {(data?.announcements || []).map((a: any) => (
              <div
                key={a.id}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#0B2B26]/75 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-xs">{a.title}</span>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                    {a.priority}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{a.body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 monolith-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">Recent Submissions</h3>
            <Link
              href="/student/submissions"
              className="text-xs font-semibold text-emerald-400 hover:underline"
            >
              All Submissions →
            </Link>
          </div>
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800/80 text-xs">
            {(data?.recent_submissions || []).map((s: any) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium">{s.question_title}</div>
                  <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                    {s.question_type} · {formatDateTime(s.submitted_at)}
                  </div>
                </div>
                <div className="font-mono">
                  {s.marks_awarded !== null ? (
                    <span className="inline-flex items-center gap-1 text-[#22c55e] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {s.marks_awarded}/{s.max_marks}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-400">
                      <Clock className="w-3.5 h-3.5" /> {s.evaluation_status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
