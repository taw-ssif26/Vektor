'use client';

import React, { useEffect, useState } from 'react';
import { Globe, LayoutTemplate, Plus, Save, Scale, Trash2, UserCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

type TabKey = 'hero' | 'footer' | 'pages' | 'developer';

export default function AdminPlatformSettingsPage() {
  const { toast } = useApp();
  const [settings, setSettings] = useState<any>(null);
  const [tab, setTab] = useState<TabKey>('hero');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch('/admin/settings')
      .then((res) => {
        const heroStats =
          Array.isArray(res.hero_stats) && res.hero_stats.length === 4
            ? res.hero_stats
            : [
                { value: 'Live', label: 'Tutorials' },
                { value: '1 Grand', label: 'Contest' },
                { value: 'Verified', label: 'Participants' },
                { value: 'PDF', label: 'Certificates' },
              ];
        setSettings({
          ...res,
          hero_stats: heroStats,
          footer_badges: Array.isArray(res.footer_badges) ? res.footer_badges : [],
          social_links: res.social_links || { github: '', website: '', linkedin: '' },
          developer_profile: {
            name: '',
            role: '',
            headline: '',
            location: '',
            introduction: '',
            philosophy: '',
            skills: [],
            technologies: [],
            projects: [],
            links: { github: '', portfolio: '', email: '', linkedin: '' },
            ...(res.developer_profile || {}),
          },
        });
      })
      .catch(() => {});
  }, []);

  if (!settings) {
    return <div className="font-mono text-xs text-zinc-500">Loading platform CMS settings...</div>;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setSettings(updated);
      toast('All site content & pages saved immediately!', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateStat = (idx: number, field: 'value' | 'label', val: string) => {
    const next = [...(settings.hero_stats || [])];
    next[idx] = { ...(next[idx] || {}), [field]: val };
    setSettings({ ...settings, hero_stats: next });
  };

  const dev = settings.developer_profile || {};
  const setDev = (patch: Record<string, any>) =>
    setSettings({ ...settings, developer_profile: { ...dev, ...patch } });

  const inputCls =
    'w-full px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-[#22345e] bg-zinc-50 dark:bg-[#0f1833] text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
            Zero-Code Site CMS
          </div>
          <h1 className="text-2xl font-bold mt-0.5">Site Content, Branding, Policies &amp; Creator Profile</h1>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg btn-royal text-white text-xs sm:text-sm font-semibold disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
        </button>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-[#1c2c52] pb-3">
        {[
          ['hero', 'Branding & Hero Banner', LayoutTemplate],
          ['footer', 'Footer, Contact & Toggles', Globe],
          ['pages', 'About, Rules, Privacy & Terms', Scale],
          ['developer', 'Meet the Developer Profile', UserCircle2],
        ].map(([key, label, Icon]: any) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              tab === key
                ? 'btn-royal text-white'
                : 'bg-white dark:bg-[#101935] border border-zinc-200 dark:border-[#22345e] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: BRANDING & HERO */}
      {tab === 'hero' && (
        <div className="monolith-card p-6 space-y-5">
          <h2 className="font-bold text-base">Navbar Brand &amp; Landing Hero</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Platform Name
              </label>
              <input
                type="text"
                value={settings.platform_name || ''}
                onChange={(e) => setSettings({ ...settings, platform_name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Navbar Subline
              </label>
              <input
                type="text"
                value={settings.platform_subline || ''}
                onChange={(e) => setSettings({ ...settings, platform_subline: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Organization Name
              </label>
              <input
                type="text"
                value={settings.organization_name || ''}
                onChange={(e) => setSettings({ ...settings, organization_name: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Hero Headline (Line 1)
              </label>
              <input
                type="text"
                value={settings.hero_title_line_1 || ''}
                onChange={(e) => setSettings({ ...settings, hero_title_line_1: e.target.value })}
                placeholder="Learn. Build. Solve."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Hero Highlight Word (Blue Line 2)
              </label>
              <input
                type="text"
                value={settings.hero_title_highlight || ''}
                onChange={(e) => setSettings({ ...settings, hero_title_highlight: e.target.value })}
                placeholder="Compete."
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
              Hero Subtitle Paragraph
            </label>
            <textarea
              rows={2}
              value={settings.hero_subtitle || ''}
              onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Primary CTA Button Label
              </label>
              <input
                type="text"
                value={settings.hero_primary_cta || ''}
                onChange={(e) => setSettings({ ...settings, hero_primary_cta: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Secondary CTA Button Label
              </label>
              <input
                type="text"
                value={settings.hero_secondary_cta || ''}
                onChange={(e) => setSettings({ ...settings, hero_secondary_cta: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300">
              Hero Stat Cards (Fallback / Labels)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(settings.hero_stats || []).map((st: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-zinc-200 dark:border-[#22345e] space-y-2"
                >
                  <input
                    type="text"
                    value={st.value || ''}
                    onChange={(e) => updateStat(idx, 'value', e.target.value)}
                    placeholder="Stat value"
                    className={inputCls}
                  />
                  <input
                    type="text"
                    value={st.label || ''}
                    onChange={(e) => updateStat(idx, 'label', e.target.value)}
                    placeholder="Stat label"
                    className={inputCls}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FOOTER, CONTACT & TOGGLES */}
      {tab === 'footer' && (
        <div className="monolith-card p-6 space-y-5">
          <h2 className="font-bold text-base">Footer, Key Features, Contact &amp; Visibility</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Footer Motto
              </label>
              <input
                type="text"
                value={settings.footer_motto || ''}
                onChange={(e) => setSettings({ ...settings, footer_motto: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Operations Contact Email
              </label>
              <input
                type="text"
                value={settings.contact_email || ''}
                onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
              Footer Description
            </label>
            <textarea
              rows={2}
              value={settings.footer_description || ''}
              onChange={(e) => setSettings({ ...settings, footer_description: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
              Key Features Grid Items (comma-separated)
            </label>
            <input
              type="text"
              value={(settings.footer_badges || []).join(', ')}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  footer_badges: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Location
              </label>
              <input
                type="text"
                value={settings.location || ''}
                onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                GitHub URL
              </label>
              <input
                type="text"
                value={settings.social_links?.github || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    social_links: { ...settings.social_links, github: e.target.value },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Website / LinkedIn URL
              </label>
              <input
                type="text"
                value={settings.social_links?.website || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    social_links: { ...settings.social_links, website: e.target.value },
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.public_leaderboard_enabled)}
                onChange={(e) =>
                  setSettings({ ...settings, public_leaderboard_enabled: e.target.checked })
                }
                className="accent-emerald-600"
              />
              <span>Enable Public Leaderboard Page</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.maintenance_mode)}
                onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked })}
                className="accent-emerald-600"
              />
              <span>Enable Maintenance Mode Notice</span>
            </label>
          </div>
        </div>
      )}

      {/* TAB 3: PUBLIC MARKDOWN PAGES */}
      {tab === 'pages' && (
        <div className="monolith-card p-6 space-y-5">
          <h2 className="font-bold text-base">Public Pages Content (/about, /rules, /privacy, /terms)</h2>
          {[
            ['about_markdown', 'About Page Content (/about)'],
            ['rules_markdown', 'Official Contest Rules (/rules)'],
            ['privacy_markdown', 'Privacy Policy (/privacy)'],
            ['terms_markdown', 'Terms of Participation (/terms)'],
          ].map(([field, label]) => (
            <div key={field}>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                {label}
              </label>
              <textarea
                rows={4}
                value={settings[field] || ''}
                onChange={(e) => setSettings({ ...settings, [field]: e.target.value })}
                className={inputCls}
              />
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: MEET THE DEVELOPER PROFILE */}
      {tab === 'developer' && (
        <div className="monolith-card p-6 space-y-5">
          <h2 className="font-bold text-base">Meet the Developer Page &amp; Landing Spotlight</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Creator Name
              </label>
              <input
                type="text"
                value={dev.name || ''}
                onChange={(e) => setDev({ name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Role / Title
              </label>
              <input
                type="text"
                value={dev.role || ''}
                onChange={(e) => setDev({ role: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Location
              </label>
              <input
                type="text"
                value={dev.location || ''}
                onChange={(e) => setDev({ location: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
              Landing Card Headline
            </label>
            <input
              type="text"
              value={dev.headline || ''}
              onChange={(e) => setDev({ headline: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
              Full Introduction
            </label>
            <textarea
              rows={3}
              value={dev.introduction || ''}
              onChange={(e) => setDev({ introduction: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
              Engineering Philosophy Quote
            </label>
            <textarea
              rows={2}
              value={dev.philosophy || ''}
              onChange={(e) => setDev({ philosophy: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Core Skills (comma-separated)
              </label>
              <input
                type="text"
                value={(dev.skills || []).join(', ')}
                onChange={(e) =>
                  setDev({
                    skills: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Technologies (comma-separated)
              </label>
              <input
                type="text"
                value={(dev.technologies || []).join(', ')}
                onChange={(e) =>
                  setDev({
                    technologies: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                GitHub Link
              </label>
              <input
                type="text"
                value={dev.links?.github || ''}
                onChange={(e) => setDev({ links: { ...(dev.links || {}), github: e.target.value } })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Portfolio Link
              </label>
              <input
                type="text"
                value={dev.links?.portfolio || ''}
                onChange={(e) => setDev({ links: { ...(dev.links || {}), portfolio: e.target.value } })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Public Email
              </label>
              <input
                type="text"
                value={dev.links?.email || ''}
                onChange={(e) => setDev({ links: { ...(dev.links || {}), email: e.target.value } })}
                className={inputCls}
              />
            </div>
          </div>

          {/* Showcase Projects Editor */}
          <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-[#1c2c52]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                Featured Projects / Subsystems
              </label>
              <button
                type="button"
                onClick={() =>
                  setDev({
                    projects: [
                      ...(dev.projects || []),
                      { tag: 'Architecture', title: 'New Project', summary: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-zinc-300 dark:border-[#243660] text-xs font-semibold hover:border-emerald-500"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project Card
              </button>
            </div>

            {(dev.projects || []).map((proj: any, idx: number) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-zinc-200 dark:border-[#22345e] grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
              >
                <input
                  type="text"
                  value={proj.tag || ''}
                  onChange={(e) => {
                    const next = [...(dev.projects || [])];
                    next[idx] = { ...proj, tag: e.target.value };
                    setDev({ projects: next });
                  }}
                  placeholder="Category Tag"
                  className={`sm:col-span-3 ${inputCls}`}
                />
                <input
                  type="text"
                  value={proj.title || ''}
                  onChange={(e) => {
                    const next = [...(dev.projects || [])];
                    next[idx] = { ...proj, title: e.target.value };
                    setDev({ projects: next });
                  }}
                  placeholder="Project Title"
                  className={`sm:col-span-4 ${inputCls}`}
                />
                <input
                  type="text"
                  value={proj.summary || ''}
                  onChange={(e) => {
                    const next = [...(dev.projects || [])];
                    next[idx] = { ...proj, summary: e.target.value };
                    setDev({ projects: next });
                  }}
                  placeholder="Short description..."
                  className={`sm:col-span-4 ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setDev({
                      projects: (dev.projects || []).filter((_: any, i: number) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 p-2 rounded-lg text-red-500 hover:bg-red-500/10 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
