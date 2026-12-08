'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  Bell,
  BookOpen,
  CheckSquare,
  Code2,
  Cpu,
  Download,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  GraduationCap,
  Layers,
  LogOut,
  Mail,
  Moon,
  PlaySquare,
  ScrollText,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';

/**
 * CodeSphere Blue `</>` Emblem matching `cdbt.png` top bar, sidebar, and footer.
 */
export function MonolithMark({ size = 34, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 42 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="csBracketLeft" x1="4" y1="10" x2="18" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="csBracketRight" x1="24" y1="10" x2="38" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="csSlash" x1="25" y1="8" x2="17" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      {/* Left Angle Bracket < */}
      <path
        d="M15.5 11.5L6.5 21L15.5 30.5"
        stroke="url(#csBracketLeft)"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right Angle Bracket > */}
      <path
        d="M26.5 11.5L35.5 21L26.5 30.5"
        stroke="url(#csBracketRight)"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Forward Slash / */}
      <path
        d="M23.8 9.5L18.2 32.5"
        stroke="url(#csSlash)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PublicNavbar({ settingsOverride }: { settingsOverride?: Record<string, any> }) {
  const { user, theme, toggleTheme } = useApp();
  const pathname = usePathname();
  const [cms, setCms] = useState<Record<string, any>>(settingsOverride || {});

  useEffect(() => {
    if (settingsOverride) {
      setCms(settingsOverride);
      return;
    }
    apiFetch('/public/landing')
      .then((res) => {
        if (res?.settings) setCms(res.settings);
      })
      .catch(() => {});
  }, [settingsOverride]);

  const brandName = cms?.platform_name || 'CodeSphere';
  const brandSubline = cms?.platform_subline || 'Learn  •  Practice  •  Compete';

  const dashboardHref =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'instructor'
      ? '/instructor'
      : '/student';

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/90 dark:border-[#1c294a] bg-white/90 dark:bg-[#080d1f]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <MonolithMark size={34} />
            <span className="text-lg sm:text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
              {brandName}
            </span>
          </Link>
          <span className="hidden lg:inline-block h-5 w-px bg-zinc-200 dark:bg-zinc-800" />
          <span className="hidden lg:inline-block text-xs font-medium text-zinc-500 dark:text-zinc-400 tracking-wide">
            {brandSubline}
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300">
          {[
            { href: '/', label: 'Home' },
            { href: '/#segments', label: 'Tutorials' },
            { href: '/#contest', label: 'Contest' },
            { href: '/leaderboard', label: 'Leaderboard' },
            { href: '/about', label: 'About' },
            { href: '/developer', label: 'Developer' },
          ].map((link) => {
            const isHome = link.href === '/' && pathname === '/';
            const isExact = link.href !== '/' && pathname === link.href;
            const active = isHome || isExact;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative py-1 transition-colors ${
                  active
                    ? 'text-emerald-600 dark:text-white font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-emerald-500'
                    : 'hover:text-emerald-600 dark:hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-[#24345c] bg-zinc-100/80 dark:bg-[#101935] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500/60 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-emerald-300" />
                <span className="text-[11px] font-medium hidden sm:inline">Dark</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-[11px] font-medium hidden sm:inline">Light</span>
              </>
            )}
          </button>

          {user ? (
            <Link
              href={dashboardHref}
              className="px-4 py-2 rounded-lg btn-royal text-xs sm:text-sm font-semibold transition-all"
            >
              {user.role === 'admin' ? 'Admin Panel' : user.role === 'instructor' ? 'Instructor Hub' : 'Dashboard'}
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-5 py-2 rounded-lg btn-royal text-xs sm:text-sm font-semibold transition-all"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter({ settingsOverride }: { settingsOverride?: Record<string, any> }) {
  const [cms, setCms] = useState<Record<string, any>>(settingsOverride || {});

  useEffect(() => {
    if (settingsOverride) {
      setCms(settingsOverride);
      return;
    }
    apiFetch('/public/landing')
      .then((res) => {
        if (res?.settings) setCms(res.settings);
      })
      .catch(() => {});
  }, [settingsOverride]);

  const brandName = cms?.platform_name || 'CodeSphere';
  const motto = cms?.footer_motto || 'Built for Learners. Designed for Champions.';
  const desc =
    cms?.footer_description ||
    'A premium learning platform for HTML, CSS & JavaScript with interactive challenges, verifiable certificates, and a grand contest.';
  const badges: string[] =
    Array.isArray(cms?.footer_badges) && cms.footer_badges.length > 0
      ? cms.footer_badges
      : [
          'Interactive Coding',
          'Video Lessons',
          'Multi-format Questions',
          'Leaderboards',
          'Certificates',
          'Achievements',
          'Secure Platform',
          'CSV Management',
        ];

  const badgeIcons = [Code2, PlaySquare, CheckSquare, Trophy, GraduationCap, Award, ShieldCheck, FileSpreadsheet];

  return (
    <footer className="mt-20 border-t border-zinc-200 dark:border-[#1c294a] bg-white dark:bg-[#070b19]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Bottom-Row Key Features Grid + Brand Wave Banner matching `cdbt.png` */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 monolith-card p-6 flex flex-col justify-between">
            <div className="text-sm font-bold text-zinc-900 dark:text-white mb-4">Key Features</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {badges.map((label, idx) => {
                const Icon = badgeIcons[idx % badgeIcons.length];
                return (
                  <div
                    key={`${label}-${idx}`}
                    className="flex items-center gap-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-200"
                  >
                    <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="leading-tight">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dark Navy Wave Brand Card (`</> CodeSphere — Built for Learners. Designed for Champions.`) */}
          <div className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#080e24] via-[#0c183d] to-[#112459] border border-[#1e3570] p-7 flex flex-col items-center justify-center text-center shadow-lg">
            <svg
              className="absolute bottom-0 inset-x-0 w-full h-20 opacity-35 pointer-events-none"
              viewBox="0 0 400 90"
              preserveAspectRatio="none"
            >
              <path
                d="M0,55 C90,20 175,85 280,45 C340,22 375,40 400,30 L400,90 L0,90 Z"
                fill="#1d4ed8"
              />
            </svg>
            <div className="relative z-10 flex items-center gap-2.5 mb-2">
              <MonolithMark size={36} />
              <span className="text-2xl font-bold text-white tracking-tight">{brandName}</span>
            </div>
            <p className="relative z-10 text-xs sm:text-sm text-blue-100/85 font-medium">
              {motto}
            </p>
          </div>
        </div>

        {/* Navigation Links Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pt-6 border-t border-zinc-200/80 dark:border-[#1c294a] text-sm">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-zinc-900 dark:text-white">
              <MonolithMark size={26} />
              <span>{brandName}</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{desc}</p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-zinc-400 text-xs">
              <li><Link href="/about" className="hover:text-emerald-600 dark:hover:text-emerald-400">About {brandName}</Link></li>
              <li><Link href="/rules" className="hover:text-emerald-600 dark:hover:text-emerald-400">Contest Rules</Link></li>
              <li><Link href="/leaderboard" className="hover:text-emerald-600 dark:hover:text-emerald-400">Leaderboard</Link></li>
              <li><Link href="/verify" className="hover:text-emerald-600 dark:hover:text-emerald-400">Verify Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white mb-3">
              Creator &amp; Support
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-zinc-400 text-xs">
              <li><Link href="/developer" className="hover:text-emerald-600 dark:hover:text-emerald-400">Meet the Developer</Link></li>
              <li><Link href="/contact" className="hover:text-emerald-600 dark:hover:text-emerald-400">Contact Operations</Link></li>
              <li><Link href="/login" className="hover:text-emerald-600 dark:hover:text-emerald-400">Participant Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white mb-3">
              Legal &amp; Access
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-zinc-400 text-xs">
              <li><Link href="/privacy" className="hover:text-emerald-600 dark:hover:text-emerald-400">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-emerald-600 dark:hover:text-emerald-400">Terms of Participation</Link></li>
              <li className="text-zinc-400 font-mono text-[11px] pt-1">Admin-Provisioned Accounts</li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function RoleAppShell({
  role,
  children,
}: {
  role: 'student' | 'instructor' | 'admin';
  children: React.ReactNode;
}) {
  const { user, loadingUser, logout, theme, toggleTheme } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [brandName, setBrandName] = useState('CodeSphere');

  useEffect(() => {
    apiFetch('/public/landing')
      .then((res) => {
        if (res?.settings?.platform_name) setBrandName(res.settings.platform_name);
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!loadingUser) {
      if (!user) {
        router.replace('/login');
      } else if (role === 'admin' && user.role !== 'admin') {
        router.replace(user.role === 'instructor' ? '/instructor' : '/student');
      } else if (role === 'instructor' && user.role === 'student') {
        router.replace('/student');
      }
    }
  }, [loadingUser, user, role, router]);

  if (loadingUser || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center font-mono text-xs text-emerald-500 bg-[#070b19]">
        Synchronizing workspace session &amp; permissions...
      </div>
    );
  }

  const studentNav = [
    { href: '/student', label: 'Dashboard', icon: Gauge },
    { href: '/student/segments', label: 'My Segments', icon: Layers },
    { href: '/student/playground', label: 'Coding Playground', icon: Code2 },
    { href: '/student/contests', label: 'Grand Contest', icon: Trophy },
    { href: '/student/leaderboard', label: 'Leaderboard', icon: Award },
    { href: '/student/certificates', label: 'Certificates', icon: GraduationCap },
    { href: '/student/achievements', label: 'Achievements', icon: Sparkles },
    { href: '/student/submissions', label: 'Submissions', icon: ScrollText },
    { href: '/student/notifications', label: 'Notifications', icon: Bell },
    { href: '/student/profile', label: 'Settings', icon: Settings },
  ];

  const instructorNav = [
    { href: '/instructor', label: 'Dashboard', icon: Gauge },
    { href: '/instructor/tutorials', label: 'Tutorials & Resources', icon: BookOpen },
    { href: '/instructor/submissions', label: 'Evaluations', icon: UserCheck },
    { href: '/instructor/certificates', label: 'Certificates', icon: GraduationCap },
    { href: '/student/playground', label: 'Coding Playground', icon: Terminal },
  ];

  const adminNav = [
    { href: '/admin', label: 'Overview & CMS Hub', icon: Gauge },
    { href: '/admin/settings', label: 'Site Content & Pages', icon: Settings },
    { href: '/admin/segments', label: 'Segments', icon: FolderKanban },
    { href: '/admin/curriculum', label: 'Tutorials & Questions', icon: BookOpen },
    { href: '/admin/contests', label: 'Grand Contest & Bank', icon: Trophy },
    { href: '/admin/certificates', label: 'PDF Certificates', icon: GraduationCap },
    { href: '/admin/students', label: 'Students', icon: Users },
    { href: '/admin/imports', label: 'CSV Import', icon: FileSpreadsheet },
    { href: '/admin/staff', label: 'Instructors & Staff', icon: Shield },
    { href: '/instructor/submissions', label: 'Evaluations Queue', icon: UserCheck },
    { href: '/admin/achievements', label: 'Badges & Quests', icon: Sparkles },
    { href: '/admin/announcements', label: 'Announcements & Email', icon: Mail },
    { href: '/admin/exports', label: 'Export CSV', icon: Download },
    { href: '/admin/audit', label: 'Audit Logs', icon: Cpu },
  ];

  const navItems =
    role === 'admin' ? adminNav : role === 'instructor' ? instructorNav : studentNav;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row tech-grid-bg">
      {/* Deep Navy CodeSphere Sidebar matching `cdbt.png` Student Dashboard Panel */}
      <aside className="w-full lg:w-64 shrink-0 bg-gradient-to-b from-[#132959] via-[#10224c] to-[#0b1838] text-white border-b lg:border-b-0 lg:border-r border-[#1f3a75] flex flex-col shadow-xl">
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-sm">
            <MonolithMark size={28} />
            <span className="tracking-tight font-bold text-base text-white">{brandName}</span>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-blue-500/25 border border-blue-400/40 text-blue-200">
              {role}
            </span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title="Toggle Light / Dark Mode"
            className="p-1.5 rounded-full border border-white/15 bg-white/5 text-blue-200 hover:bg-white/15 transition-colors"
          >
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5 text-blue-200" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
          </button>
        </div>

        <nav className="flex-1 p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== '/student' &&
                item.href !== '/instructor' &&
                item.href !== '/admin' &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'bg-[#2563eb] text-white font-semibold shadow-md shadow-blue-950/40'
                    : 'text-blue-100/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-blue-300/75'}`} />
                <span>{item.label}</span>
                {item.href === '/student/notifications' && user.unread_notifications > 0 && (
                  <span className="ml-auto px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-amber-400 text-zinc-950 font-bold">
                    {user.unread_notifications}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block p-3.5 border-t border-white/10 space-y-2.5">
          <div className="flex items-center gap-2.5 px-1.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3b82f6] to-[#1d4ed8] flex items-center justify-center text-white text-xs font-bold shrink-0 border border-white/20">
              {user.full_name
                ?.split(' ')
                .map((n: string) => n[0])
                .slice(0, 2)
                .join('') || 'CS'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
              <div className="text-[11px] font-mono text-blue-200/70 truncate">
                {user.student_profile?.student_code || user.email}
              </div>
            </div>
          </div>
          {user.role === 'admin' && role !== 'admin' && (
            <Link
              href="/admin"
              className="block w-full text-center px-3 py-1.5 rounded-lg bg-blue-500/20 text-xs text-blue-100 hover:bg-blue-500/30 border border-blue-400/30"
            >
              Return to Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/login');
            }}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-white/5 text-xs text-blue-100/85 hover:bg-white/15 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
