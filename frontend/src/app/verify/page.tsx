'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Download, Search, ShieldAlert } from 'lucide-react';
import { PublicFooter, PublicNavbar } from '@/components/Shells';
import { apiFetch, formatDateTime } from '@/lib/api';

function VerifyCertificateInner() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get('code') || '');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runVerify = async (targetCode: string) => {
    if (!targetCode.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/public/certificates/verify/${encodeURIComponent(targetCode.trim())}`);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = params.get('code');
    if (initial) runVerify(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <div className="text-xs font-mono uppercase text-emerald-500">
          Cryptographic Registry Lookup
        </div>
        <h1 className="text-3xl font-bold">Public Certificate Verification</h1>
        <p className="text-xs text-zinc-500">
          Enter any official verification identifier printed on a certificate PDF to validate authenticity and download the verified credential.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runVerify(code);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="VKTR-2026-XXXXXXXX"
          className="flex-1 px-4 py-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-sm uppercase"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
        >
          <Search className="w-4 h-4" /> {loading ? 'Checking...' : 'Verify'}
        </button>
      </form>

      {result && (
        <div
          className={`rounded-xl border p-6 space-y-4 ${
            result.valid
              ? 'border-emerald-500/40 bg-emerald-500/5'
              : 'border-red-500/40 bg-red-500/5'
          }`}
        >
          {result.valid ? (
            <>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-emerald-500 font-mono text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4" /> AUTHENTIC & ACTIVE CREDENTIAL
                </span>
                <span className="font-mono text-xs text-zinc-500">{result.verification_code}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div>
                  <div className="text-zinc-500 font-mono">RECIPIENT</div>
                  <div className="text-base font-bold mt-0.5">{result.recipient_name}</div>
                  {result.student_code && (
                    <div className="font-mono text-zinc-500">{result.student_code}</div>
                  )}
                </div>
                <div>
                  <div className="text-zinc-500 font-mono">CREDENTIAL</div>
                  <div className="text-sm font-semibold mt-0.5">{result.certificate_title}</div>
                  <div className="text-zinc-500">{result.context_name}</div>
                </div>
                <div>
                  <div className="text-zinc-500 font-mono">ISSUING AUTHORITY</div>
                  <div className="font-medium mt-0.5">{result.organization_name}</div>
                  <div className="text-zinc-500">
                    {result.signatory_name} · {result.signatory_title}
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500 font-mono">ISSUED TIMESTAMP</div>
                  <div className="font-mono mt-0.5">{formatDateTime(result.issued_at)}</div>
                </div>
              </div>
              {result.download_url && (
                <a
                  href={result.download_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Download Official Vector PDF
                </a>
              )}
            </>
          ) : (
            <div className="flex items-start gap-3 text-red-400 text-sm">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Verification Failed</div>
                <p className="text-xs text-zinc-400 mt-1">{result.message}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <div className="min-h-screen flex flex-col tech-grid-bg">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-14">
        <Suspense
          fallback={
            <div className="max-w-xl mx-auto monolith-card p-8 space-y-4">
              <div className="h-6 w-56 rounded skeleton-shimmer" />
              <div className="h-11 w-full rounded-lg skeleton-shimmer" />
              <div className="h-32 w-full rounded-xl skeleton-shimmer" />
            </div>
          }
        >
          <VerifyCertificateInner />
        </Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
