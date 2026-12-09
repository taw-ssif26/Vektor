'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Lock, Timer, Trophy } from 'lucide-react';
import { apiFetch, formatDuration } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { DetailWorkspaceSkeleton } from '@/components/DataStates';
import QuestionSolverCard from '@/components/QuestionSolverCard';

export default function GrandContestArenaPage() {
  const params = useParams();
  const { toast } = useApp();
  const [arena, setArena] = useState<any>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [remainingSecs, setRemainingSecs] = useState<number>(0);
  const [confirmFinalize, setConfirmFinalize] = useState(false);

  const loadArena = useCallback(() => {
    apiFetch(`/student/contests/${params.id}/arena`)
      .then(setArena)
      .catch((err) => toast(err.message, 'error'));
  }, [params.id, toast]);

  useEffect(() => {
    loadArena();
  }, [loadArena]);

  useEffect(() => {
    const deadline = arena?.participation?.personal_deadline_at;
    if (!deadline) return;
    const tick = () => {
      const diff = Math.floor((new Date(deadline).getTime() - Date.now()) / 1000);
      setRemainingSecs(Math.max(0, diff));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [arena?.participation?.personal_deadline_at]);

  if (!arena) {
    return <DetailWorkspaceSkeleton />;
  }

  const questions = arena.questions || [];
  const activeQuestion = questions[activeIdx];
  const finalized = arena.participation?.status === 'submitted' || remainingSecs <= 0;
  const solvedCount = questions.filter((q: any) => q.attempts_used > 0).length;

  const handleFinalize = async () => {
    try {
      const res = await apiFetch(`/student/contests/${params.id}/finalize`, { method: 'POST' });
      if (res?.unlocked_completion_badges?.includes('FULL_PLATFORM_COMPLETION_BADGE')) {
        toast('100% Grand Champion Completion Badge Unlocked! (+150 PTS)', 'success');
      } else {
        toast('Final contest submission locked and recorded!', 'success');
      }
      setConfirmFinalize(false);
      loadArena();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Competition Command Header */}
      <div className="rounded-xl border border-amber-500/40 bg-zinc-950 text-zinc-100 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-400 uppercase">
            <Trophy className="w-3.5 h-3.5" /> GRAND CONTEST LIVE ARENA
          </div>
          <h1 className="text-lg sm:text-xl font-bold">{arena.contest.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`px-3.5 py-2 rounded-md border font-mono text-sm font-bold flex items-center gap-2 ${
              remainingSecs < 300
                ? 'border-red-500/50 bg-red-500/15 text-red-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>{finalized ? 'LOCKED' : formatDuration(remainingSecs)}</span>
          </div>

          <div className="text-xs font-mono text-zinc-400 px-2">
            Answered: {solvedCount}/{questions.length}
          </div>

          {!finalized && (
            <button
              type="button"
              onClick={() => setConfirmFinalize(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs"
            >
              <Lock className="w-3.5 h-3.5" /> Final Submit
            </button>
          )}
        </div>
      </div>

      {remainingSecs > 0 && remainingSecs < 600 && !finalized && (
        <div className="p-3 rounded border border-red-500/40 bg-red-500/10 text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Less than 10 minutes remaining. Submit all completed problems before time expires.</span>
        </div>
      )}

      {confirmFinalize && (
        <div className="p-5 rounded-lg border border-amber-500/50 bg-zinc-900 text-zinc-100 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs space-y-1">
            <div className="font-bold text-sm text-amber-400">Confirm Final Contest Lock</div>
            <p className="text-zinc-400">
              You have submitted answers for {solvedCount} of {questions.length} problems. Once finalized, no further edits or submissions are permitted.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmFinalize(false)}
              className="px-3 py-1.5 rounded border border-zinc-700 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleFinalize}
              className="px-4 py-1.5 rounded bg-amber-500 text-zinc-950 font-semibold text-xs"
            >
              Lock Final Contest Submission
            </button>
          </div>
        </div>
      )}

      {/* Problem Navigator Pills */}
      <div className="flex flex-wrap gap-2">
        {questions.map((q: any, idx: number) => {
          const answered = q.attempts_used > 0;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`px-3.5 py-2 rounded-md border text-xs font-mono flex items-center gap-2 transition-colors ${
                activeIdx === idx
                  ? 'border-amber-500 bg-amber-500/15 text-amber-500 font-bold'
                  : answered
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
              }`}
            >
              <span>P{idx + 1}</span>
              <span>({q.marks}p)</span>
              {answered && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
            </button>
          );
        })}
      </div>

      {/* Active Contest Problem */}
      {activeQuestion && (
        <QuestionSolverCard
          key={activeQuestion.id}
          question={activeQuestion}
          index={activeIdx}
          disabled={finalized}
          draftValue={arena.participation?.saved_drafts?.[String(activeQuestion.id)]}
          onDraftChange={(val) => {
            apiFetch(`/student/contests/${params.id}/drafts`, {
              method: 'POST',
              body: JSON.stringify({ drafts: { [String(activeQuestion.id)]: val } }),
            }).catch(() => {});
          }}
          onSubmitted={loadArena}
        />
      )}
    </div>
  );
}
