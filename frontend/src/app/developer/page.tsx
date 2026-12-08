'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Cpu,
  Github,
  Globe,
  Layers,
  Mail,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { PublicFooter, PublicNavbar } from '@/components/Shells';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

/**
 * Stylized Neon Cyber-Violet Developer Illustration matching Panel 11 ("Meet the Developer"):
 * Glowing purple ambient aura, coder at illuminated laptop, floating `>_` & `</>` holographic panels.
 */
function CyberCreatorPortrait({
  onInspectNode,
  nodeUnlocked,
}: {
  onInspectNode: () => void;
  nodeUnlocked: boolean;
}) {
  return (
    <div className="relative w-full max-w-md mx-auto">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-violet-600/40 via-fuchsia-500/25 to-indigo-500/25 blur-3xl"
      />
      <div className="relative rounded-3xl border border-emerald-500/40 bg-gradient-to-b from-[#1a143b] via-[#120e29] to-[#0a0818] p-5 shadow-portal overflow-hidden">
        <svg viewBox="0 0 400 320" fill="none" className="w-full h-auto">
          <defs>
            <linearGradient id="aura" x1="200" y1="30" x2="200" y2="300" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id="hoodie" x1="120" y1="150" x2="280" y2="295" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2b1f5c" />
              <stop offset="100%" stopColor="#120d29" />
            </linearGradient>
            <linearGradient id="laptopGlow" x1="115" y1="215" x2="285" y2="295" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#312e81" />
            </linearGradient>
          </defs>

          {/* Backlight Halo */}
          <circle cx="205" cy="155" r="115" fill="url(#aura)" />

          {/* Floating Holographic Terminal Card (Top Right) */}
          <g transform="translate(278, 48) rotate(8)">
            <rect
              width="86"
              height="56"
              rx="10"
              fill="#191339"
              stroke="#a855f7"
              strokeWidth="1.6"
            />
            <path
              d="M18 22 L28 29 L18 36"
              stroke="#c084fc"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line
              x1="34"
              y1="36"
              x2="52"
              y2="36"
              stroke="#38bdf8"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>

          {/* Floating Code Card (Left) */}
          <g transform="translate(26, 76) rotate(-8)">
            <rect
              width="78"
              height="50"
              rx="10"
              fill="#191339"
              stroke="#6366f1"
              strokeWidth="1.5"
            />
            <text
              x="16"
              y="31"
              fill="#c4b5fd"
              fontFamily="monospace"
              fontWeight="bold"
              fontSize="18"
            >
              {'</>'}
            </text>
          </g>

          {/* Stylized Developer Silhouette & Neon Rim-Lit Hoodie */}
          {/* Shoulders / Hoodie */}
          <path
            d="M108 286 C114 214 148 186 202 186 C256 186 288 214 294 286 Z"
            fill="url(#hoodie)"
            stroke="#a855f7"
            strokeWidth="2"
          />
          {/* Hoodie Collar */}
          <path
            d="M168 188 L202 216 L236 188"
            stroke="#c084fc"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Head & Anime Hair Silhouette */}
          <circle cx="202" cy="134" r="36" fill="#1e1742" stroke="#c084fc" strokeWidth="2" />
          <path
            d="M162 132 C160 96 186 82 212 86 C236 89 248 108 242 134 C234 118 218 112 200 116 C182 119 170 124 162 132 Z"
            fill="#110c26"
            stroke="#a855f7"
            strokeWidth="1.6"
          />
          {/* Glowing Visor / Glasses Reflection */}
          <rect x="180" y="128" width="18" height="8" rx="3" fill="#c084fc" fillOpacity="0.85" />
          <rect x="206" y="128" width="18" height="8" rx="3" fill="#38bdf8" fillOpacity="0.85" />

          {/* Illuminated Laptop in Foreground */}
          <rect
            x="130"
            y="222"
            width="144"
            height="74"
            rx="9"
            fill="url(#laptopGlow)"
            stroke="#e9d5ff"
            strokeOpacity="0.7"
            strokeWidth="1.8"
          />
          <circle cx="202" cy="259" r="9" fill="#f5f3ff" fillOpacity="0.9" />
          <path d="M96 296 L308 296" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" />
        </svg>

        <div className="mt-2 flex items-center justify-between gap-2 pt-3 border-t border-zinc-800/90">
          <span className="font-mono text-[11px] text-emerald-300">ARCHITECT // NODE</span>
          <button
            type="button"
            onClick={onInspectNode}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full btn-violet-glow text-[11px] font-mono font-semibold"
          >
            <Cpu className="w-3.5 h-3.5" />
            {nodeUnlocked ? 'VERIFIED (+35 PTS)' : 'Unlock Bonus Node'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MeetTheDeveloperPage() {
  const { user, toast, refreshUser } = useApp();
  const [dev, setDev] = useState<any>(null);
  const [nodeUnlocked, setNodeUnlocked] = useState(false);

  useEffect(() => {
    apiFetch('/public/landing')
      .then((res) => setDev(res?.settings?.developer_profile || null))
      .catch(() => {});
  }, []);

  const profile = dev || {
    name: 'Platform Creator',
    role: 'Full-Stack Systems & Product Architect',
    headline: "Hi! I'm the creator of CodeSphere. Let's build something amazing together.",
    location: 'Dhaka, BD // UTC+6',
    introduction:
      "Hi! I'm the creator of CodeSphere. Let's build something amazing together. Every detail of this profile is customizable inside Admin → Site Content & Pages.",
    philosophy:
      'Built for Learners. Designed for Champions — clean dual-theme ergonomics, instant multi-file sandbox feedback, and rock-solid backend fairness.',
    skills: [
      'Distributed Web Systems',
      'TypeScript & Next.js App Router',
      'Python FastAPI & SQLAlchemy 2.0',
      'PostgreSQL Schema Design',
      'Browser Sandbox Security',
    ],
    technologies: ['Next.js', 'TypeScript', 'FastAPI', 'PostgreSQL', 'Tailwind CSS', 'Framer Motion'],
    projects: [],
    links: {},
  };

  const handleBlueprintNodeClick = async () => {
    setNodeUnlocked(true);
    if (user?.role === 'student') {
      try {
        const res = await apiFetch('/student/easter-eggs/claim', {
          method: 'POST',
          body: JSON.stringify({ trigger_key: 'VEKTOR::ARCHITECT_NODE' }),
        });
        toast(res.message || 'Architect Handshake Unlocked!', 'success');
        refreshUser();
      } catch {
        // ignore
      }
    } else {
      toast('Architect node inspected! Log in as a student to claim +35 bonus points.', 'info');
    }
  };

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />

      <main className="flex-1 relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-16 relative z-10">
          {/* PANEL 11: MEET THE DEVELOPER HERO */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="monolith-card rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
          >
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 font-mono text-xs">
                <Terminal className="w-3.5 h-3.5" /> CREATOR SPOTLIGHT
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-950 dark:text-white">
                Meet the Developer
              </h1>

              <div className="text-lg font-bold text-emerald-500 dark:text-emerald-300">
                {profile.name} — <span className="font-medium text-zinc-500 dark:text-zinc-300">{profile.role}</span>
              </div>

              <p className="text-zinc-600 dark:text-zinc-300 text-base leading-relaxed max-w-xl">
                {profile.introduction}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#architecture"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-violet-glow text-sm font-semibold"
                >
                  Learn More <ArrowRight className="w-4 h-4" />
                </a>

                {profile.links?.github && (
                  <a
                    href={profile.links.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-[#141129] hover:border-emerald-400 text-xs font-mono"
                  >
                    <Github className="w-4 h-4 text-emerald-400" /> GitHub <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
                {profile.links?.portfolio && (
                  <a
                    href={profile.links.portfolio}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-[#141129] hover:border-emerald-400 text-xs font-mono"
                  >
                    <Globe className="w-4 h-4 text-emerald-400" /> Portfolio
                  </a>
                )}
                {profile.links?.email && (
                  <a
                    href={`mailto:${profile.links.email}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-[#141129] hover:border-emerald-400 text-xs font-mono"
                  >
                    <Mail className="w-4 h-4 text-emerald-400" /> {profile.links.email}
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <CyberCreatorPortrait
                onInspectNode={handleBlueprintNodeClick}
                nodeUnlocked={nodeUnlocked}
              />
            </div>
          </motion.section>

          {/* Engineering Philosophy */}
          <section id="architecture" className="monolith-card rounded-2xl p-8 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Engineering Philosophy
            </div>
            <blockquote className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 leading-relaxed">
              &ldquo;{profile.philosophy}&rdquo;
            </blockquote>
          </section>

          {/* Technical Interests, Skills & Stack */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="monolith-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase">
                <Layers className="w-4 h-4" /> Core Engineering Focus
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(profile.skills || []).map((skill: string) => (
                  <div
                    key={skill}
                    className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#141129] text-xs font-medium"
                  >
                    {skill}
                  </div>
                ))}
              </div>
            </div>

            <div className="monolith-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase">
                <Code2 className="w-4 h-4" /> Production Stack
              </div>
              <div className="flex flex-wrap gap-2">
                {(profile.technologies || []).map((tech: string) => (
                  <span
                    key={tech}
                    className="px-3.5 py-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-200 font-mono text-xs"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Selected Architectural Systems */}
          {profile.projects?.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase">
                <Sparkles className="w-4 h-4" /> Selected Systems &amp; Subsystems
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {profile.projects.map((p: any, idx: number) => (
                  <motion.div
                    key={idx}
                    whileHover={{ y: -3 }}
                    className="monolith-card rounded-2xl p-6 space-y-3 hover:border-emerald-400/50 transition-colors"
                  >
                    <span className="text-[11px] font-mono text-emerald-400 uppercase">
                      {p.tag}
                    </span>
                    <h3 className="text-lg font-bold">{p.title}</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {p.summary}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
