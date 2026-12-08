'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Crown,
  FileCheck2,
  GraduationCap,
  Layers,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
} from 'lucide-react';
import { PublicFooter, PublicNavbar } from '@/components/Shells';
import { apiFetch, formatDateTime } from '@/lib/api';

/**
 * Custom 3D Isometric Neon Violet Laptop & Floating Geometric Cubes SVG
 * matching Panel 1 ("Homepage") of the Visual Direction sheet.
 */
function CyberLaptopArtwork() {
  return (
    <div className="relative w-full max-w-lg mx-auto select-none">
      {/* Ambient Radial Purple-Blue Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-violet-600/35 via-indigo-500/25 to-fuchsia-500/20 blur-3xl"
      />
      <svg
        viewBox="0 0 520 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-auto drop-shadow-[0_24px_48px_rgba(124,58,237,0.4)]"
      >
        <defs>
          <linearGradient id="screenFrame" x1="150" y1="55" x2="430" y2="255" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="50%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id="screenBg" x1="165" y1="65" x2="420" y2="245" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#14102e" />
            <stop offset="100%" stopColor="#090718" />
          </linearGradient>
          <linearGradient id="baseDeck" x1="80" y1="240" x2="430" y2="335" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#26204b" />
            <stop offset="55%" stopColor="#171332" />
            <stop offset="100%" stopColor="#0e0b22" />
          </linearGradient>
          <linearGradient id="codeBracket" x1="250" y1="120" x2="350" y2="195" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#c084fc" />
            <stop offset="50%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id="cubeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#4338ca" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* Subtle Orbit Light Streaks */}
        <ellipse
          cx="275"
          cy="285"
          rx="195"
          ry="44"
          stroke="url(#screenFrame)"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        <ellipse
          cx="275"
          cy="292"
          rx="145"
          ry="28"
          fill="#7c3aed"
          fillOpacity="0.18"
        />

        {/* Floating 3D Translucent Cubes */}
        <g opacity="0.9">
          <polygon points="95,120 118,108 141,120 118,132" fill="#c084fc" fillOpacity="0.55" />
          <polygon points="95,120 118,132 118,158 95,146" fill="#7c3aed" fillOpacity="0.55" />
          <polygon points="141,120 118,132 118,158 141,146" fill="#4f46e5" fillOpacity="0.55" />
        </g>

        <g opacity="0.85">
          <polygon points="442,102 460,92 478,102 460,112" fill="#e879f9" fillOpacity="0.55" />
          <polygon points="442,102 460,112 460,132 442,122" fill="#8b5cf6" fillOpacity="0.5" />
          <polygon points="478,102 460,112 460,132 478,122" fill="#38bdf8" fillOpacity="0.45" />
        </g>

        <g opacity="0.75">
          <polygon points="446,216 462,207 478,216 462,225" fill="#a78bfa" fillOpacity="0.5" />
          <polygon points="446,216 462,225 462,244 446,235" fill="#6d28d9" fillOpacity="0.5" />
          <polygon points="478,216 462,225 462,244 478,235" fill="#312e81" fillOpacity="0.6" />
        </g>

        {/* Isometric Laptop Screen Lid */}
        <path
          d="M178 66 C179 58 186 53 194 54 L414 78 C422 79 427 86 425 94 L398 238 C397 244 391 248 384 247 L160 218 C153 217 149 211 151 204 Z"
          fill="url(#screenBg)"
          stroke="url(#screenFrame)"
          strokeWidth="2.6"
        />

        {/* Inner Display Bezel */}
        <path
          d="M188 76 L408 99 L385 229 L165 202 Z"
          fill="#0c091d"
          stroke="#4c1d95"
          strokeWidth="1.2"
        />

        {/* Glowing </> Emblem on Laptop Screen */}
        <path
          d="M266 135 L242 153 L263 174"
          stroke="url(#codeBracket)"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M318 141 L341 162 L316 180"
          stroke="url(#codeBracket)"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M300 128 L281 186"
          stroke="#c084fc"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Laptop Keyboard Base Deck */}
        <path
          d="M153 216 L394 246 L316 308 C306 316 292 319 279 317 L76 280 C65 278 63 268 72 262 Z"
          fill="url(#baseDeck)"
          stroke="url(#screenFrame)"
          strokeWidth="2.2"
        />

        {/* Subtle Backlit Keyboard Matrix */}
        <path
          d="M162 229 L358 254 L318 284 L122 256 Z"
          fill="#1b163b"
          stroke="#7c3aed"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Trackpad */}
        <path
          d="M188 273 L244 282 L226 297 L170 287 Z"
          fill="#14102c"
          stroke="#8b5cf6"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Sparkle Stars */}
        <circle cx="132" cy="78" r="2.2" fill="#e9d5ff" />
        <circle cx="412" cy="52" r="2.5" fill="#c4b5fd" />
        <circle cx="96" cy="212" r="2" fill="#38bdf8" />
        <circle cx="468" cy="172" r="1.8" fill="#f0abfc" />
      </svg>
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/public/landing')
      .then(setData)
      .catch(() => {});
  }, []);

  const settings = data?.settings || {};
  const segments = data?.segments || [];
  const grandContest = data?.grand_contest;
  const leaderboard = data?.leaderboard_preview || [];
  const certificates = data?.certificate_showcase || [];

  const totalPublishedTutorials = segments.reduce(
    (acc: number, s: any) => acc + (s.published_tutorials_count || 0),
    0
  );

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />

      <main className="flex-1">
        {/* PANEL 1: HOMEPAGE HERO + 4 KPI STAT CARDS */}
        <section className="relative overflow-hidden border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="absolute inset-0 pointer-events-none star-arc-overlay" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-22 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-6"
              >
                <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.08]">
                  <span className="text-zinc-950 dark:text-white block">Learn. Practice.</span>
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400 block mt-1">
                    Compete.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 max-w-xl leading-relaxed">
                  {settings.hero_subtitle ||
                    'Master HTML, CSS & JavaScript through interactive tutorials, solve multi-file challenges, earn completion badges, and compete in the Grand Contest!'}
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-violet-glow text-sm font-semibold transition-all"
                  >
                    Start Learning <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#contest"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-[#141129]/90 hover:border-emerald-400 text-sm font-semibold text-zinc-800 dark:text-zinc-200 transition-colors"
                  >
                    View Contest <ArrowRight className="w-4 h-4 text-emerald-400" />
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.06 }}
                className="lg:col-span-6"
              >
                <CyberLaptopArtwork />
              </motion.div>
            </div>

            {/* 4 Bottom Stat Cards matching Panel 1 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  val: `${Math.max(totalPublishedTutorials, 3)}+`,
                  label: 'Tutorials & Modules',
                },
                {
                  val: grandContest ? '1 Grand' : 'Scheduled',
                  label: 'Contest Arena',
                },
                {
                  val: `${Math.max(leaderboard.length, 3)}+`,
                  label: 'Active Competitors',
                },
                {
                  val: '100%',
                  label: 'Verifiable Certificates & Badges',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="monolith-card rounded-2xl p-5 text-center space-y-1 hover:border-emerald-400/50 transition-colors"
                >
                  <div className="text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-white">
                    {stat.val}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* LEARNING SEGMENTS & COMPLETION BADGE TRACKS */}
        <section id="segments" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
                <Layers className="w-3.5 h-3.5" /> Interactive Curriculum
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold mt-2">Tutorials &amp; Learning Segments</h2>
            </div>
            <Link href="/login" className="text-xs font-semibold text-emerald-400 hover:underline">
              Sign in to start tutorials &amp; quizzes →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {segments.map((seg: any, index: number) => (
              <div
                key={seg.id}
                className="monolith-card rounded-2xl p-6 flex flex-col justify-between space-y-5 hover:border-emerald-400/60 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold">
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
                        <li key={idx} className="flex items-start gap-2 text-xs text-zinc-500 dark:text-zinc-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e] shrink-0 mt-0.5" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400 truncate">
                    {seg.instructors?.map((i: any) => i.name).join(', ') || 'Vektor Faculty'}
                  </span>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full btn-violet-glow text-xs font-semibold shrink-0"
                  >
                    Start Quiz <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Completion Badges Callout Banner */}
          <div className="monolith-card rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 uppercase">
                <Crown className="w-4 h-4" /> Automatic Completion Badges
              </div>
              <h3 className="text-lg sm:text-xl font-bold">
                Complete Everything. Unlock Championship Badges &amp; Bonus Points.
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-2xl">
                Students automatically earn the <strong>Segment Specialist Badge (+40 pts)</strong> for finishing a segment, the <strong>Curriculum Master Badge (+75 pts)</strong> for completing all tutorials, and the <strong>Grand Champion Completion Badge (+150 pts)</strong> upon completing everything including the Grand Contest.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              {[
                ['Segment Badge', '+40 PTS', Award],
                ['Curriculum Master', '+75 PTS', GraduationCap],
                ['100% Grand Master', '+150 PTS', Crown],
              ].map(([title, pts, Icon]: any) => (
                <div
                  key={title}
                  className="px-3.5 py-2.5 rounded-xl border border-emerald-500/30 bg-[#161233] text-xs flex items-center gap-2.5"
                >
                  <Icon className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="font-semibold text-white">{title}</div>
                    <div className="font-mono text-[10px] text-emerald-300">{pts}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PLATFORM CAPABILITIES (Panels 2, 3, 4) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              [PlayCircle, 'Embedded Video & Resources', 'Watch YouTube tutorials in-app with downloadable PDF notes and slides.'],
              [Code2, 'Multi-File Code Runner', 'Edit index.html, style.css & script.js with one-click Run, live output, and automated tests.'],
              [Terminal, 'All Question Formats', 'MCQ, Fill in the Blank, Code Answer, Text Box, Descriptive, and File Upload.'],
              [ShieldCheck, 'Timers & Fair Play', 'Server-validated countdown timers, attempt controls, and anti-tamper grading.'],
            ].map(([Icon, title, desc]: any) => (
              <div key={title} className="monolith-card p-5 rounded-2xl space-y-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-emerald-400" />
                </div>
                <h3 className="font-bold text-sm">{title}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* PANEL 7: GRAND CONTEST CENTERED GOLDEN TROPHY SHOWCASE */}
        {grandContest && (
          <section id="contest" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            <div className="relative rounded-3xl overflow-hidden border border-emerald-500/35 bg-gradient-to-b from-[#171236] via-[#110e26] to-[#0b0919] text-zinc-100 p-8 sm:p-12 text-center shadow-portal">
              {/* Golden & Violet Confetti Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[420px] h-[220px] rounded-full bg-amber-400/15 blur-3xl"
              />

              <div className="relative z-10 max-w-3xl mx-auto space-y-6">
                {/* Glowing Golden Trophy Emblem */}
                <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-b from-amber-400/25 to-amber-600/10 border border-amber-400/45 flex items-center justify-center shadow-ember">
                  <Trophy className="w-11 h-11 text-amber-400 drop-shadow-[0_0_16px_rgba(251,191,36,0.65)]" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                    {grandContest.title || 'Grand Contest'}
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-300">
                    {grandContest.subtitle || 'The ultimate web engineering challenge awaits!'}
                  </p>
                </div>

                {/* 3 Stat Pills: Starts | Duration | Status/Marks */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                  <div className="rounded-xl border border-zinc-800 bg-[#14112b]/90 p-4">
                    <div className="text-xs text-zinc-400">Starts</div>
                    <div className="text-sm sm:text-base font-bold text-white mt-1">
                      {formatDateTime(grandContest.start_at)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-[#14112b]/90 p-4">
                    <div className="text-xs text-zinc-400">Duration</div>
                    <div className="text-sm sm:text-base font-bold text-white mt-1">
                      {Math.round((grandContest.duration_minutes || 180) / 60)} Hours ({grandContest.duration_minutes}m)
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-[#14112b]/90 p-4">
                    <div className="text-xs text-zinc-400">Arena Status</div>
                    <div className="text-sm sm:text-base font-bold text-emerald-300 uppercase mt-1">
                      {grandContest.status}
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/login"
                    className="px-8 py-3 rounded-full btn-violet-glow font-semibold text-sm transition-all"
                  >
                    Enter Contest Arena
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="px-6 py-3 rounded-full border border-zinc-700 bg-[#14112b]/80 hover:border-emerald-400 text-xs sm:text-sm font-medium text-zinc-200 transition-colors"
                  >
                    Live Standings
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* PANEL 6 & PANEL 10: LEADERBOARD PREVIEW & CERTIFICATES */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 monolith-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-lg">Leaderboard</h3>
              </div>
              <Link href="/leaderboard" className="text-xs font-semibold text-emerald-400 hover:underline">
                View Full Standings →
              </Link>
            </div>

            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((row: any, i: number) => (
                <div
                  key={row.student_id}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border ${
                    i === 0
                      ? 'bg-emerald-500/15 border-emerald-500/40'
                      : 'bg-zinc-50/70 dark:bg-[#141129]/75 border-zinc-200 dark:border-zinc-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-6 text-center font-mono font-bold text-xs">
                      {row.rank <= 2 ? (
                        <Crown
                          className={`w-4 h-4 inline ${
                            row.rank === 1 ? 'text-amber-400' : 'text-zinc-300'
                          }`}
                        />
                      ) : (
                        row.rank
                      )}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                      {row.full_name
                        ?.split(' ')
                        .map((n: string) => n[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{row.full_name}</div>
                      <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                        {row.student_code} · {row.solved_questions} solved
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-sm text-zinc-950 dark:text-white">
                      {row.total_score}
                    </div>
                    <div className="text-[10px] font-mono text-[#22c55e]">▲ Verified</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 monolith-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-lg">Certificates of Completion</h3>
                </div>
                <Link href="/verify" className="text-xs font-semibold text-emerald-400 hover:underline">
                  Verify ID →
                </Link>
              </div>

              {/* Miniature Ornate Certificate Preview Card matching Panel 10 */}
              <div className="rounded-xl p-5 bg-gradient-to-br from-[#f8f7ff] via-white to-[#ede9fe] text-zinc-900 border-2 border-emerald-400/50 shadow-lg text-center space-y-2 relative overflow-hidden">
                <div className="text-[10px] font-mono uppercase tracking-widest text-violet-700 font-bold">
                  Vektor Official Credential
                </div>
                <div className="text-base font-extrabold text-zinc-900">
                  Certificate of Completion
                </div>
                <div className="text-[11px] text-zinc-500">Awarded to</div>
                <div className="text-sm font-bold text-violet-800">Zara Tasnim</div>
                <div className="text-[11px] text-zinc-600">
                  for completing HTML &amp; CSS Layout Architecture
                </div>
                <div className="pt-2 flex items-center justify-center">
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 font-mono text-[10px] font-semibold">
                    ID: VKTR-2026-DEMO0001
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                {certificates.slice(0, 2).map((c: any) => (
                  <div
                    key={c.id}
                    className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-[#141129] flex items-center justify-between text-xs"
                  >
                    <span className="font-medium">{c.title_text}</span>
                    <span className="font-mono text-[11px] text-emerald-400">
                      {c.certificate_type.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Link
              href="/verify?code=VKTR-2026-DEMO0001"
              className="block text-center py-2.5 rounded-full btn-violet-glow text-xs font-semibold transition-all"
            >
              Verify Sample Certificate PDF
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
