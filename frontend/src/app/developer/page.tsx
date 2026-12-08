'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Code2,
  Cpu,
  FlaskConical,
  Github,
  Globe,
  Layers,
  Mail,
  MapPin,
  Radio,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { PublicFooter, PublicNavbar } from '@/components/Shells';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

const DEFAULT_DEV_PROFILE = {
  name: 'Md Abu Tawsif',
  brand: 'AI FOUNDRY',
  role: 'AI Automation / Python / Software Architect',
  status: 'ONLINE · BUILDING',
  focus: 'Intelligent Systems & AI Automation',
  state: 'Learning. Building. Experimenting.',
  avatar_url: '/developer/md-abu-tawsif.jpg',
  headline:
    'I build things because I want to understand how they work — Automation, Python & AI systems that turn repetitive work into processes that think a little.',
  location: 'Dhaka, Bangladesh // UTC+6',
  introduction:
    "I'm Md Abu Tawsif — a passionate self-taught developer behind AI Foundry and the creator of CodeSphere. I build the systems that do the boring work so people can spend their time on the work that matters, and I love building the platforms and tools that make other things easier to build.",
  philosophy:
    'I build the systems that do the boring work, so people can spend their time on the work that matters. Logging first, features second — obsessed with making AI and software systems that fail gracefully.',
  skills: [
    'Build · Python, FastAPI, Next.js & APIs',
    'Automate · n8n, Workflow Systems & Integrations',
    'Intelligence · LLMs, AI Agents, RAG & Computer Vision',
    'Engineer · System Architecture, Backend, Deployment & Security',
    'Design · UI Systems, Interaction & Motion',
    'Data · PostgreSQL, Retrieval Quality & Evaluation',
  ],
  technologies: [
    'Python',
    'FastAPI',
    'Next.js',
    'React',
    'TypeScript',
    'PostgreSQL',
    'LLMs & Claude API',
    'RAG & AI Agents',
    'n8n Workflows',
    'OpenCV',
    'Google Sheets API',
    'Tailwind CSS',
  ],
  currently: [
    { label: 'EXPLORING', value: 'A step in the digital world — https://tawsifdigital.onrender.com' },
    { label: 'BUILDING', value: 'AI Foundry systems & a monitoring tool for n8n workflows' },
    { label: 'LEARNING', value: 'Retrieval quality, RAG pipelines, and model evaluation' },
    { label: 'AGENTS', value: 'Exploring AI agents that ask before they act' },
    { label: 'OBSESSED WITH', value: 'Making AI & automation systems that fail gracefully' },
  ],
  projects: [
    {
      tag: 'SYS.01 · AI WEBSITE ASSISTANCE · ACTIVE',
      title: 'ChatbotForWeb',
      stack: 'FastAPI, PostgreSQL, Claude API, Retrieval',
      summary:
        'Lets a website owner embed an assistant grounded strictly in their own site content — crawl, chunk, embed, retrieve, and answer via an embeddable widget.',
    },
    {
      tag: 'SYS.02 · EMAIL AUTOMATION · ACTIVE',
      title: 'SheetMail',
      stack: 'Python, Google Sheets API, n8n',
      summary:
        'Turns spreadsheet rows into AI-personalised, sent, and logged email dispatches through automated template and workflow pipelines.',
    },
    {
      tag: 'SYS.03 · WEB APPLICATION · ACTIVE',
      title: 'White-Collar English Care',
      stack: 'FastAPI, PostgreSQL, React',
      summary:
        'End-to-end coaching centre management platform unifying students, batches, payments, and role-based workflows in one operational hub.',
    },
    {
      tag: 'SYS.04 · COMPUTER VISION · LAB',
      title: 'ArchVision',
      stack: 'Python, OpenCV',
      summary:
        'Reads architectural floorplan drawings and extracts structural geometry to automate material and quantity estimation.',
    },
    {
      tag: 'SYS.05 · HEALTHCARE PLATFORM · ACTIVE',
      title: 'Clinibook',
      stack: 'FastAPI, PostgreSQL, React',
      summary:
        'Full clinic operations platform featuring dedicated Admin, Doctor, and Patient role-based panels for appointments and medical records.',
    },
  ],
  experiments: [
    {
      date: '2026 / 11',
      status: 'ITERATING',
      title: 'Self-healing n8n retries',
      summary: 'An automation workflow that reads its own error log and dynamically picks a retry strategy.',
    },
    {
      date: '2026 / 10',
      status: 'PAUSED',
      title: 'Floorplan line detector',
      summary: 'Computer-vision wall geometry detection across clean architectural CAD drawings and scans.',
    },
    {
      date: '2026 / 09',
      status: 'EXPERIMENT',
      title: 'Prompt regression harness',
      summary: 'Evaluation harness designed to benchmark and compare LLM answers across prompt versions.',
    },
  ],
  links: {
    github: 'https://github.com/taw-ssif26',
    portfolio: 'https://tawsif-dev.vercel.app',
    digital: 'https://tawsifdigital.onrender.com',
    email: '',
    linkedin: '',
  },
};

function CreatorPortraitCard({
  avatarUrl,
  name,
  brand,
  status,
  location,
  onInspectNode,
  nodeUnlocked,
}: {
  avatarUrl: string;
  name: string;
  brand?: string;
  status?: string;
  location?: string;
  onInspectNode: () => void;
  nodeUnlocked: boolean;
}) {
  return (
    <div className="relative w-full max-w-sm mx-auto">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 rounded-[2rem] bg-gradient-to-tr from-[#235347]/45 via-[#8EB69B]/20 to-[#163832]/35 blur-2xl"
      />
      <div className="relative rounded-3xl border border-zinc-200/90 dark:border-[#235347] bg-white/95 dark:bg-gradient-to-b dark:from-[#0B2B26] dark:via-[#082320] dark:to-[#051F20] p-4 shadow-portal overflow-hidden">
        {/* Top System Telemetry Bar */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-200/80 dark:border-[#235347]/80">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#8EB69B] animate-pulse" />
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[#163832] dark:text-[#DAF1DE] uppercase">
              {brand || 'AI FOUNDRY'} // SYS.01
            </span>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#DAF1DE]/80 dark:bg-[#163832] border border-[#8EB69B]/60 dark:border-[#8EB69B]/35 text-[#163832] dark:text-[#DAF1DE]">
            {status || 'ONLINE · BUILDING'}
          </span>
        </div>

        {/* Actual Developer Photograph */}
        <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-[#051F20] border border-zinc-200/80 dark:border-[#235347]">
          <img
            src={avatarUrl || '/developer/md-abu-tawsif.jpg'}
            alt={`Portrait of ${name}`}
            className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-[1.02]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#051F20]/90 via-black/10 to-transparent" />
          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2 text-[#DAF1DE]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#8EB69B]">
                {brand || 'AI FOUNDRY'}
              </div>
              <div className="font-display text-base font-bold tracking-tight leading-snug text-[#DAF1DE]">
                {name}
              </div>
              {location && (
                <div className="flex items-center gap-1 text-[11px] text-[#DAF1DE]/85 mt-0.5">
                  <MapPin className="w-3 h-3 text-[#8EB69B] shrink-0" />
                  <span>{location}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Bonus Node Footer */}
        <div className="mt-3.5 flex items-center justify-between gap-2 pt-3 border-t border-zinc-200/80 dark:border-[#235347]/80">
          <span className="font-mono text-[11px] text-[#235347] dark:text-[#8EB69B] font-semibold">
            ARCHITECT // NODE
          </span>
          <button
            type="button"
            onClick={onInspectNode}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full btn-royal text-[11px] font-mono font-semibold transition-all"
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
  const [settings, setSettings] = useState<any>(null);
  const [nodeUnlocked, setNodeUnlocked] = useState(false);

  useEffect(() => {
    apiFetch('/public/landing')
      .then((res) => setSettings(res?.settings || null))
      .catch(() => {});
  }, []);

  const profile = {
    ...DEFAULT_DEV_PROFILE,
    ...(settings?.developer_profile || {}),
    links: {
      ...DEFAULT_DEV_PROFILE.links,
      ...(settings?.developer_profile?.links || {}),
    },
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
      <PublicNavbar settingsOverride={settings} />

      <main className="flex-1 relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12 relative z-10">
          {/* HERO SPOTLIGHT */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="monolith-card rounded-3xl p-7 sm:p-11 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
          >
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-blue-300/70 dark:border-blue-400/35 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-mono text-xs font-semibold">
                  <Terminal className="w-3.5 h-3.5" /> {profile.brand || 'AI FOUNDRY'} · CREATOR SPOTLIGHT
                </span>
                {profile.state && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-zinc-600 dark:text-zinc-300 font-mono text-[11px]">
                    <Radio className="w-3 h-3 text-emerald-500" /> {profile.state}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#051F20] dark:text-[#DAF1DE]">
                  {profile.name}
                </h1>
                <div className="editorial-serif italic text-xl sm:text-2xl text-[#235347] dark:text-[#8EB69B]">
                  {profile.role}
                </div>
              </div>

              {profile.headline && (
                <p className="text-sm sm:text-base font-medium text-[#163832] dark:text-[#DAF1DE]/95 border-l-2 border-[#235347] dark:border-[#8EB69B] pl-3.5 leading-relaxed">
                  {profile.headline}
                </p>
              )}

              <p className="text-zinc-600 dark:text-zinc-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                {profile.introduction}
              </p>

              {/* Signal Metadata Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl border border-zinc-200/80 dark:border-[#235347] bg-zinc-50/80 dark:bg-[#0B2B26] px-3.5 py-2.5">
                  <div className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">Location</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-white mt-0.5">
                    {profile.location || 'Dhaka, Bangladesh'}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200/80 dark:border-[#235347] bg-zinc-50/80 dark:bg-[#0B2B26] px-3.5 py-2.5">
                  <div className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">Primary Focus</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-white mt-0.5">
                    {profile.focus || 'Intelligent Systems'}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200/80 dark:border-[#235347] bg-zinc-50/80 dark:bg-[#0B2B26] px-3.5 py-2.5">
                  <div className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400">System Status</div>
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {profile.status || 'ONLINE · BUILDING'}
                  </div>
                </div>
              </div>

              {/* Action & External Profile Links */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {profile.links?.portfolio && (
                  <a
                    href={profile.links.portfolio}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-royal text-xs sm:text-sm font-semibold transition-all"
                  >
                    <Globe className="w-4 h-4" /> AI Foundry Portfolio <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}

                {profile.links?.github && (
                  <a
                    href={profile.links.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 dark:border-[#235347] bg-white/90 dark:bg-[#0B2B26] hover:border-blue-500 text-xs font-mono font-semibold text-zinc-800 dark:text-white transition-colors"
                  >
                    <Github className="w-4 h-4 text-[#235347] dark:text-[#8EB69B]" /> GitHub <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}

                {profile.links?.digital && (
                  <a
                    href={profile.links.digital}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 dark:border-[#235347] bg-white/90 dark:bg-[#0B2B26] hover:border-blue-500 text-xs font-mono font-semibold text-zinc-800 dark:text-white transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#235347] dark:text-[#8EB69B]" /> Tawsif Digital <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}

                {profile.links?.email && (
                  <a
                    href={`mailto:${profile.links.email}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 dark:border-[#235347] bg-white/90 dark:bg-[#0B2B26] hover:border-blue-500 text-xs font-mono font-semibold text-zinc-800 dark:text-white transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#235347] dark:text-[#8EB69B]" /> {profile.links.email}
                  </a>
                )}

                <a
                  href="#systems"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Explore Systems <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <CreatorPortraitCard
                avatarUrl={profile.avatar_url || '/developer/md-abu-tawsif.jpg'}
                name={profile.name}
                brand={profile.brand}
                status={profile.status}
                location={profile.location}
                onInspectNode={handleBlueprintNodeClick}
                nodeUnlocked={nodeUnlocked}
              />
            </div>
          </motion.section>

          {/* ENGINEERING PHILOSOPHY */}
          <section id="architecture" className="monolith-card rounded-2xl p-7 sm:p-8 space-y-3">
            <div className="text-xs font-mono uppercase tracking-[0.14em] text-[#235347] dark:text-[#8EB69B] font-semibold">
              Signal // Engineering Philosophy
            </div>
            <blockquote className="editorial-serif italic text-2xl sm:text-3xl text-[#051F20] dark:text-[#DAF1DE] leading-snug">
              &ldquo;{profile.philosophy}&rdquo;
            </blockquote>
          </section>

          {/* CAPABILITIES & STACK */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="monolith-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#235347] dark:text-[#8EB69B] font-mono text-xs uppercase font-semibold">
                <Layers className="w-4 h-4" /> Core Capabilities
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {(profile.skills || []).map((skill: string) => (
                  <div
                    key={skill}
                    className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-[#235347] bg-zinc-50/80 dark:bg-[#0B2B26] text-xs font-medium text-zinc-800 dark:text-zinc-200"
                  >
                    {skill}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6 flex flex-col justify-between">
              <div className="monolith-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#235347] dark:text-[#8EB69B] font-mono text-xs uppercase font-semibold">
                  <Code2 className="w-4 h-4" /> Production Stack &amp; Tooling
                </div>
                <div className="flex flex-wrap gap-2">
                  {(profile.technologies || []).map((tech: string) => (
                    <span
                      key={tech}
                      className="px-3.5 py-1.5 rounded-full border border-blue-200 dark:border-blue-400/30 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-200 font-mono text-xs font-medium"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {Array.isArray(profile.currently) && profile.currently.length > 0 && (
                <div className="monolith-card rounded-2xl p-6 space-y-3.5">
                  <div className="flex items-center gap-2 text-[#235347] dark:text-[#8EB69B] font-mono text-xs uppercase font-semibold">
                    <Activity className="w-4 h-4" /> Currently Exploring &amp; Building
                  </div>
                  <div className="space-y-2.5">
                    {profile.currently.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 text-xs border-b last:border-b-0 border-zinc-200/60 dark:border-[#235347] pb-2 last:pb-0"
                      >
                        <span className="font-mono text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-300 font-semibold shrink-0 sm:w-28">
                          {item.label}
                        </span>
                        <span className="text-zinc-700 dark:text-zinc-300">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* SYSTEMS BUILT (FROM AI FOUNDRY /WORK) */}
          {Array.isArray(profile.projects) && profile.projects.length > 0 && (
            <section id="systems" className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 text-[#235347] dark:text-[#8EB69B] font-mono text-xs uppercase font-semibold">
                  <Sparkles className="w-4 h-4" /> AI Foundry // Selected Systems Built ({String(profile.projects.length).padStart(2, '0')})
                </div>
                {profile.links?.portfolio && (
                  <a
                    href={`${profile.links.portfolio.replace(/\/$/, '')}/work`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#235347] dark:text-[#8EB69B] hover:underline inline-flex items-center gap-1"
                  >
                    View Full Systems Index <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {profile.projects.map((p: any, idx: number) => (
                  <motion.div
                    key={idx}
                    whileHover={{ y: -3 }}
                    className="monolith-card rounded-2xl p-6 flex flex-col justify-between space-y-4 hover:border-blue-400/60 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <span className="inline-block text-[10px] font-mono text-[#235347] dark:text-[#8EB69B] uppercase tracking-wider font-semibold">
                        {p.tag}
                      </span>
                      <h3 className="text-lg font-bold text-zinc-950 dark:text-white">{p.title}</h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {p.summary}
                      </p>
                    </div>
                    {p.stack && (
                      <div className="pt-3 border-t border-zinc-200/70 dark:border-[#235347] font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {p.stack}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </section>
          )}

          {/* LAB EXPERIMENTS (FROM AI FOUNDRY /LAB) */}
          {Array.isArray(profile.experiments) && profile.experiments.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-center gap-2 text-[#235347] dark:text-[#8EB69B] font-mono text-xs uppercase font-semibold">
                <FlaskConical className="w-4 h-4" /> Lab // Active &amp; Ongoing Experiments
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {profile.experiments.map((exp: any, idx: number) => (
                  <div
                    key={idx}
                    className="monolith-card rounded-2xl p-5 space-y-2.5 border border-zinc-200/80 dark:border-[#235347]"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-zinc-500 dark:text-zinc-400">{exp.date}</span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold">
                        {exp.status}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white">{exp.title}</h4>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{exp.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <PublicFooter settingsOverride={settings} />
    </div>
  );
}
