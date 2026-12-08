'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  Bell,
  BookOpen,
  Code2,
  Cpu,
  Download,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  Globe,
  GraduationCap,
  Layers,
  LogOut,
  Mail,
  Moon,
  ScrollText,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Terminal,
  Trophy,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

/**
 * Glowing 3D Violet-Indigo Code Hexagon Emblem (`</>`) matching the Visual Direction Header.
 */
export function MonolithMark({ size = 34, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hexOuter" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="50%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id="hexInner" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#271b52" />
          <stop offset="100%" stopColor="#120e29" />
        </linearGradient>
      </defs>
      {/* Glowing Outer Hexagon */}
      <polygon
        points="20,2.5 35.5,11.2 35.5,28.8 20,37.5 4.5,28.8 4.5,11.2"
        fill="url(#hexOuter)"
      />
      {/* Faceted Dark Inner Core */}
      <polygon
        points="20,5.2 33,12.6 33,27.4 20,34.8 7,27.4 7,12.6"
        fill="url(#hexInner)"
        stroke="#c4b5fd"
        strokeOpacity="0.35"
        strokeWidth="0.8"
      />
      {/* Crisp </> Code Brackets */}
      <path
        d="M15.8 15.5L11.5 20L15.8 24.5"
        stroke="#e9d5ff"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24.2 15.5L28.5 20L24.2 24.5"
        stroke="#a78bfa"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21.8 13.8L18.2 26.2"
        stroke="#c084fc"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PublicNavbar() {
  const { user, theme, toggleTheme } = useApp();
  const dashboardHref =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'instructor'
      ? '/instructor'
      : '/student';

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-zinc-800/90 bg-white/85 dark:bg-[#090814]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group">
          <MonolithMark size={36} />
          <div className="flex flex-col leading-tight">
            <span className="text-base sm:text-lg font-bold tracking-tight text-zinc-950 dark:text-white">
              Vektor
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Learn <span className="text-emerald-400">•</span> Practice <span className="text-emerald-400">•</span> Compete
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300">
          <Link href="/" className="hover:text-emerald-500 dark:hover:text-white transition-colors">
            Home
          </Link>
          <Link href="/#segments" className="hover:text-emerald-500 dark:hover:text-white transition-colors">
            Tutorials
          </Link>
          <Link href="/#contest" className="hover:text-emerald-500 dark:hover:text-white transition-colors">
            Contest
          </Link>
          <Link href="/leaderboard" className="hover:text-emerald-500 dark:hover:text-white transition-colors">
            Leaderboard
          </Link>
          <Link href="/about" className="hover:text-emerald-500 dark:hover:text-white transition-colors">
            About
          </Link>
          <Link href="/developer" className="hover:text-emerald-400 transition-colors">
            Developer
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-[#141129] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500/60 transition-colors"
          >
            {theme === 'dark' ? <Moon className="w-4 h-4 text-emerald-300" /> : <Sun className="w-4 h-4 text-amber-500" />}
          </button>

          {user ? (
            <Link
              href={dashboardHref}
              className="px-5 py-2 rounded-full btn-violet-glow text-xs sm:text-sm font-semibold transition-all"
            >
              {user.role === 'admin' ? 'Admin Panel' : user.role === 'instructor' ? 'Instructor Hub' : 'Dashboard'}
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-5 py-2 rounded-full btn-violet-glow text-xs sm:text-sm font-semibold transition-all"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800/90 bg-zinc-50 dark:bg-[#070612] pt-10 pb-8 mt-20 relative overflow-hidden">
      <div className="fissure-divider absolute top-0 inset-x-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Feature Pill Strip matching bottom bar of Visual Direction */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {[
              [Layers, 'Modern UI/UX'],
              [Sparkles, 'Subtle Animations'],
              [Zap, 'Fast & Reliable'],
              [Smartphone, 'Mobile First'],
              [ShieldCheck, 'Secure Authentication'],
              [Award, 'Completion Badges'],
              [Globe, 'Sandboxed Code Runner'],
            ].map(([Icon, label]: any) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121024] text-zinc-700 dark:text-zinc-300"
              >
                <Icon className="w-3.5 h-3.5 text-emerald-400" />
                <span>{label}</span>
              </span>
            ))}
          </div>

          <div className="text-xs sm:text-sm font-semibold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 via-fuchsia-400 to-indigo-400">
            Built for Learners. Designed for Champions.
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 font-semibold">
              <MonolithMark size={28} />
              <span>Vektor</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Master HTML, CSS &amp; JavaScript through interactive tutorials, multi-file challenges, completion badges, and the Grand Contest.
            </p>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider text-emerald-400 mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-zinc-400 text-xs">
              <li><Link href="/about" className="hover:text-emerald-400">About the Platform</Link></li>
              <li><Link href="/rules" className="hover:text-emerald-400">Contest Rules</Link></li>
              <li><Link href="/leaderboard" className="hover:text-emerald-400">Leaderboard</Link></li>
              <li><Link href="/verify" className="hover:text-emerald-400">Verify Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider text-emerald-400 mb-3">
              Creator &amp; Support
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-zinc-400 text-xs">
              <li><Link href="/developer" className="hover:text-emerald-400">Meet the Developer</Link></li>
              <li><Link href="/contact" className="hover:text-emerald-400">Contact Operations</Link></li>
              <li><Link href="/login" className="hover:text-emerald-400">Participant Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider text-emerald-400 mb-3">
              Legal &amp; Access
            </h4>
            <ul className="space-y-2 text-zinc-600 dark:text-zinc-400 text-xs">
              <li><Link href="/privacy" className="hover:text-emerald-400">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-emerald-400">Terms of Participation</Link></li>
              <li className="text-zinc-500 font-mono pt-1">Admin-Provisioned Accounts</li>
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
      <div className="min-h-screen flex items-center justify-center font-mono text-xs text-emerald-400 bg-[#090814]">
        Synchronizing workspace session &amp; permissions...
      </div>
    );
  }

  const studentNav = [
    { href: '/student', label: 'Dashboard', icon: Gauge },
    { href: '/student/segments', label: 'My Segments', icon: Layers },
    { href: '/student/playground', label: 'Code Runner', icon: Code2 },
    { href: '/student/contests', label: 'Grand Contest', icon: Trophy },
    { href: '/student/submissions', label: 'Submissions', icon: ScrollText },
    { href: '/student/leaderboard', label: 'Leaderboard', icon: Award },
    { href: '/student/achievements', label: 'Completion Badges', icon: Sparkles },
    { href: '/student/certificates', label: 'Certificates', icon: GraduationCap },
    { href: '/student/notifications', label: 'Notifications', icon: Bell },
    { href: '/student/profile', label: 'Profile', icon: Settings },
  ];

  const instructorNav = [
    { href: '/instructor', label: 'Dashboard', icon: Gauge },
    { href: '/instructor/tutorials', label: 'Tutorials & Resources', icon: BookOpen },
    { href: '/instructor/submissions', label: 'Evaluations', icon: UserCheck },
    { href: '/instructor/certificates', label: 'Certificates', icon: GraduationCap },
    { href: '/student/playground', label: 'Code Runner', icon: Terminal },
  ];

  const adminNav = [
    { href: '/admin', label: 'Dashboard', icon: Gauge },
    { href: '/admin/students', label: 'Users', icon: Users },
    { href: '/admin/imports', label: 'CSV Import', icon: FileSpreadsheet },
    { href: '/admin/staff', label: 'Instructors & RBAC', icon: Shield },
    { href: '/admin/segments', label: 'Segments', icon: FolderKanban },
    { href: '/instructor/tutorials', label: 'Questions & Content', icon: BookOpen },
    { href: '/instructor/submissions', label: 'Evaluations', icon: UserCheck },
    { href: '/admin/contests', label: 'Grand Contest', icon: Trophy },
    { href: '/admin/certificates', label: 'Certificates', icon: GraduationCap },
    { href: '/admin/achievements', label: 'Badges & Quests', icon: Sparkles },
    { href: '/admin/announcements', label: 'Emails & Notices', icon: Mail },
    { href: '/admin/exports', label: 'Export CSV', icon: Download },
    { href: '/admin/audit', label: 'Logs', icon: Cpu },
    { href: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const navItems =
    role === 'admin' ? adminNav : role === 'instructor' ? instructorNav : studentNav;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row tech-grid-bg">
      {/* Cosmic Sidebar matching Panel 8 */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800/90 bg-white/95 dark:bg-[#0d0b1e]/95 backdrop-blur-md flex flex-col">
        <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800/90">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-sm">
            <MonolithMark size={28} />
            <span className="tracking-tight font-bold text-base">Vektor</span>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 dark:text-emerald-300">
              {role}
            </span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-emerald-400"
          >
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5 text-emerald-300" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
          </button>
        </div>

        <nav className="flex-1 p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto">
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
                    ? 'btn-violet-glow text-white font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#181436] hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-zinc-400'}`} />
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

        <div className="hidden lg:block p-3.5 border-t border-zinc-200 dark:border-zinc-800/90 space-y-2.5">
          <div className="flex items-center gap-2.5 px-1.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {user.full_name
                ?.split(' ')
                .map((n: string) => n[0])
                .slice(0, 2)
                .join('') || 'VK'}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{user.full_name}</div>
              <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                {user.student_profile?.student_code || user.email}
              </div>
            </div>
          </div>
          {user.role === 'admin' && role !== 'admin' && (
            <Link
              href="/admin"
              className="block w-full text-center px-3 py-1.5 rounded-lg bg-[#191538] text-xs text-emerald-300 hover:bg-[#221d4a] border border-emerald-500/30"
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
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 hover:text-white hover:border-emerald-500/50 transition-colors"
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
