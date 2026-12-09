'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { PaginationBar, Skeleton } from '@/components/DataStates';

export default function NotificationsPage() {
  const { refreshUser, toast } = useApp();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (unreadOnly) params.set('unread_only', 'true');

    apiFetch(`/student/notifications?${params.toString()}`)
      .then((res) => {
        if (Array.isArray(res)) {
          setItems(res);
          setTotal(res.length);
        } else {
          setItems(res.items || []);
          setTotal(typeof res.total === 'number' ? res.total : (res.items || []).length);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [unreadOnly, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    await apiFetch('/student/notifications/read-all', { method: 'POST' });
    toast('All notifications marked read', 'info');
    load();
    refreshUser();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">Inbox</div>
          <h1 className="font-display text-2xl font-bold mt-1">Notifications &amp; Alerts</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUnreadOnly((v) => !v);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
              unreadOnly
                ? 'btn-royal text-white border-transparent'
                : 'border-zinc-300 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-zinc-600 dark:text-[#8EB69B]'
            }`}
          >
            {unreadOnly ? 'Showing Unread' : 'Unread Only'}
          </button>

          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-zinc-300 dark:border-[#235347] bg-white dark:bg-[#0B2B26] hover:border-[#8EB69B] text-xs font-medium"
          >
            <CheckCheck className="w-4 h-4 text-emerald-500" /> Mark All Read
          </button>
        </div>
      </div>

      <div className="monolith-card overflow-hidden">
        <div className="divide-y divide-zinc-200/70 dark:divide-[#235347]/70">
          {loading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="p-4 flex items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3.5 w-3/4" />
                </div>
                <Skeleton className="h-3.5 w-24 shrink-0" />
              </div>
            ))
          ) : items.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-500">
              <Bell className="w-6 h-6 mx-auto mb-2 opacity-50" />
              {unreadOnly ? 'You are all caught up — no unread notifications.' : 'No notifications yet.'}
            </div>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                  n.is_read
                    ? 'bg-white dark:bg-[#0B2B26]'
                    : 'bg-[#DAF1DE]/45 dark:bg-[#163832]/65'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{n.title}</span>
                    {!n.is_read && (
                      <span className="px-1.5 py-0.5 rounded bg-[#235347] dark:bg-[#DAF1DE] text-[#DAF1DE] dark:text-[#051F20] font-mono text-[10px] font-bold">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-[#8EB69B]">{n.message}</p>
                  {n.link_url && (
                    <Link
                      href={n.link_url}
                      className="inline-block text-xs text-[#235347] dark:text-[#DAF1DE] font-semibold hover:underline pt-1"
                    >
                      Open details →
                    </Link>
                  )}
                </div>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-[#8EB69B] shrink-0">
                  {formatDateTime(n.created_at)}
                </span>
              </div>
            ))
          )}
        </div>

        {!loading && total > 0 && (
          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[8, 12, 25, 50]}
            itemLabel="notifications"
          />
        )}
      </div>
    </div>
  );
}
