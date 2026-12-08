'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Code2,
  Crown,
  Download,
  FileCheck2,
  GraduationCap,
  Layers,
  Play,
  PlayCircle,
  ShieldCheck,
  Terminal,
  Trophy,
  Users,
} from 'lucide-react';
import { MonolithMark, PublicFooter, PublicNavbar } from '@/components/Shells';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

/**
 * Dual-Theme Hero Artwork matching `cdbt.png`:
 * - Dark Mode: Glowing Earth Horizon from orbit with night city lights and sunlit blue atmospheric arc.
 * - Light Mode: Clean Isometric Blue Laptop with `</>` screen emblem and floating UI code cards.
 */
function HeroRightArtwork({ theme }: { theme: 'dark' | 'light' }) {
  if (theme === 'dark') {
    return (
      <div className="relative w-full max-w-lg mx-auto select-none">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-full bg-gradient-to-tr from-blue-600/35 via-cyan-400/20 to-transparent blur-3xl"
        />
        <svg
          viewBox="0 0 540 380"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 w-full h-auto drop-shadow-[0_24px_60px_rgba(37,99,235,0.45)]"
        >
          <defs>
            <radialGradient id="earthCore" cx="72%" cy="85%" r="72%">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="45%" stopColor="#0f1f4b" />
              <stop offset="85%" stopColor="#060c1f" />
              <stop offset="100%" stopColor="#040814" />
            </radialGradient>
            <radialGradient id="sunBurst" cx="84%" cy="22%" r="36%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="22%" stopColor="#bae6fd" />
              <stop offset="55%" stopColor="#3b82f6" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="atmoRim" x1="120" y1="360" x2="500" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#60a5fa" />
              <stop offset="85%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          {/* Starfield */}
          {[
            [68, 52, 1.4],
            [142, 38, 1.1],
            [218, 72, 1.6],
            [312, 42, 1.2],
            [95, 134, 1.1],
            [184, 152, 1.3],
            [48, 224, 1.5],
            [475, 44, 1.4],
          ].map(([cx, cy, r], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={r} fill="#e2e8f0" fillOpacity="0.7" />
          ))}

          {/* Atmospheric Glow Halo */}
          <circle cx="430" cy="390" r="326" fill="url(#earthCore)" />
          <path
            d="M112 365 A326 326 0 0 1 518 76"
            stroke="url(#atmoRim)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M106 365 A332 332 0 0 1 522 70"
            stroke="#60a5fa"
            strokeOpacity="0.35"
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Orbital City Lights Network */}
          <g stroke="#fbbf24" strokeOpacity="0.38" strokeWidth="1">
            <path d="M235 315 Q295 285 355 245 T465 175" />
            <path d="M275 345 Q335 300 415 265" />
            <path d="M195 348 Q255 322 315 292" />
          </g>
          {[
            [240, 312],
            [282, 294],
            [328, 265],
            [358, 244],
            [396, 218],
            [442, 188],
            [312, 318],
            [368, 286],
            [418, 262],
            [218, 338],
          ].map(([x, y], idx) => (
            <circle key={idx} cx={x} cy={y} r="2.2" fill="#fde68a" fillOpacity="0.85" />
          ))}

          {/* Sunburst Flare on Upper Rim */}
          <circle cx="458" cy="96" r="105" fill="url(#sunBurst)" />
        </svg>
      </div>
    );
  }

  // Light Mode Isometric Blue Laptop Illustration
  return (
    <div className="relative w-full max-w-lg mx-auto select-none">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-blue-200/70 via-sky-100/60 to-transparent blur-2xl"
      />
      <svg
        viewBox="0 0 520 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-auto drop-shadow-[0_20px_40px_rgba(37,99,235,0.16)]"
      >
        <defs>
          <linearGradient id="lmScreen" x1="165" y1="60" x2="420" y2="245" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="lmDeck" x1="95" y1="235" x2="430" y2="315" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#dbeafe" />
            <stop offset="55%" stopColor="#bfdbfe" />
            <stop offset="100%" stopColor="#93c5fd" />
          </linearGradient>
          <linearGradient id="lmCard" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>

        {/* Floating UI Window Cards */}
        <rect x="74" y="96" width="84" height="58" rx="10" fill="#ffffff" stroke="#bfdbfe" strokeWidth="2" />
        <rect x="86" y="110" width="44" height="6" rx="3" fill="#3b82f6" />
        <rect x="86" y="122" width="60" height="5" rx="2.5" fill="#cbd5e1" />
        <rect x="86" y="133" width="36" height="5" rx="2.5" fill="#cbd5e1" />

        <rect x="408" y="64" width="76" height="52" rx="10" fill="url(#lmCard)" />
        <rect x="420" y="78" width="38" height="6" rx="3" fill="#ffffff" fillOpacity="0.9" />
        <rect x="420" y="91" width="52" height="5" rx="2.5" fill="#bfdbfe" />

        <rect x="424" y="182" width="68" height="48" rx="10" fill="#ffffff" stroke="#bfdbfe" strokeWidth="2" />
        <circle cx="442" cy="206" r="8" fill="#dbeafe" />
        <path d="M439 206L441.5 208.5L446 203.5" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
        <rect x="456" y="202" width="24" height="6" rx="3" fill="#3b82f6" />

        {/* Laptop Lid */}
        <path
          d="M180 62 C182 54 189 49 197 50 L405 72 C413 73 418 80 416 88 L392 232 C391 238 385 242 378 241 L164 214 C157 213 153 207 155 200 Z"
          fill="#334155"
        />
        <path d="M189 72 L401 94 L380 225 L168 199 Z" fill="url(#lmScreen)" />

        {/* </> Code Emblem on Laptop Screen */}
        <path
          d="M266 130 L242 148 L263 169"
          stroke="#60a5fa"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M316 136 L339 157 L314 175"
          stroke="#3b82f6"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M299 123 L280 181" stroke="#93c5fd" strokeWidth="6" strokeLinecap="round" />

        {/* Isometric Keyboard Base */}
        <path
          d="M156 212 L386 240 L432 282 C438 287 434 297 425 296 L105 256 C96 255 94 245 101 240 Z"
          fill="url(#lmDeck)"
        />
        <path
          d="M162 222 L370 247 L396 271 L136 240 Z"
          fill="#64748b"
          fillOpacity="0.35"
        />
      </svg>
    </div>
  );
}

/**
 * Live Countdown Helper for the Grand Contest Card (`Days | Hours | Minutes | Seconds`).
 */
function useCountdown(targetIso?: string | null) {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!targetIso) return { days: '00', hours: '00', minutes: '00', seconds: '00' };
  const diff = Math.max(0, new Date(targetIso).getTime() - now);
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return { days: pad(d), hours: pad(h), minutes: pad(m), seconds: pad(s) };
}

export default function LandingPage() {
  const { theme } = useApp();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/public/landing')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const settings = data?.settings || {};
  const segments = data?.segments || [];
  const grandContest = data?.grand_contest || null;
  const leaderboard = data?.leaderboard_preview || [];
  const certificates = data?.certificate_samples || [];
  const dev = settings?.developer_profile || {};

  const countdown = useCountdown(grandContest?.start_at);

  const totalPublishedTutorials = segments.reduce(
    (acc: number, s: any) => acc + (s.published_tutorials_count || 0),
    0
  );

  const cmsStats = Array.isArray(settings.hero_stats) && settings.hero_stats.length === 4 ? settings.hero_stats : null;
  const statItems = [
    {
      icon: CheckSquare,
      value: totalPublishedTutorials > 0 ? `${totalPublishedTutorials}+` : cmsStats?.[0]?.value || 'Live',
      label: cmsStats?.[0]?.label || 'Tutorials',
    },
    {
      icon: Trophy,
      value: grandContest ? '1 Grand' : cmsStats?.[1]?.value || '1 Grand',
      label: cmsStats?.[1]?.label || 'Contest',
    },
    {
      icon: Users,
      value: leaderboard.length > 0 ? `${leaderboard.length}+` : cmsStats?.[2]?.value || 'Invite-Only',
      label: cmsStats?.[2]?.label || 'Participants',
    },
    {
      icon: FileCheck2,
      value: certificates.length > 0 ? `${certificates.length}+` : cmsStats?.[3]?.value || 'PDF',
      label: cmsStats?.[3]?.label || 'Certificates',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar settingsOverride={settings} />

      <main className="flex-1">
        {/* HERO SECTION — Dual-Mode CodeSphere Banner matching `cdbt.png` */}
        <section className="relative overflow-hidden border-b border-zinc-200/80 dark:border-[#1c294a] bg-gradient-to-b from-white via-[#f4f8ff] to-[#eef4fd] dark:from-[#060b1d] dark:via-[#08112b] dark:to-[#070b19]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-12 lg:pt-16 lg:pb-14 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-7 space-y-5"
              >
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-zinc-950 dark:text-white">
                  {settings.hero_title_line_1 || 'Learn. Build. Solve.'}
                  <br />
                  <span className="text-[#2563eb] dark:text-[#60a5fa]">
                    {settings.hero_title_highlight || 'Compete.'}
                  </span>
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-zinc-600 dark:text-zinc-300 max-w-xl leading-relaxed">
                  {settings.hero_subtitle ||
                    'A premium learning platform for HTML, CSS & JavaScript with exciting challenges and a grand contest.'}
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <a
                    href="#segments"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-royal font-semibold text-sm transition-all"
                  >
                    <span>{settings.hero_primary_cta || 'Explore Segments'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#contest"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-zinc-300 dark:border-[#2a3f73] bg-white/90 dark:bg-[#0f1a38]/85 hover:border-emerald-500 font-semibold text-sm text-zinc-800 dark:text-white transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-emerald-600 dark:text-emerald-400" />
                    <span>{settings.hero_secondary_cta || 'View Contest'}</span>
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="lg:col-span-5"
              >
                <HeroRightArtwork theme={theme} />
              </motion.div>
            </div>

            {/* 4 Horizontal Stat Cards matching `cdbt.png` (`10+ Tutorials | 1 Grand Contest | Participants | Certificates`) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {statItems.map((stat, idx) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-zinc-200/90 dark:border-[#1f315c] bg-white/95 dark:bg-[#0d1630]/90 px-5 py-4 flex items-center gap-4 shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-blue-500/15 border border-emerald-200/70 dark:border-blue-400/25 flex items-center justify-center text-emerald-600 dark:text-blue-300 shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-lg sm:text-xl font-extrabold text-zinc-950 dark:text-white leading-tight">
                        {stat.value}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                        {stat.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* LEARNING SEGMENTS SECTION */}
        <section id="segments" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-blue-500/15 border border-emerald-200 dark:border-blue-400/30 text-emerald-700 dark:text-blue-300 text-xs font-semibold">
                <Layers className="w-3.5 h-3.5" /> Structured Learning Tracks
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold mt-2">Learning Segments &amp; Tutorials</h2>
            </div>
            <Link href="/login" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
              Sign in to access assigned segments →
            </Link>
          </div>

          {segments.length === 0 ? (
            <div className="monolith-card p-8 text-center space-y-2">
              <div className="text-base font-bold text-zinc-900 dark:text-white">
                Curriculum Segments Coming Soon
              </div>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-lg mx-auto">
                Administrators can create and publish HTML, CSS, and JavaScript learning segments anytime from the Admin Dashboard.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {segments.map((seg: any, index: number) => (
                <div
                  key={seg.id}
                  className="monolith-card p-6 flex flex-col justify-between space-y-5 hover:border-emerald-500/60 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-blue-500/15 border border-emerald-200 dark:border-blue-400/30 text-emerald-700 dark:text-blue-300 text-[11px] font-semibold">
                        Segment {index + 1}
                      </span>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {seg.published_tutorials_count} Tutorials
                      </span>
                    </div>
                    <h3 className="text-xl font-bold">{seg.name}</h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {seg.description}
                    </p>
                    {seg.objectives?.length > 0 && (
                      <ul className="space-y-1.5 pt-2">
                        {seg.objectives.map((obj: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0 mt-0.5" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-4 border-t border-zinc-200/80 dark:border-[#1c294a] flex items-center justify-between text-xs">
                    <span className="text-zinc-500 dark:text-zinc-400 truncate">
                      {seg.instructors?.map((i: any) => i.name).join(', ') || settings.organization_name || 'CodeSphere'}
                    </span>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg btn-royal text-xs font-semibold shrink-0"
                    >
                      Open Track <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Completion Badges Banner */}
          <div className="monolith-card p-6 sm:p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                <Crown className="w-4 h-4" /> Automatic Completion Badges
              </div>
              <h3 className="text-lg sm:text-xl font-bold">
                Complete Everything. Unlock Official Completion Badges &amp; Bonus Points.
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
                Participants automatically earn the <strong>Segment Specialist Badge</strong> for completing an assigned segment, the <strong>Curriculum Master Badge</strong> for completing all tutorials, and the <strong>Grand Champion Completion Badge</strong> upon finishing everything including the Grand Contest.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              {[
                ['Segment Specialist', '+40 PTS', Award],
                ['Curriculum Master', '+75 PTS', GraduationCap],
                ['Grand Champion', '+150 PTS', Crown],
              ].map(([title, pts, Icon]: any) => (
                <div
                  key={title}
                  className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-blue-400/25 bg-zinc-50 dark:bg-[#101b3b] text-xs flex items-center gap-2.5"
                >
                  <Icon className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  <div>
                    <div className="font-semibold text-zinc-900 dark:text-white">{title}</div>
                    <div className="font-mono text-[10px] text-emerald-600 dark:text-blue-300">{pts}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PLATFORM WORKSPACE FEATURES */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [PlayCircle, 'Tutorial Video Lessons', 'Watch embedded YouTube lessons with progress tracking and downloadable PDF notes.'],
              [Code2, 'Multi-File Coding Playground', 'Write HTML, CSS & JavaScript with a file tree, instant Run preview, and console output.'],
              [Terminal, 'Multi-Format Questions', 'Solve MCQ, Fill-in-the-Blank, Short Text, Descriptive, Coding, and File Upload tasks.'],
              [ShieldCheck, 'Server-Authoritative Fairness', 'Strict RBAC, question timers, submission locks, and verifiable PDF certificates.'],
            ].map(([Icon, title, desc]: any) => (
              <div key={title} className="monolith-card p-5 space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-blue-500/15 border border-emerald-200 dark:border-blue-400/30 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-emerald-600 dark:text-blue-300" />
                </div>
                <h3 className="font-bold text-sm">{title}</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SHOWCASE ROW MATCHING `cdbt.png`: GRAND CONTEST | LEADERBOARD | CERTIFICATES | MEET THE DEVELOPER */}
        <section id="contest" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
          {/* Grand Contest Dark Gold Trophy Card */}
          <div className="relative rounded-2xl overflow-hidden border border-[#243660] bg-gradient-to-r from-[#0b1021] via-[#12192e] to-[#1a1829] text-white p-7 sm:p-10 shadow-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl"
            />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-5">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-semibold">
                  Final Event
                </span>
                <div className="space-y-1.5">
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                    {grandContest?.title || 'Grand Contest'}
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-300">
                    {grandContest?.subtitle || 'Show your skills. Win the top rank.'}
                  </p>
                </div>

                {grandContest ? (
                  <>
                    <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-amber-400" />
                        {formatDateTime(grandContest.start_at)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-blue-400" />
                        {grandContest.duration_minutes} Minutes
                      </span>
                    </div>

                    {/* 4-Box Countdown (`Days | Hours | Minutes | Seconds`) */}
                    <div className="grid grid-cols-4 gap-3 max-w-md">
                      {[
                        [countdown.days, 'Days'],
                        [countdown.hours, 'Hours'],
                        [countdown.minutes, 'Minutes'],
                        [countdown.seconds, 'Seconds'],
                      ].map(([val, unit]) => (
                        <div
                          key={unit}
                          className="rounded-xl bg-white/5 border border-white/10 py-3 px-2 text-center backdrop-blur-sm"
                        >
                          <div className="text-xl sm:text-2xl font-extrabold font-mono text-white">{val}</div>
                          <div className="text-[11px] text-zinc-400">{unit}</div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-lg">
                    The Grand Contest schedule will appear here automatically as soon as Event Administration publishes the arena window.
                  </p>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg btn-royal text-sm font-semibold transition-all"
                  >
                    <span>Participate Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/rules"
                    className="px-5 py-2.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs sm:text-sm font-medium text-zinc-200 transition-colors"
                  >
                    Contest Rules
                  </Link>
                </div>
              </div>

              {/* Golden Pedestal Trophy Artwork */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center">
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-b from-amber-400/25 via-amber-500/10 to-transparent border border-amber-400/35 flex items-center justify-center shadow-ember">
                  <Trophy className="w-20 h-20 sm:w-24 sm:h-24 text-amber-400 drop-shadow-[0_10px_24px_rgba(251,191,36,0.55)]" />
                </div>
              </div>
            </div>
          </div>

          {/* 3-Column Row: Leaderboard | Certificate Preview | Meet the Developer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Leaderboard Card */}
            <div className="lg:col-span-5 monolith-card p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base sm:text-lg">Leaderboard</h3>
                  <Link href="/leaderboard" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
                    Full Standings →
                  </Link>
                </div>

                {leaderboard.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-200 dark:border-[#22345e] p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    Live rankings will populate automatically as participants solve tutorial assessments and contest challenges.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {leaderboard.slice(0, 5).map((row: any, i: number) => (
                      <div
                        key={row.student_id}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs ${
                          i === 0
                            ? 'bg-emerald-50/90 dark:bg-blue-500/15 border-emerald-200 dark:border-blue-400/40'
                            : 'bg-zinc-50/70 dark:bg-[#101a36]/75 border-zinc-200/70 dark:border-[#1c2c52]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-5 text-center font-mono font-bold text-zinc-700 dark:text-zinc-200">
                            {row.rank}
                          </span>
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">
                            {row.full_name
                              ?.split(' ')
                              .map((n: string) => n[0])
                              .slice(0, 2)
                              .join('')}
                          </div>
                          <div>
                            <div className="font-semibold text-zinc-900 dark:text-white">{row.full_name}</div>
                            <div className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                              {row.student_code}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-zinc-900 dark:text-white">
                            {row.total_score}
                          </span>
                          <span className="text-[10px] font-semibold text-[#16a34a]">▲ Verified</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/leaderboard"
                className="block text-center py-2 rounded-lg border border-zinc-200 dark:border-[#233660] hover:border-emerald-500 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors"
              >
                Explore Overall, Segment &amp; Contest Rankings
              </Link>
            </div>

            {/* Ornate Certificate Card matching `cdbt.png` */}
            <div className="lg:col-span-4 monolith-card p-6 flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base sm:text-lg">Certificates</h3>
                <Link href="/verify" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
                  Verify ID →
                </Link>
              </div>

              <div className="rounded-xl p-5 bg-gradient-to-b from-[#ffffff] to-[#f4f7ff] text-zinc-900 border-2 border-[#bfdbfe] shadow-inner text-center space-y-1.5 relative">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#1e3a8a]">
                  <MonolithMark size={18} />
                  <span>{settings.platform_name || 'CodeSphere'}</span>
                </div>
                <div className="text-base font-serif font-bold text-zinc-900">
                  {certificates[0]?.title_text || 'Certificate of Completion'}
                </div>
                <div className="text-[10px] text-zinc-500">Awarded to</div>
                <div className="text-sm font-bold text-[#1d4ed8]">Verified Participant</div>
                <div className="text-[10px] text-zinc-600 leading-snug">
                  for successfully completing the assigned {settings.platform_name || 'CodeSphere'} curriculum
                </div>
                <div className="pt-2 flex items-center justify-between text-[9px] text-zinc-400 border-t border-blue-100 mt-2">
                  <span>Event Director</span>
                  <span className="w-5 h-5 rounded-full bg-amber-400/90 text-amber-950 font-bold inline-flex items-center justify-center">
                    ★
                  </span>
                  <span>Authorized Signatory</span>
                </div>
              </div>

              <Link
                href="/verify"
                className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-lg btn-royal text-xs font-semibold transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Verify Certificate Authenticity</span>
              </Link>
            </div>

            {/* Meet the Developer Dark Neon Card matching `cdbt.png` */}
            <div className="lg:col-span-3 rounded-2xl overflow-hidden border border-[#1f3463] bg-gradient-to-br from-[#070d1f] via-[#0d1938] to-[#0a1329] text-white p-6 flex flex-col justify-between relative shadow-lg">
              {/* Vertical Neon Light Bars on Right */}
              <div aria-hidden="true" className="pointer-events-none absolute right-5 top-6 bottom-6 flex gap-2 opacity-65">
                <span className="w-0.5 h-full bg-gradient-to-b from-blue-400 via-cyan-300 to-transparent rounded-full" />
                <span className="w-0.5 h-3/4 bg-gradient-to-b from-indigo-400 via-blue-500 to-transparent rounded-full mt-6" />
              </div>

              <div className="relative z-10 space-y-3.5">
                <span className="inline-block text-[10px] font-mono uppercase tracking-wider text-blue-300">
                  {dev?.brand ? `${dev.brand} · Creator` : 'Creator Spotlight'}
                </span>

                <div className="flex items-center gap-3">
                  <img
                    src={dev?.avatar_url || '/developer/md-abu-tawsif.jpg'}
                    alt={dev?.name || 'Md Abu Tawsif'}
                    className="w-12 h-12 rounded-xl object-cover border border-blue-400/40 shadow-md shrink-0"
                  />
                  <div>
                    <h3 className="text-lg font-extrabold leading-tight">
                      {dev?.name || 'Md Abu Tawsif'}
                    </h3>
                    <div className="text-[11px] text-blue-200/85 font-medium line-clamp-1">
                      {dev?.role || 'AI Automation & Python'}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-blue-100/80 leading-relaxed line-clamp-4">
                  {dev?.headline ||
                    `Hi! I'm the creator of ${settings.platform_name || 'CodeSphere'}. Let's build something amazing together.`}
                </p>
              </div>

              <div className="relative z-10 pt-5 flex items-center gap-2">
                <Link
                  href="/developer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-xs font-semibold transition-all"
                >
                  <span>Meet the Developer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter settingsOverride={settings} />
    </div>
  );
}
