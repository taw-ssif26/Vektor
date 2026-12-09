'use client';

import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Crown, GraduationCap, Lock, Sparkles, Terminal } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { CardGridSkeleton } from '@/components/DataStates';

export default function StudentAchievementsPage() {
  const { toast, refreshUser } = useApp();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [secretInput, setSecretInput] = useState('');

  const load = () => {
    setLoading(true);
    apiFetch('/student/achievements')
      .then((res) => setItems(res.achievements || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretInput.trim()) return;
    try {
      const res = await apiFetch('/student/easter-eggs/claim', {
        method: 'POST',
        body: JSON.stringify({ trigger_key: secretInput.trim() }),
      });
      toast(res.message, 'success');
      setSecretInput('');
      load();
      refreshUser();
    } catch (err: any) {
      toast(err.message || 'Unrecognized trigger code', 'error');
    }
  };

  const completionBadges = items.filter((a) => a.category === 'completion_badge');
  const milestonesAndEggs = items.filter((a) => a.category !== 'completion_badge');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-400">
            Completion Badges · Milestones · Easter Eggs
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">Completion Badges &amp; Achievements</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Complete tutorials, segments, and the Grand Contest to automatically unlock official Completion Badges! Tip: press <code>Alt + Shift + K</code> for a secret signal.
          </p>
        </div>

        <form onSubmit={handleClaim} className="flex gap-2">
          <input
            type="text"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder="Secret challenge code..."
            className="px-4 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0B2B26] font-mono text-xs w-56 focus:outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-violet-glow text-white text-xs font-semibold"
          >
            <Terminal className="w-3.5 h-3.5" /> Redeem
          </button>
        </form>
      </div>

      {/* Primary Completion Badges Tier */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Crown className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-bold">Official Completion Badges</h2>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {completionBadges.map((a, idx) => {
            const Icon =
              a.code === 'FULL_PLATFORM_COMPLETION_BADGE'
                ? Crown
                : a.code === 'CURRICULUM_COMPLETION_BADGE'
                ? GraduationCap
                : Award;
            return (
              <div
                key={a.id}
                className={`rounded-2xl border p-6 space-y-4 transition-all ${
                  a.earned
                    ? 'border-[#22c55e]/55 bg-gradient-to-b from-[#22c55e]/15 to-[#0B2B26] shadow-[0_0_28px_-8px_rgba(34,197,94,0.45)]'
                    : 'monolith-card opacity-90'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      a.earned
                        ? 'bg-gradient-to-br from-[#22c55e] to-emerald-600 text-zinc-950'
                        : 'bg-[#1e1942] border border-emerald-500/30 text-emerald-300'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 font-mono text-xs font-bold">
                    +{a.points} PTS
                  </span>
                </div>

                <div>
                  <div className="text-[10px] font-mono uppercase text-emerald-400">
                    TIER 0{idx + 1} COMPLETION BADGE
                  </div>
                  <h3 className="font-bold text-base mt-0.5">{a.title}</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                    {a.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-200/70 dark:border-zinc-800/80 text-xs font-mono">
                  {a.earned ? (
                    <span className="inline-flex items-center gap-1.5 text-[#22c55e] font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Earned {formatDateTime(a.earned_at)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-zinc-400">
                      <Lock className="w-3.5 h-3.5" /> Automatically awarded upon 100% completion
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Milestones & Hidden Signals */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold">Milestones &amp; Hidden Signals</h2>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {milestonesAndEggs.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border p-5 space-y-3 ${
                a.earned
                  ? 'border-emerald-500/45 bg-emerald-500/10'
                  : 'monolith-card opacity-85'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-emerald-400">
                  {a.is_hidden ? <Sparkles className="w-3.5 h-3.5" /> : <Award className="w-3.5 h-3.5" />}
                  {a.category.replace('_', ' ')}
                </span>
                <span className="font-mono text-xs font-bold text-amber-300">+{a.points} PTS</span>
              </div>
              <div>
                <h3 className="font-bold text-base">{a.title}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  {a.description}
                </p>
              </div>
              <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70 text-[11px] font-mono">
                {a.earned ? (
                  <span className="inline-flex items-center gap-1 text-[#22c55e]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Unlocked {formatDateTime(a.earned_at)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-zinc-500">
                    <Lock className="w-3.5 h-3.5" /> Locked
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}
