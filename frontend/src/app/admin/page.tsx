'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, Download, FileSpreadsheet, ShieldCheck, Users } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';

export default function AdminCommandCenterPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/admin/overview')
      .then(setData)
      .catch(() => {});
  }, []);

  const k = data?.kpis || {};
  const sys = data?.system_status || {};

  return (
    <div className="space-y-7">
      {/* Header Row matching Panel 8: "Dashboard" + "Export CSV" */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-400">
            Centralized Control
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">Dashboard</h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/students"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-[#141129] hover:border-emerald-400 text-xs font-medium transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-emerald-400" /> Provision User
          </Link>
          <Link
            href="/admin/imports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-violet-glow text-white text-xs font-semibold"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Import
          </Link>
          <Link
            href="/admin/exports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-500/40 bg-[#141129] text-zinc-100 hover:border-emerald-400 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
          </Link>
        </div>
      </div>

      {/* 3 Large Primary Stat Cards matching Panel 8 + 3 Secondary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          ['Total Users', (k.total_students ?? 0) + (k.total_instructors ?? 0), `${k.active_students ?? 0} active students · ${k.total_instructors ?? 0} staff`],
          ['Tutorials', k.published_tutorials ?? 0, `${k.active_segments ?? 0} active segments · ${k.total_questions ?? 0} questions`],
          ['Ongoing Contest', k.active_contests ?? 0, `${k.total_submissions ?? 0} submissions · ${k.certificates_issued ?? 0} certificates`],
        ].map(([label, val, sub]) => (
          <div
            key={String(label)}
            className="monolith-card rounded-2xl p-6 space-y-1.5"
          >
            <div className="text-3xl sm:text-4xl font-extrabold font-mono text-zinc-950 dark:text-white">
              {val}
            </div>
            <div className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">{label}</div>
            <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">{sub}</div>
          </div>
        ))}
      </div>

      {/* PANEL 8 SPLIT: RECENT ACTIVITY + GLOWING PURPLE ANALYTICS AREA CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 monolith-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" /> Recent Activity
            </h2>
            <Link href="/admin/audit" className="text-xs font-semibold text-emerald-400 hover:underline">
              All Logs →
            </Link>
          </div>

          <div className="space-y-2.5">
            {(data?.recent_audit_logs || []).slice(0, 5).map((lg: any) => (
              <div
                key={lg.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-[#141129]/80 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {lg.action} <span className="text-zinc-400 font-normal">({lg.entity_type})</span>
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
                      {lg.actor_email}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                  {formatDateTime(lg.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Glowing Purple Analytics Trend Chart + Segment & Infra Breakdown */}
        <div className="lg:col-span-6 monolith-card rounded-2xl p-6 space-y-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">Platform Engagement &amp; Submissions</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono text-[11px]">
                {k.pending_evaluations ?? 0} Pending Evals
              </span>
            </div>

            {/* Neon Violet Area Line Chart matching Panel 8 */}
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/90 bg-[#0d0b1e] p-4">
              <svg viewBox="0 0 440 130" className="w-full h-32 overflow-visible">
                <defs>
                  <linearGradient id="violetArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Subtle Grid Lines */}
                <line x1="0" y1="30" x2="440" y2="30" stroke="#252048" strokeDasharray="4 4" />
                <line x1="0" y1="70" x2="440" y2="70" stroke="#252048" strokeDasharray="4 4" />
                <line x1="0" y1="110" x2="440" y2="110" stroke="#252048" />
                {/* Area Fill */}
                <path
                  d="M10,104 L75,86 L140,94 L205,64 L270,74 L345,42 L425,22 L425,115 L10,115 Z"
                  fill="url(#violetArea)"
                />
                {/* Glowing Line */}
                <path
                  d="M10,104 L75,86 L140,94 L205,64 L270,74 L345,42 L425,22"
                  fill="none"
                  stroke="#c084fc"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {[
                  [10, 104],
                  [75, 86],
                  [140, 94],
                  [205, 64],
                  [270, 74],
                  [345, 42],
                  [425, 22],
                ].map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="4"
                    fill="#f5f3ff"
                    stroke="#8b5cf6"
                    strokeWidth="2.2"
                  />
                ))}
              </svg>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-mono uppercase text-zinc-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Active Segment Enrollment &amp; Telemetry
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(data?.segment_breakdown || []).map((s: any) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#141129] text-xs"
                >
                  <div className="font-semibold truncate">{s.name}</div>
                  <div className="font-mono text-[10px] text-emerald-400 mt-0.5">
                    {s.students_enrolled} users · {s.tutorials_count} tuts
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 pt-1 text-[10px] font-mono text-zinc-400">
              {Object.entries(sys).map(([key, val]) => (
                <span key={key}>
                  {key.replace('_', ' ')}: <strong className="text-[#22c55e]">{String(val)}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
