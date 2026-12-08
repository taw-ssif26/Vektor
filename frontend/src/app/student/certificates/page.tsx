'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, Download, ExternalLink, GraduationCap } from 'lucide-react';
import { MonolithMark } from '@/components/Shells';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function StudentCertificatesGalleryPage() {
  const { user } = useApp();
  const [certs, setCerts] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/student/certificates')
      .then(setCerts)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-400">Official Credentials</div>
        <h1 className="text-2xl font-bold mt-1">Certificates</h1>
      </div>

      {certs.length === 0 ? (
        <div className="monolith-card rounded-2xl p-10 text-center space-y-3">
          <GraduationCap className="w-10 h-10 text-emerald-400 mx-auto" />
          <div className="font-bold text-base">No certificates issued yet</div>
          <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
            Complete 100% of required tutorials and assessments in an assigned segment or participate in the Grand Contest to automatically generate verifiable PDF certificates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          {certs.map((c) => (
            <div key={c.id} className="monolith-card rounded-2xl p-6 space-y-5">
              {/* Ornate Ivory & Violet Certificate Frame matching Panel 10 */}
              <div className="relative rounded-xl p-6 sm:p-8 bg-gradient-to-br from-[#faf9ff] via-white to-[#eee9ff] text-zinc-900 border-[3px] border-violet-500/70 shadow-xl text-center space-y-3 overflow-hidden">
                {/* Decorative Corner Accents */}
                <div className="pointer-events-none absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-amber-500" />
                <div className="pointer-events-none absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-amber-500" />
                <div className="pointer-events-none absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-amber-500" />
                <div className="pointer-events-none absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-amber-500" />

                <div className="inline-flex items-center gap-2 justify-center">
                  <MonolithMark size={22} />
                  <span className="text-xs font-bold tracking-tight text-violet-900">
                    {c.organization_name || 'Vektor'}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-zinc-900">
                  {c.title_text || 'Certificate of Completion'}
                </h2>

                <div className="text-xs text-zinc-500">Awarded to</div>
                <div className="text-lg sm:text-xl font-extrabold text-violet-800">
                  {user?.full_name || 'Verified Participant'}
                </div>

                <p className="text-xs text-zinc-600 max-w-sm mx-auto">
                  for successfully completing <strong>{c.context_name}</strong>
                </p>

                {/* Ribbon Seal & Signatories */}
                <div className="pt-4 flex items-center justify-between text-[10px] text-zinc-500 border-t border-violet-200">
                  <span className="font-mono">{formatDateTime(c.issued_at)}</span>
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-b from-violet-600 to-indigo-700 text-white shadow">
                    <Award className="w-4 h-4" />
                  </span>
                  <span className="font-mono font-semibold text-violet-800">
                    {c.verification_code}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {c.download_url && (
                  <a
                    href={c.download_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full btn-violet-glow text-white text-xs font-semibold transition-all"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PDF
                  </a>
                )}
                <Link
                  href={`/verify?code=${c.verification_code}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 hover:border-emerald-400 text-xs font-mono transition-colors"
                >
                  Verify Credential <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
