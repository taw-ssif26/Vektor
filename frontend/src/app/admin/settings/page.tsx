'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminPlatformSettingsPage() {
  const { toast } = useApp();
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    apiFetch('/admin/settings').then(setSettings).catch(() => {});
  }, []);

  if (!settings) return <div className="font-mono text-xs text-zinc-500">Loading settings...</div>;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setSettings(updated);
      toast('Platform customization saved!', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">
            Zero-Code Event Customization
          </div>
          <h1 className="text-2xl font-bold mt-1">Platform Branding, Public Content & Policies</h1>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
        >
          <Save className="w-4 h-4" /> Save All Settings
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-6 space-y-4">
        <h2 className="font-bold text-base">Landing Page & Event Identity</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Platform Name</label>
            <input
              type="text"
              value={settings.platform_name || ''}
              onChange={(e) => setSettings({ ...settings, platform_name: e.target.value })}
              className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Hero Tagline</label>
            <input
              type="text"
              value={settings.platform_tagline || ''}
              onChange={(e) => setSettings({ ...settings, platform_tagline: e.target.value })}
              className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Hero Subtitle</label>
          <textarea
            rows={2}
            value={settings.hero_subtitle || ''}
            onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.public_leaderboard_enabled)}
              onChange={(e) =>
                setSettings({ ...settings, public_leaderboard_enabled: e.target.checked })
              }
              className="accent-emerald-500"
            />
            <span>Publish Leaderboard Publicly</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.maintenance_mode)}
              onChange={(e) =>
                setSettings({ ...settings, maintenance_mode: e.target.checked })
              }
              className="accent-emerald-500"
            />
            <span>Maintenance Banner Mode</span>
          </label>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-6 space-y-4">
        <h2 className="font-bold text-base">Meet the Developer Page Content</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Developer Name</label>
            <input
              type="text"
              value={settings.developer_profile?.name || ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  developer_profile: { ...settings.developer_profile, name: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Role / Title</label>
            <input
              type="text"
              value={settings.developer_profile?.role || ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  developer_profile: { ...settings.developer_profile, role: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Introduction</label>
          <textarea
            rows={3}
            value={settings.developer_profile?.introduction || ''}
            onChange={(e) =>
              setSettings({
                ...settings,
                developer_profile: {
                  ...settings.developer_profile,
                  introduction: e.target.value,
                },
              })
            }
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          />
        </div>
      </div>
    </form>
  );
}
