'use client';

import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { PaginationBar, Skeleton } from '@/components/DataStates';

export default function AdminAuditAndSecurityPage() {
  const [search, setSearch] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [auditPageSize, setAuditPageSize] = useState(15);
  const [loginPage, setLoginPage] = useState(1);
  const [loginPageSize, setLoginPageSize] = useState(15);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>({
    audit_total: 0,
    audit_logs: [],
    login_total: 0,
    login_history: [],
  });

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      audit_page: String(auditPage),
      audit_page_size: String(auditPageSize),
      login_page: String(loginPage),
      login_page_size: String(loginPageSize),
    });
    if (search.trim()) params.set('search', search.trim());

    apiFetch(`/admin/audit-logs?${params.toString()}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, auditPage, auditPageSize, loginPage, loginPageSize]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">
            Immutable Governance Ledger
          </div>
          <h1 className="font-display text-2xl font-bold mt-1">
            Audit Logs &amp; Authentication Telemetry
          </h1>
        </div>

        <div className="relative min-w-[260px]">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setAuditPage(1);
              setLoginPage(1);
            }}
            placeholder="Filter action, actor email, entity, IP..."
            className="w-full pl-8 pr-3.5 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs focus:outline-none focus:border-[#8EB69B]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Audit Logs Ledger */}
        <div className="lg:col-span-7 monolith-card overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#235347] flex items-center justify-between">
            <h2 className="font-display font-bold text-sm">Privileged Administrative Operations</h2>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-[#8EB69B]">
              {data.audit_total ?? data.audit_logs.length} events
            </span>
          </div>

          <div className="divide-y divide-zinc-200/70 dark:divide-[#235347]/70 px-5 text-xs">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3.5 w-28" />
                  </div>
                  <Skeleton className="h-3.5 w-64" />
                </div>
              ))
            ) : (data.audit_logs || []).length === 0 ? (
              <div className="py-10 text-center text-zinc-500">No audit records match.</div>
            ) : (
              data.audit_logs.map((a: any) => (
                <div key={a.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-[#235347] dark:text-[#DAF1DE] font-semibold">
                      {a.action}
                    </span>
                    <span className="text-zinc-500 dark:text-[#8EB69B]">
                      {formatDateTime(a.created_at)}
                    </span>
                  </div>
                  <div className="text-zinc-500 dark:text-[#8EB69B]">
                    Actor: {a.actor_email || 'system'} · Target: {a.entity_type} #{a.entity_id || '—'}
                  </div>
                  {a.details && Object.keys(a.details).length > 0 && (
                    <pre className="text-[11px] text-zinc-600 dark:text-[#8EB69B] bg-[#F4FAF6] dark:bg-[#051F20] p-2 rounded-lg border border-zinc-200/70 dark:border-[#235347]/60 overflow-x-auto">
                      {JSON.stringify(a.details)}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>

          {!loading && (data.audit_total || 0) > 0 && (
            <PaginationBar
              page={auditPage}
              pageSize={auditPageSize}
              total={data.audit_total}
              onPageChange={setAuditPage}
              onPageSizeChange={setAuditPageSize}
              pageSizeOptions={[10, 15, 30, 50]}
              itemLabel="events"
            />
          )}
        </div>

        {/* Login & Brute-Force Guard History */}
        <div className="lg:col-span-5 monolith-card overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#235347] flex items-center justify-between">
            <h2 className="font-display font-bold text-sm">Login &amp; Brute-Force Guard</h2>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-[#8EB69B]">
              {data.login_total ?? data.login_history.length} attempts
            </span>
          </div>

          <div className="divide-y divide-zinc-200/70 dark:divide-[#235347]/70 px-5 text-xs">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-4 w-12" />
                </div>
              ))
            ) : (data.login_history || []).length === 0 ? (
              <div className="py-10 text-center text-zinc-500">No login telemetry recorded yet.</div>
            ) : (
              data.login_history.map((l: any) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono truncate">{l.email_attempted}</div>
                    <div className="text-[11px] text-zinc-500 dark:text-[#8EB69B]">
                      {l.ip_address || 'local'} · {formatDateTime(l.created_at)}
                    </div>
                  </div>
                  <span
                    className={`font-mono uppercase text-[11px] font-semibold shrink-0 ${
                      l.success ? 'text-emerald-600 dark:text-[#DAF1DE]' : 'text-red-400'
                    }`}
                  >
                    {l.success ? 'OK' : l.failure_reason || 'FAIL'}
                  </span>
                </div>
              ))
            )}
          </div>

          {!loading && (data.login_total || 0) > 0 && (
            <PaginationBar
              page={loginPage}
              pageSize={loginPageSize}
              total={data.login_total}
              onPageChange={setLoginPage}
              onPageSizeChange={setLoginPageSize}
              pageSizeOptions={[10, 15, 30, 50]}
              itemLabel="logins"
            />
          )}
        </div>
      </div>
    </div>
  );
}
