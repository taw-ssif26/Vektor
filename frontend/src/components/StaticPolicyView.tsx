'use client';

import React, { useEffect, useState } from 'react';
import { PublicFooter, PublicNavbar } from '@/components/Shells';
import { apiFetch } from '@/lib/api';

export default function StaticPolicyView({
  settingKey,
  eyebrow,
  title,
}: {
  settingKey: string;
  eyebrow: string;
  title: string;
}) {
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    apiFetch('/public/landing')
      .then((res) => setSettings(res?.settings || {}))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">{eyebrow}</div>
          <h1 className="text-3xl font-bold mt-1">{title}</h1>
        </div>
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 sm:p-8 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
          {settings?.[settingKey] || 'Loading platform documentation...'}
          {settingKey === 'contact_email' && settings && (
            <div className="space-y-2">
              <p>Event Operations Email: <strong>{settings.contact_email}</strong></p>
              <p>Headquarters: <strong>{settings.location}</strong></p>
            </div>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
