'use client';

import React, { useEffect, useState } from 'react';
import { PublicFooter, PublicNavbar } from '@/components/Shells';
import { Skeleton } from '@/components/DataStates';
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
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    apiFetch('/public/landing')
      .then((res) => setSettings(res?.settings || {}))
      .catch(() => setSettings({}))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar settingsOverride={settings || undefined} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-[0.14em] text-[#235347] dark:text-[#8EB69B] font-semibold">
            {eyebrow}
          </div>
          <h1 className="font-display text-3xl font-bold mt-1 text-[#051F20] dark:text-[#DAF1DE]">{title}</h1>
        </div>
        <div className="monolith-card p-6 sm:p-8 text-sm text-zinc-700 dark:text-[#DAF1DE]/90 whitespace-pre-line leading-relaxed">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : settingKey === 'contact_email' ? (
            <div className="space-y-2.5">
              <p>
                Event Operations Email:{' '}
                <strong className="font-mono text-[#163832] dark:text-[#DAF1DE]">
                  {settings?.contact_email || 'operations@codesphere.org'}
                </strong>
              </p>
              <p>
                Headquarters:{' '}
                <strong className="text-[#163832] dark:text-[#DAF1DE]">
                  {settings?.location || 'Dhaka, Bangladesh'}
                </strong>
              </p>
            </div>
          ) : (
            settings?.[settingKey] || 'No content published yet.'
          )}
        </div>
      </main>
      <PublicFooter settingsOverride={settings || undefined} />
    </div>
  );
}
