'use client';

import React, { useEffect, useState } from 'react';
import { Award, Crown, Search, Trophy } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { PaginationBar, TableRowsSkeleton } from '@/components/DataStates';

export function LeaderboardView() {
  const [scope, setScope] = useState<'overall' | 'segment' | 'contest'>('overall');
  const [segmentId, setSegmentId] = useState<string>('');
  const [contestId, setContestId] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      scope,
      page: String(page),
      page_size: String(pageSize),
    });
    if (scope === 'segment' && segmentId) params.set('segment_id', segmentId);
    if (scope === 'contest' && contestId) params.set('contest_id', contestId);
    if (search.trim()) params.set('search', search.trim());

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
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [scope, segmentId, contestId, search, page, pageSize]);

  const tabLabels: Record<'overall' | 'segment' | 'contest', string> = {
    overall: 'Overall',
    segment: 'Segments',
    contest: 'Contest',
  };

  const entries = data?.entries || [];
  const total = typeof data?.total === 'number' ? data.total : entries.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#235347] dark:text-[#8EB69B] uppercase">
            <Trophy className="w-3.5 h-3.5 text-amber-400" /> Verified Championship Standings
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-[#051F20] dark:text-[#DAF1DE]">
            Leaderboard
          </h1>
        </div>

        {/* Scope Pill Tabs + Search + Selectors */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID or institution..."
              className="pl-8 pr-3.5 py-1.5 rounded-full border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs text-[#051F20] dark:text-[#DAF1DE] focus:outline-none focus:border-[#8EB69B]"
            />
          </div>

          <div className="inline-flex p-1 rounded-full border border-zinc-200 dark:border-[#235347] bg-[#EBF5EE] dark:bg-[#0B2B26]">
            {(['overall', 'segment', 'contest'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setScope(s);
                  setPage(1);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  scope === s
                    ? 'btn-violet-glow text-white'
                    : 'text-zinc-600 dark:text-[#8EB69B] hover:text-[#051F20] dark:hover:text-[#DAF1DE]'
                }`}
              >
                {tabLabels[s]}
              </button>
            ))}
          </div>

          {scope === 'segment' && data?.segments?.length > 0 && (
            <select
              value={segmentId}
              onChange={(e) => {
                setSegmentId(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-full border border-zinc-300 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs"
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
              onChange={(e) => {
                setContestId(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-full border border-zinc-300 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs"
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
        <div className="monolith-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 dark:border-[#235347] bg-[#F4FAF6] dark:bg-[#051F20]/50 text-zinc-500 dark:text-[#8EB69B] font-mono uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Participant</th>
                  <th className="px-4 py-3 font-semibold">Institution</th>
                  <th className="px-4 py-3 font-semibold">Practice</th>
                  <th className="px-4 py-3 font-semibold">Contest</th>
                  <th className="px-4 py-3 font-semibold">Badges</th>
                  <th className="px-4 py-3 font-semibold">Total Points</th>
                  <th className="px-4 py-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/70 dark:divide-[#235347]/65">
                {loading ? (
                  <TableRowsSkeleton rows={8} cols={8} />
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-zinc-500 dark:text-[#8EB69B]">
                      {search
                        ? 'No leaderboard participants match your search.'
                        : 'No published rankings yet. Standings update automatically as evaluations are published.'}
                    </td>
                  </tr>
                ) : (
                  entries.map((row: any) => {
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
                            ? 'bg-[#DAF1DE]/60 dark:bg-[#235347]/45'
                            : 'hover:bg-[#F4FAF6] dark:hover:bg-[#163832]/65'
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
                            <span className="text-zinc-500 dark:text-[#8EB69B]">{row.rank}</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#235347] to-[#163832] text-[#DAF1DE] text-xs font-bold flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <div>
                              <div className="font-semibold text-sm text-[#051F20] dark:text-[#DAF1DE]">
                                {row.full_name}
                              </div>
                              <div className="font-mono text-[11px] text-zinc-500 dark:text-[#8EB69B]">
                                {row.student_code}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-500 dark:text-[#8EB69B]">
                          {row.institution || '—'}
                        </td>
                        <td className="px-4 py-3.5 font-mono">{row.practice_score}</td>
                        <td className="px-4 py-3.5 font-mono">{row.contest_score}</td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DAF1DE]/70 dark:bg-[#163832] border border-[#8EB69B]/45 text-[#163832] dark:text-[#DAF1DE] font-mono">
                            <Award className="w-3 h-3 text-amber-400" /> {row.achievements_count} (+{row.achievement_points})
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-sm font-extrabold text-[#051F20] dark:text-[#DAF1DE]">
                          {row.total_score}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono">
                          {row.solved_questions > 0 ? (
                            <span className="text-[#235347] dark:text-[#8EB69B] font-semibold">
                              ▲ {row.solved_questions} Solved
                            </span>
                          ) : (
                            <span className="text-zinc-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && total > 0 && (
            <PaginationBar
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 20, 50, 100]}
              itemLabel="participants"
            />
          )}
        </div>
      )}
    </div>
  );
}
