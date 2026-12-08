'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch, formatDateTime } from '@/lib/api';

export default function AdminAuditAndSecurityPage() {
  const [data, setData] = useState<any>({ audit_logs: [], login_history: [] });

  useEffect(() => {
    apiFetch('/admin/audit-logs').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">
          Immutable Governance Ledger
        </div>
        <h1 className="text-2xl font-bold mt-1">Audit Logs & Authentication Telemetry</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 space-y-3">
          <h2 className="font-bold text-sm">Privileged Administrative Operations</h2>
          <div className="divide-y divide-zinc-800 text-xs max-h-[540px] overflow-y-auto">
            {data.audit_logs.map((a: any) => (
              <div key={a.id} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between font-mono">
                  <span className="text-emerald-400 font-semibold">{a.action}</span>
                  <span className="text-zinc-500">{formatDateTime(a.created_at)}</span>
                </div>
                <div className="text-zinc-400">
                  Actor: {a.actor_email} · Target: {a.entity_type} #{a.entity_id || '—'}
                </div>
                {a.details && Object.keys(a.details).length > 0 && (
                  <pre className="text-[11px] text-zinc-500 bg-zinc-950 p-2 rounded overflow-x-auto">
                    {JSON.stringify(a.details)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 space-y-3">
          <h2 className="font-bold text-sm">Login & Brute-Force Guard History</h2>
          <div className="divide-y divide-zinc-800 text-xs max-h-[540px] overflow-y-auto">
            {data.login_history.map((l: any) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono">{l.email_attempted}</div>
                  <div className="text-[11px] text-zinc-500">
                    {l.ip_address || 'local'} · {formatDateTime(l.created_at)}
                  </div>
                </div>
                <span
                  className={`font-mono uppercase ${
                    l.success ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {l.success ? 'OK' : l.failure_reason || 'FAIL'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
