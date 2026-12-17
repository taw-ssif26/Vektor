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
import { RoleShellSkeleton } from '@/components/DataStates';

/**
 * Botanical Pine & Sage `</>` Emblem (`#DAF1DE`, `#8EB69B`, `#235347`).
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
          <stop offset="0%" stopColor="#8EB69B" />
          <stop offset="100%" stopColor="#235347" />
        </linearGradient>
        <linearGradient id="csBracketRight" x1="24" y1="10" x2="38" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8EB69B" />
          <stop offset="100%" stopColor="#163832" />
        </linearGradient>
        <linearGradient id="csSlash" x1="25" y1="8" x2="17" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DAF1DE" />
          <stop offset="100%" stopColor="#8EB69B" />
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
  const { user, loadingUser, logout, toast, theme, toggleTheme } = useApp();
  const pathname = usePathname();
  const router = useRouter();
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
    <header className="sticky top-0 z-40 border-b border-zinc-200/90 dark:border-[#235347]/70 bg-white/90 dark:bg-[#051F20]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <MonolithMark size={34} />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#051F20] dark:text-[#DAF1DE]">
              {brandName}
            </span>
          </Link>
          <span className="hidden lg:inline-block h-5 w-px bg-zinc-200 dark:bg-[#235347]" />
          <span className="hidden lg:inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500 dark:text-[#8EB69B]">
            {brandSubline}
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-[#8EB69B]">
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
                    ? 'text-[#235347] dark:text-[#DAF1DE] font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-[#235347] dark:after:bg-[#8EB69B]'
                    : 'hover:text-[#051F20] dark:hover:text-[#DAF1DE]'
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-[#235347] bg-[#EBF5EE] dark:bg-[#0B2B26] text-[#163832] dark:text-[#DAF1DE] hover:border-[#8EB69B] transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-[#8EB69B]" />
                <span className="text-[11px] font-mono font-medium hidden sm:inline">Dark</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-[#235347]" />
                <span className="text-[11px] font-mono font-medium hidden sm:inline">Light</span>
              </>
            )}
          </button>

          {loadingUser ? (
            <div className="h-9 w-24 rounded-lg skeleton-shimmer" />
          ) : user ? (
            <div className="flex items-center gap-2">
              <Link
                href={dashboardHref}
                className="px-4 py-2 rounded-lg btn-royal text-xs sm:text-sm font-semibold transition-all"
              >
                {user.role === 'admin'
                  ? 'Admin Panel'
                  : user.role === 'instructor'
                  ? 'Instructor Hub'
                  : 'Dashboard'}
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  toast('Signed out successfully.', 'info');
                  router.push('/');
                }}
                title="Log out"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs sm:text-sm font-medium text-[#051F20] dark:text-[#DAF1DE] hover:border-red-500/60 hover:text-red-600 dark:hover:text-red-300 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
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
  const { user, logout, toast } = useApp();
  const router = useRouter();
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
    <footer className="mt-20 border-t border-zinc-200 dark:border-[#235347]/70 bg-white dark:bg-[#051F20]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Bottom-Row Key Features Grid + Botanical Pine Wave Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 monolith-card p-6 flex flex-col justify-between">
            <div className="font-display text-sm font-bold text-[#051F20] dark:text-[#DAF1DE] mb-4">
              Key Platform Capabilities
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {badges.map((label, idx) => {
                const Icon = badgeIcons[idx % badgeIcons.length];
                return (
                  <div
                    key={`${label}-${idx}`}
                    className="flex items-center gap-2.5 text-xs font-medium text-[#163832] dark:text-[#DAF1DE]"
                  >
                    <span className="w-7 h-7 rounded-lg bg-[#DAF1DE]/70 dark:bg-[#235347]/50 border border-[#8EB69B]/60 dark:border-[#8EB69B]/35 flex items-center justify-center text-[#163832] dark:text-[#DAF1DE] shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="leading-tight">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deep Obsidian-Pine Brand Wave Card (`#051F20` -> `#0B2B26` -> `#163832` -> `#235347`) */}
          <div className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#051F20] via-[#0B2B26] to-[#163832] border border-[#235347] p-7 flex flex-col items-center justify-center text-center shadow-lg">
            <svg
              className="absolute bottom-0 inset-x-0 w-full h-20 opacity-45 pointer-events-none"
              viewBox="0 0 400 90"
              preserveAspectRatio="none"
            >
              <path
                d="M0,55 C90,20 175,85 280,45 C340,22 375,40 400,30 L400,90 L0,90 Z"
                fill="#235347"
              />
            </svg>
            <div className="relative z-10 flex items-center gap-2.5 mb-2">
              <MonolithMark size={36} />
              <span className="font-display text-2xl font-bold text-[#DAF1DE] tracking-tight">{brandName}</span>
            </div>
            <p className="relative z-10 editorial-serif italic text-base sm:text-lg text-[#8EB69B]">
              {motto}
            </p>
          </div>
        </div>

        {/* Navigation Links Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pt-6 border-t border-zinc-200/80 dark:border-[#163832] text-sm">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 font-display font-bold text-[#051F20] dark:text-[#DAF1DE]">
              <MonolithMark size={26} />
              <span>{brandName}</span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-[#8EB69B] leading-relaxed">{desc}</p>
          </div>

          <div>
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#051F20] dark:text-[#DAF1DE] mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-[#8EB69B] text-xs">
              <li><Link href="/about" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">About {brandName}</Link></li>
              <li><Link href="/rules" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Contest Rules</Link></li>
              <li><Link href="/leaderboard" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Leaderboard</Link></li>
              <li><Link href="/verify" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Verify Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#051F20] dark:text-[#DAF1DE] mb-3">
              Creator &amp; Support
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-[#8EB69B] text-xs">
              <li><Link href="/developer" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Meet the Developer</Link></li>
              <li><Link href="/contact" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Contact Operations</Link></li>
              {user ? (
                <>
                  <li>
                    <Link
                      href={
                        user.role === 'admin'
                          ? '/admin'
                          : user.role === 'instructor'
                          ? '/instructor'
                          : '/student'
                      }
                      className="hover:text-[#235347] dark:hover:text-[#DAF1DE]"
                    >
                      Go to Dashboard
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        toast('Signed out successfully.', 'info');
                        router.push('/');
                      }}
                      className="hover:text-red-600 dark:hover:text-red-300 text-left"
                    >
                      Sign Out
                    </button>
                  </li>
                </>
              ) : (
                <li><Link href="/login" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Participant Login</Link></li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#051F20] dark:text-[#DAF1DE] mb-3">
              Legal &amp; Access
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-[#8EB69B] text-xs">
              <li><Link href="/privacy" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#235347] dark:hover:text-[#DAF1DE]">Terms of Participation</Link></li>
              <li className="text-zinc-500 dark:text-[#8EB69B]/75 font-mono text-[11px] pt-1">Admin-Provisioned Accounts</li>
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
  const { user, loadingUser, logout, toast, theme, toggleTheme } = useApp();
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
    return <RoleShellSkeleton />;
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
      {/* Deep Botanical Pine Sidebar (`#051F20` -> `#0B2B26` -> `#163832`) */}
      <aside className="w-full lg:w-64 shrink-0 bg-gradient-to-b from-[#0B2B26] via-[#082320] to-[#051F20] text-[#DAF1DE] border-b lg:border-b-0 lg:border-r border-[#235347]/80 flex flex-col shadow-xl">
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#235347]/70">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-sm">
            <MonolithMark size={28} />
            <span className="font-display tracking-tight font-bold text-base text-[#DAF1DE]">{brandName}</span>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#235347]/65 border border-[#8EB69B]/40 text-[#DAF1DE]">
              {role}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle Light / Dark Mode"
              className="p-1.5 rounded-full border border-[#235347] bg-[#163832]/60 text-[#DAF1DE] hover:border-[#8EB69B] transition-colors"
            >
              {theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-[#8EB69B]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-300" />
              )}
            </button>

            <button
              type="button"
              onClick={async () => {
                await logout();
                toast('Signed out successfully.', 'info');
                router.push('/login');
              }}
              title="Log out"
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#235347] bg-[#163832]/70 text-xs font-medium text-[#DAF1DE] hover:border-red-400/70 hover:text-red-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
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
                    ? 'bg-[#235347] text-[#DAF1DE] font-semibold border border-[#8EB69B]/45 shadow-md shadow-black/30'
                    : 'text-[#8EB69B] hover:bg-[#163832]/80 hover:text-[#DAF1DE]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#DAF1DE]' : 'text-[#8EB69B]'}`} />
                <span>{item.label}</span>
                {item.href === '/student/notifications' && user.unread_notifications > 0 && (
                  <span className="ml-auto px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-[#DAF1DE] text-[#051F20] font-bold">
                    {user.unread_notifications}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block p-3.5 border-t border-[#235347]/70 space-y-2.5">
          <div className="flex items-center gap-2.5 px-1.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#8EB69B] to-[#235347] flex items-center justify-center text-[#051F20] text-xs font-bold shrink-0 border border-[#DAF1DE]/40">
              {user.full_name
                ?.split(' ')
                .map((n: string) => n[0])
                .slice(0, 2)
                .join('') || 'CS'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#DAF1DE] truncate">{user.full_name}</div>
              <div className="text-[11px] font-mono text-[#8EB69B] truncate">
                {user.student_profile?.student_code || user.email}
              </div>
            </div>
          </div>
          {user.role === 'admin' && role !== 'admin' && (
            <Link
              href="/admin"
              className="block w-full text-center px-3 py-1.5 rounded-lg bg-[#235347]/60 text-xs text-[#DAF1DE] hover:bg-[#235347] border border-[#8EB69B]/35"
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
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#235347] bg-[#163832]/50 text-xs text-[#DAF1DE] hover:bg-[#235347] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        <div className="hidden lg:flex items-center justify-between pb-4 mb-5 border-b border-zinc-200/80 dark:border-[#235347]/65">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DAF1DE]/75 dark:bg-[#163832] border border-[#8EB69B]/55 dark:border-[#235347] font-mono uppercase text-[10px] tracking-wider font-semibold text-[#163832] dark:text-[#DAF1DE]">
              {user.role} workspace
            </span>
            <span className="text-zinc-500 dark:text-[#8EB69B] font-medium">
              Signed in as <strong className="text-[#051F20] dark:text-[#DAF1DE]">{user.full_name}</strong>
              {user.student_profile?.student_code ? ` (${user.student_profile.student_code})` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {user.role === 'admin' && role !== 'admin' && (
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs font-semibold text-[#051F20] dark:text-[#DAF1DE] hover:border-[#8EB69B] transition-colors"
              >
                Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={async () => {
                await logout();
                toast('Signed out successfully.', 'info');
                router.push('/login');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs font-semibold text-[#051F20] dark:text-[#DAF1DE] hover:border-red-500/60 hover:text-red-600 dark:hover:text-red-300 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
