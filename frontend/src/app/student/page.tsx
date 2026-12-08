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

export default function StudentDashboardPage() {
  const { user } = useApp();
  const [data, setData] = useState<any>(null);
  const [certs, setCerts] = useState<any[]>([]);

  useEffect(() => {
    if (user?.role === 'student') {
      apiFetch('/student/dashboard')
        .then(setData)
        .catch(() => {});
      apiFetch('/student/certificates')
        .then(setCerts)
        .catch(() => {});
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
      {/* PANEL 5: PROGRESS DASHBOARD HERO CARD */}
      <div className="monolith-card rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Profile Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 p-0.5 shadow-portal">
              <div className="w-full h-full rounded-full bg-[#13102b] flex items-center justify-center text-lg font-extrabold text-white">
                {initials}
              </div>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">{user.full_name}</h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                {user.email} · {user.student_profile?.student_code}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/student/playground"
              className="px-4 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-[#161332] hover:border-emerald-400 text-xs font-semibold transition-colors"
            >
              Code Runner
            </Link>
            <Link
              href="/student/contests"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-600 dark:text-amber-300 hover:bg-amber-500/30 text-xs font-semibold transition-colors"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" /> Grand Contest
            </Link>
            <Link
              href="/student/profile"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-violet-glow text-xs font-semibold"
            >
              View Profile <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 3 Primary KPI Cards matching Panel 5: Tutorials Done | Segments | Points */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/70 dark:bg-[#14112b]/90 p-5 text-center space-y-1">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-zinc-950 dark:text-white">
              {m.completed_tutorials ?? 0}/{m.total_tutorials ?? 0}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">Tutorials Done</div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/70 dark:bg-[#14112b]/90 p-5 text-center space-y-1">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-zinc-950 dark:text-white">
              {m.enrolled_segments ?? 0}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Segments · Rank {m.current_rank ? `#${m.current_rank}` : '—'}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/70 dark:bg-[#14112b]/90 p-5 text-center space-y-1">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-500 dark:text-emerald-300">
              {m.total_score ?? 0}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Points ({m.questions_solved ?? 0} Solved)
            </div>
          </div>
        </div>

        {/* Vibrant Neon-Green Course Progress Bar matching Panel 5 */}
        <div className="space-y-2">
          <div className="h-3 rounded-full bg-zinc-200 dark:bg-[#1d193b] overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#22c55e] via-emerald-400 to-[#4ade80] transition-all duration-500 shadow-[0_0_12px_rgba(34,197,94,0.65)]"
              style={{ width: `${Math.max(m.overall_completion_percent ?? 0, 2)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
              {m.overall_completion_percent ?? 0}% Course Progress
            </span>
            <span className="font-mono text-zinc-500 dark:text-zinc-400">
              {m.overall_completion_percent === 100
                ? '100% Curriculum Complete!'
                : 'Complete all tutorials & Grand Contest to unlock all completion badges'}
            </span>
          </div>
        </div>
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
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#14112b]/70 opacity-85'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    badge.earned
                      ? 'bg-gradient-to-br from-[#22c55e] to-emerald-600 text-zinc-950'
                      : 'bg-zinc-200 dark:bg-[#1e1a3d] text-zinc-400'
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
                  className="flex items-center justify-between p-4 rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-zinc-50/70 dark:bg-[#14112b]/85 hover:border-emerald-400/60 transition-all group"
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
                    className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#14112b] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-14 rounded-lg bg-gradient-to-b from-white to-violet-100 border border-violet-300 flex flex-col items-center justify-center text-violet-800 shrink-0">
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
                        className="px-3 py-1.5 rounded-lg bg-[#1d183d] hover:bg-emerald-600 text-white border border-emerald-500/35 text-xs font-semibold shrink-0 transition-colors"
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
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#14112b]/75 space-y-1"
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
