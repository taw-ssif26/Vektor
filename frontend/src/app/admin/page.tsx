'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Download,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  Mail,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { CardGridSkeleton, StatCardsSkeleton } from '@/components/DataStates';

export default function AdminCommandCenterPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch('/admin/overview')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const k = data?.kpis || {};
  const sys = data?.system_status || {};

  const cmsTiles = [
    {
      href: '/admin/settings',
      title: 'Site Content & Pages',
      desc: 'Edit Hero headlines, CTA buttons, 4 stat cards, footer features, About/Rules/Privacy/Terms, and Developer profile.',
      icon: Settings,
      badge: 'Full CMS',
    },
    {
      href: '/admin/segments',
      title: 'Learning Segments',
      desc: 'Create, edit, reorder, and delete HTML, CSS & JavaScript learning tracks and assign instructors.',
      icon: FolderKanban,
      badge: `${k.active_segments ?? 0} Active`,
    },
    {
      href: '/admin/curriculum',
      title: 'Tutorials & Questions Studio',
      desc: 'Create & edit tutorials, YouTube lessons, downloadable PDF resources, and all 6 question formats.',
      icon: BookOpen,
      badge: `${k.published_tutorials ?? 0} Tutorials`,
    },
    {
      href: '/admin/contests',
      title: 'Grand Contest & Problem Bank',
      desc: 'Create & edit contests, schedules, countdowns, eligibility rules, and contest problems.',
      icon: Trophy,
      badge: `${k.active_contests ?? 0} Active`,
    },
    {
      href: '/admin/certificates',
      title: 'Designer PDF Certificates',
      desc: 'Upload your graphic designer’s PDF/PNG templates, calibrate text coordinates with live PDF preview, and issue awards.',
      icon: GraduationCap,
      badge: `${k.certificates_issued ?? 0} Issued`,
    },
    {
      href: '/admin/students',
      title: 'Students & Provisioning',
      desc: 'Provision student accounts, edit profiles/IDs/passwords/scores, assign segments, or import via CSV.',
      icon: Users,
      badge: `${k.total_students ?? 0} Students`,
    },
    {
      href: '/admin/staff',
      title: 'Instructors & Staff RBAC',
      desc: 'Create, edit, reset passwords, and scope instructors or administrators to segments.',
      icon: Shield,
      badge: `${k.total_instructors ?? 0} Staff`,
    },
    {
      href: '/admin/achievements',
      title: 'Completion Badges & Quests',
      desc: 'Customize all completion badges, bonus point weights, side quests, and secret Easter eggs.',
      icon: Sparkles,
      badge: 'Gamification',
    },
    {
      href: '/admin/announcements',
      title: 'Announcements & Email HTML',
      desc: 'Publish/edit platform alerts and customize Brevo HTML email templates with live preview.',
      icon: Mail,
      badge: 'Comms',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
            CodeSphere Control Plane
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">Admin Command &amp; Content Hub</h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Zero hardcoded content — every public page, curriculum item, contest, badge, email, and designer PDF certificate is editable here.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/students"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] bg-white dark:bg-[#0B2B26] hover:border-emerald-500 text-xs font-semibold transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Add Student
          </Link>
          <Link
            href="/admin/imports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Import
          </Link>
          <Link
            href="/admin/exports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] bg-white dark:bg-[#0B2B26] hover:border-emerald-500 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Export CSV
          </Link>
        </div>
      </div>

      {/* KPI Summary Strip */}
      {loading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Total Students', k.total_students ?? 0, `${k.active_students ?? 0} active · ${k.invited_students ?? 0} invited`],
            ['Published Tutorials', k.published_tutorials ?? 0, `${k.active_segments ?? 0} segments · ${k.total_questions ?? 0} questions`],
            ['Submissions & Evals', k.total_submissions ?? 0, `${k.pending_evaluations ?? 0} awaiting manual review`],
            ['Issued Certificates', k.certificates_issued ?? 0, `${k.active_contests ?? 0} active contests`],
          ].map(([label, val, sub]) => (
            <div key={String(label)} className="monolith-card p-5 space-y-1">
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-zinc-950 dark:text-white">
                {val}
              </div>
              <div className="text-xs font-bold text-zinc-700 dark:text-zinc-200">{label}</div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Universal Content Management Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Manage &amp; Edit Platform Content
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cmsTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="monolith-card p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/70 transition-all group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-blue-500/15 border border-emerald-200 dark:border-blue-400/30 flex items-center justify-center text-emerald-600 dark:text-blue-300">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-[#163832] text-[11px] font-mono text-zinc-600 dark:text-blue-200">
                      {tile.badge}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm sm:text-base flex items-center justify-between group-hover:text-emerald-600 dark:group-hover:text-blue-300 transition-colors">
                    <span>{tile.title}</span>
                    <ArrowUpRight className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{tile.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Audit & System Status Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 monolith-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Recent Administrative Audit Trail
            </h2>
            <Link href="/admin/audit" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
              Full Audit Log →
            </Link>
          </div>

          {(data?.recent_audit_logs || []).length === 0 ? (
            <div className="text-xs text-zinc-500 py-6 text-center border border-dashed border-zinc-200 dark:border-[#235347] rounded-xl">
              Clean platform state — administrative actions will be recorded here automatically.
            </div>
          ) : (
            <div className="space-y-2">
              {(data?.recent_audit_logs || []).slice(0, 6).map((lg: any) => (
                <div
                  key={lg.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-zinc-200/80 dark:border-[#235347] bg-zinc-50/70 dark:bg-[#0B2B26]/70 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {lg.action} <span className="text-zinc-400 font-normal">({lg.entity_type})</span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 truncate">{lg.actor_email}</div>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                    {formatDateTime(lg.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 monolith-card p-6 space-y-4">
          <h2 className="font-bold text-base">Infrastructure &amp; Security Diagnostics</h2>
          <div className="space-y-2.5 text-xs">
            {[
              ['Registration Policy', 'Strict Invite-Only (Public Signup Blocked)'],
              ['Browser Code Sandbox', 'Isolated Client-Side iframe (Zero Server Exec)'],
              ['Email Provider (Brevo)', sys.brevo_configured ? 'Connected' : 'Local Outbox Log Mode'],
              [
                'Storage Engine',
                sys.neon_storage_configured
                  ? `Neon Object Storage (${sys.storage_bucket})`
                  : sys.r2_configured
                  ? `Cloudflare R2 (${sys.storage_bucket})`
                  : 'Signed Local Vault (Set AWS_ENDPOINT_URL_S3 for Neon)',
              ],
              ['Designer PDF Engine', 'Vector pypdf Overlay + ReportLab Ready'],
            ].map(([kLabel, vLabel]) => (
              <div
                key={String(kLabel)}
                className="flex items-center justify-between py-2 border-b border-zinc-200/70 dark:border-[#235347] last:border-b-0"
              >
                <span className="text-zinc-500 dark:text-zinc-400">{kLabel}</span>
                <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-200">{vLabel}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
