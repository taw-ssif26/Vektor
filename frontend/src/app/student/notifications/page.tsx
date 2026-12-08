'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function NotificationsPage() {
  const { refreshUser, toast } = useApp();
  const [items, setItems] = useState<any[]>([]);

  const load = () => {
    apiFetch('/student/notifications')
      .then(setItems)
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await apiFetch('/student/notifications/read-all', { method: 'POST' });
    toast('All notifications marked read', 'info');
    load();
    refreshUser();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Inbox</div>
          <h1 className="text-2xl font-bold mt-1">Notifications & Alerts</h1>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
        >
          <CheckCheck className="w-4 h-4 text-emerald-500" /> Mark All Read
        </button>
      </div>

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-8 text-center text-xs text-zinc-500">
            <Bell className="w-6 h-6 mx-auto mb-2 opacity-50" />
            No notifications yet.
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`rounded-lg border p-4 flex items-start justify-between gap-4 ${
                n.is_read
                  ? 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26]'
                  : 'border-emerald-500/40 bg-emerald-500/5'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{n.title}</span>
                  {!n.is_read && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-zinc-950 font-mono text-[10px] font-bold">
                      NEW
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500">{n.message}</p>
                {n.link_url && (
                  <Link href={n.link_url} className="inline-block text-xs text-emerald-500 hover:underline pt-1">
                    Open details →
                  </Link>
                )}
              </div>
              <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                {formatDateTime(n.created_at)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
