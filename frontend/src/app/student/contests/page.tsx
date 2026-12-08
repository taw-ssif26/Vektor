'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock, ShieldAlert, Trophy } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function StudentContestsOverviewPage() {
  const { toast } = useApp();
  const router = useRouter();
  const [contests, setContests] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/student/contests')
      .then(setContests)
      .catch(() => {});
  }, []);

  const handleEnter = async (contestId: number) => {
    try {
      await apiFetch(`/student/contests/${contestId}/enter`, { method: 'POST' });
      router.push(`/student/contests/${contestId}`);
    } catch (err: any) {
      toast(err.message || 'Unable to enter contest', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-400">Championship Arena</div>
        <h1 className="text-2xl sm:text-3xl font-bold mt-1">Contest Page</h1>
      </div>

      {/* PANEL 7: GRAND CONTEST GOLDEN TROPHY CARD */}
      {contests.map((c) => (
        <div
          key={c.id}
          className="relative overflow-hidden rounded-3xl border border-emerald-500/40 bg-gradient-to-b from-[#163832] via-[#0B2B26] to-[#051F20] text-zinc-100 p-8 sm:p-12 shadow-portal"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[380px] h-[200px] rounded-full bg-amber-400/15 blur-3xl"
          />

          <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
            {/* Glowing Golden Trophy */}
            <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-b from-amber-400/25 to-amber-600/10 border border-amber-400/45 flex items-center justify-center shadow-ember">
              <Trophy className="w-11 h-11 text-amber-400 drop-shadow-[0_0_16px_rgba(251,191,36,0.65)]" />
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white">{c.title}</h2>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {c.description || 'The ultimate challenge awaits!'}
              </p>
            </div>

            {/* 3 Stat Cards matching Panel 7: Starts | Duration | Total Marks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="rounded-xl border border-zinc-800 bg-[#0B2B26]/90 p-4">
                <div className="text-xs text-zinc-400">Starts</div>
                <div className="text-sm sm:text-base font-bold text-white mt-1">
                  {formatDateTime(c.start_at)}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#0B2B26]/90 p-4">
                <div className="text-xs text-zinc-400">Duration</div>
                <div className="text-sm sm:text-base font-bold text-white mt-1">
                  {Math.round((c.duration_minutes || 180) / 60)} hours ({c.duration_minutes} min)
                </div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#0B2B26]/90 p-4">
                <div className="text-xs text-zinc-400">Total Marks</div>
                <div className="text-sm sm:text-base font-bold text-amber-300 mt-1">
                  {c.total_marks} ({c.questions_count} Problems)
                </div>
              </div>
            </div>

            {c.rules?.length > 0 && (
              <ul className="space-y-1.5 text-xs text-zinc-300 text-left max-w-xl mx-auto bg-[#0B2B26]/70 border border-zinc-800 rounded-xl p-4">
                {c.rules.map((r: string, idx: number) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-2 space-y-3">
              <div>
                {c.participation?.status === 'submitted' ? (
                  <button
                    type="button"
                    onClick={() => router.push(`/student/contests/${c.id}`)}
                    className="px-8 py-3 rounded-full border border-emerald-400/50 bg-emerald-500/15 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-500/25 transition-all"
                  >
                    View Finalized Contest Summary
                  </button>
                ) : c.status === 'active' && c.eligible ? (
                  <button
                    type="button"
                    onClick={() => handleEnter(c.id)}
                    className="px-9 py-3.5 rounded-full btn-violet-glow font-bold text-sm transition-all"
                  >
                    {c.participation ? 'Resume Contest Arena →' : 'Enter Contest Now →'}
                  </button>
                ) : (
                  <span className="inline-block px-6 py-2.5 rounded-full border border-zinc-700 text-xs font-mono text-zinc-400">
                    {c.eligible ? `Contest Status: ${c.status}` : 'Not in eligible segment'}
                  </span>
                )}
              </div>

              <div>
                {c.participation ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#22c55e]">
                    <Clock className="w-3.5 h-3.5" /> Session Status: {c.participation.status.toUpperCase()}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Official countdown starts immediately upon entry
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
