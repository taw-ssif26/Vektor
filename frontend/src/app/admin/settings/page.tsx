'use client';

import React, { useEffect, useState } from 'react';
import { Globe, ImagePlus, LayoutTemplate, Plus, Save, Scale, Trash2, UserCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { DetailWorkspaceSkeleton } from '@/components/DataStates';

type TabKey = 'hero' | 'footer' | 'pages' | 'developer';

export default function AdminPlatformSettingsPage() {
  const { toast } = useApp();
  const [settings, setSettings] = useState<any>(null);
  const [tab, setTab] = useState<TabKey>('hero');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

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
            brand: '',
            role: '',
            status: '',
            focus: '',
            state: '',
            avatar_url: '/developer/md-abu-tawsif.jpg',
            headline: '',
            location: '',
            introduction: '',
            philosophy: '',
            skills: [],
            technologies: [],
            currently: [],
            projects: [],
            experiments: [],
            links: { github: '', portfolio: '', digital: '', email: '', linkedin: '' },
            ...(res.developer_profile || {}),
          },
        });
      })
      .catch(() => {});
  }, []);

  if (!settings) {
    return <DetailWorkspaceSkeleton />;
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
    'w-full px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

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
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-[#235347] pb-3">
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
                : 'bg-white dark:bg-[#0B2B26] border border-zinc-200 dark:border-[#235347] text-zinc-600 dark:text-zinc-300 hover:border-emerald-500'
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
                  className="p-3 rounded-lg border border-zinc-200 dark:border-[#235347] space-y-2"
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
        <div className="monolith-card p-6 space-y-6">
          <h2 className="font-bold text-base">Meet the Developer Page &amp; Landing Spotlight</h2>

          {/* Portrait Upload & Preview */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-xl border border-zinc-200 dark:border-[#235347] bg-zinc-50/70 dark:bg-[#0B2B26]">
            <img
              src={dev.avatar_url || '/developer/md-abu-tawsif.jpg'}
              alt={dev.name || 'Developer portrait'}
              className="w-20 h-24 rounded-xl object-cover border border-blue-400/40 shrink-0"
            />
            <div className="flex-1 space-y-2 w-full">
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                Developer Portrait Photograph
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg btn-royal text-white text-xs font-semibold cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload New Portrait'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingPhoto}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingPhoto(true);
                      try {
                        const fd = new FormData();
                        fd.append('file', file);
                        const updated = await apiFetch('/admin/settings/developer-avatar', {
                          method: 'POST',
                          body: fd,
                        });
                        setSettings(updated);
                        toast('Developer portrait uploaded & saved!', 'success');
                      } catch (err: any) {
                        toast(err.message, 'error');
                      } finally {
                        setUploadingPhoto(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
                <input
                  type="text"
                  value={dev.avatar_url || ''}
                  onChange={(e) => setDev({ avatar_url: e.target.value, avatar_file_key: '' })}
                  placeholder="/developer/md-abu-tawsif.jpg or https://..."
                  className={`flex-1 min-w-[220px] ${inputCls}`}
                />
              </div>
            </div>
          </div>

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
                Studio / Brand Label
              </label>
              <input
                type="text"
                value={dev.brand || ''}
                onChange={(e) => setDev({ brand: e.target.value })}
                placeholder="AI FOUNDRY"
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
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
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Primary Focus
              </label>
              <input
                type="text"
                value={dev.focus || ''}
                onChange={(e) => setDev({ focus: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                System Status Badge
              </label>
              <input
                type="text"
                value={dev.status || ''}
                onChange={(e) => setDev({ status: e.target.value })}
                placeholder="ONLINE · BUILDING"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
                Current State Tagline
              </label>
              <input
                type="text"
                value={dev.state || ''}
                onChange={(e) => setDev({ state: e.target.value })}
                placeholder="Learning. Building. Experimenting."
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-1">
              Landing Card &amp; Hero Headline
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
                Core Capabilities (one per line or semicolon-separated)
              </label>
              <textarea
                rows={4}
                value={(dev.skills || []).join('\n')}
                onChange={(e) =>
                  setDev({
                    skills: e.target.value
                      .split(/\n|;/)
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
              <textarea
                rows={4}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                AI Foundry Portfolio Link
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
                Secondary Site / Digital Link
              </label>
              <input
                type="text"
                value={dev.links?.digital || ''}
                onChange={(e) => setDev({ links: { ...(dev.links || {}), digital: e.target.value } })}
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
          <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-[#235347]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                Featured Systems Built (AI Foundry /work)
              </label>
              <button
                type="button"
                onClick={() =>
                  setDev({
                    projects: [
                      ...(dev.projects || []),
                      { tag: 'SYS · ACTIVE', title: 'New System', stack: '', summary: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-zinc-300 dark:border-[#235347] text-xs font-semibold hover:border-emerald-500"
              >
                <Plus className="w-3.5 h-3.5" /> Add System Card
              </button>
            </div>

            {(dev.projects || []).map((proj: any, idx: number) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg border border-zinc-200 dark:border-[#235347] space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <input
                    type="text"
                    value={proj.tag || ''}
                    onChange={(e) => {
                      const next = [...(dev.projects || [])];
                      next[idx] = { ...proj, tag: e.target.value };
                      setDev({ projects: next });
                    }}
                    placeholder="Tag (e.g. SYS.01 · ACTIVE)"
                    className={`sm:col-span-4 ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={proj.title || ''}
                    onChange={(e) => {
                      const next = [...(dev.projects || [])];
                      next[idx] = { ...proj, title: e.target.value };
                      setDev({ projects: next });
                    }}
                    placeholder="System Title"
                    className={`sm:col-span-4 ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={proj.stack || ''}
                    onChange={(e) => {
                      const next = [...(dev.projects || [])];
                      next[idx] = { ...proj, stack: e.target.value };
                      setDev({ projects: next });
                    }}
                    placeholder="Tech Stack"
                    className={`sm:col-span-3 ${inputCls}`}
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
                <input
                  type="text"
                  value={proj.summary || ''}
                  onChange={(e) => {
                    const next = [...(dev.projects || [])];
                    next[idx] = { ...proj, summary: e.target.value };
                    setDev({ projects: next });
                  }}
                  placeholder="System architecture & summary..."
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
