'use client';

import React, { useEffect, useState } from 'react';
import { Award, Crown, Trophy } from 'lucide-react';
import { apiFetch } from '@/lib/api';

export function LeaderboardView() {
  const [scope, setScope] = useState<'overall' | 'segment' | 'contest'>('overall');
  const [segmentId, setSegmentId] = useState<string>('');
  const [contestId, setContestId] = useState<string>('');
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ scope });
    if (scope === 'segment' && segmentId) params.set('segment_id', segmentId);
    if (scope === 'contest' && contestId) params.set('contest_id', contestId);

    apiFetch(`/public/leaderboard?${params.toString()}`)
      .then((res) => {
        setData(res);
        setError(null);
        if (scope === 'segment' && !segmentId && res.segments?.[0]) {
          setSegmentId(String(res.segments[0].id));
        }
        if (scope === 'contest' && !contestId && res.contests?.[0]) {
          setContestId(String(res.contests[0].id));
        }
      })
      .catch((err) => setError(err.message));
  }, [scope, segmentId, contestId]);

  const tabLabels: Record<'overall' | 'segment' | 'contest', string> = {
    overall: 'Overall',
    segment: 'Segments',
    contest: 'Contest',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 uppercase">
            <Trophy className="w-3.5 h-3.5 text-amber-400" /> Verified Championship Standings
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">Leaderboard</h1>
        </div>

        {/* Pill Tabs matching Panel 6: Overall | Segments | Contest */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-[#141129]">
            {(['overall', 'segment', 'contest'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  scope === s
                    ? 'btn-violet-glow text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {tabLabels[s]}
              </button>
            ))}
          </div>

          {scope === 'segment' && data?.segments?.length > 0 && (
            <select
              value={segmentId}
              onChange={(e) => setSegmentId(e.target.value)}
              className="px-3.5 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#141129] text-xs"
            >
              {data.segments.map((seg: any) => (
                <option key={seg.id} value={seg.id}>
                  {seg.name}
                </option>
              ))}
            </select>
          )}

          {scope === 'contest' && data?.contests?.length > 0 && (
            <select
              value={contestId}
              onChange={(e) => setContestId(e.target.value)}
              className="px-3.5 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#141129] text-xs"
            >
              {data.contests.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-400">
          {error}
        </div>
      ) : (
        <div className="monolith-card rounded-2xl overflow-x-auto p-2">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800/90 text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Institution</th>
                <th className="px-4 py-3 font-semibold">Practice</th>
                <th className="px-4 py-3 font-semibold">Contest</th>
                <th className="px-4 py-3 font-semibold">Badges</th>
                <th className="px-4 py-3 font-semibold">Points</th>
                <th className="px-4 py-3 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/60">
              {(data?.entries || []).map((row: any) => {
                const isFirst = row.rank === 1;
                const isSecond = row.rank === 2;
                const isThird = row.rank === 3;
                const initials =
                  row.full_name
                    ?.split(' ')
                    .map((n: string) => n[0])
                    .slice(0, 2)
                    .join('') || 'U';
                return (
                  <tr
                    key={row.student_id}
                    className={`transition-colors ${
                      isFirst
                        ? 'bg-emerald-500/15'
                        : 'hover:bg-zinc-50/70 dark:hover:bg-[#181436]/70'
                    }`}
                  >
                    <td className="px-4 py-3.5 font-mono font-bold">
                      {isFirst ? (
                        <Crown className="w-4 h-4 text-amber-400" />
                      ) : isSecond ? (
                        <Crown className="w-4 h-4 text-zinc-300" />
                      ) : isThird ? (
                        <Crown className="w-4 h-4 text-amber-600" />
                      ) : (
                        <span className="text-zinc-400">{row.rank}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div>
                          <div className="font-semibold text-sm">{row.full_name}</div>
                          <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                            {row.student_code}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-zinc-500 dark:text-zinc-400">
                      {row.institution || '—'}
                    </td>
                    <td className="px-4 py-3.5 font-mono">{row.practice_score}</td>
                    <td className="px-4 py-3.5 font-mono">{row.contest_score}</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono">
                        <Award className="w-3 h-3 text-amber-400" /> {row.achievements_count} (+{row.achievement_points})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-sm font-extrabold">
                      {row.total_score}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono">
                      {row.solved_questions > 0 ? (
                        <span className="text-[#22c55e] font-semibold">
                          ▲ {row.solved_questions} Solved
                        </span>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
