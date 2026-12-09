'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, History } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { DetailWorkspaceSkeleton } from '@/components/DataStates';
import MultiFilePlayground from '@/components/MultiFilePlayground';

export default function SubmissionEvaluationDetailPage() {
  const params = useParams();
  const { toast } = useApp();
  const [sub, setSub] = useState<any>(null);
  const [marks, setMarks] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>('');
  const [publish, setPublish] = useState<boolean>(true);

  const load = useCallback(() => {
    apiFetch(`/instructor/submissions/${params.id}`)
      .then((res) => {
        setSub(res);
        setMarks(res.manual_marks || res.marks_awarded || 0);
        setFeedback(res.feedback || '');
      })
      .catch((err) => toast(err.message, 'error'));
  }, [params.id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!sub) return <DetailWorkspaceSkeleton />;

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/instructor/submissions/${sub.id}/evaluate`, {
        method: 'POST',
        body: JSON.stringify({
          manual_marks: Number(marks),
          feedback,
          publish,
        }),
      });
      toast(publish ? 'Evaluation published to student!' : 'Draft evaluation saved.', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/instructor/submissions"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-emerald-500"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Queue
      </Link>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-zinc-500">
          <span>
            STUDENT: {sub.student.full_name} ({sub.student.student_code})
          </span>
          <span>SUBMITTED: {formatDateTime(sub.submitted_at)}</span>
        </div>
        <h1 className="text-xl font-bold">{sub.question.title}</h1>
        <p className="text-xs text-zinc-400 whitespace-pre-line">{sub.question.prompt_markdown}</p>

        {/* Submitted Content */}
        {sub.question.question_type === 'coding' && sub.code_files?.length > 0 ? (
          <MultiFilePlayground
            initialFiles={sub.code_files}
            testCases={sub.question.config?.test_cases || []}
            readOnly
          />
        ) : (
          <div className="p-4 rounded bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-mono text-xs whitespace-pre-wrap">
            {sub.answer_payload?.text || JSON.stringify(sub.answer_payload, null, 2)}
          </div>
        )}

        {sub.attached_files?.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-mono text-zinc-500">ATTACHED FILES</div>
            {sub.attached_files.map((f: any, idx: number) => (
              <a
                key={idx}
                href={f.download_url || '#'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 text-emerald-400 text-xs font-mono mr-2"
              >
                <Download className="w-3.5 h-3.5" /> {f.filename}
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Grading Form */}
      <form
        onSubmit={handleEvaluate}
        className="rounded-xl border border-emerald-500/40 bg-white dark:bg-[#0B2B26] p-6 space-y-4"
      >
        <h2 className="font-bold text-base">
          Assign Marks & Instructor Feedback (Max: {sub.max_marks} pts
          {sub.question.evaluation_mode === 'hybrid' && ` · Auto Earned: ${sub.auto_marks} pts`})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">
              {sub.question.evaluation_mode === 'hybrid'
                ? 'Manual Rubric Marks'
                : 'Total Marks Awarded'}
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer pt-5">
            <input
              type="checkbox"
              checked={publish}
              onChange={(e) => setPublish(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Publish immediately to student & leaderboard</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">
            Written Instructor Feedback
          </label>
          <textarea
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Provide actionable architectural and code quality feedback..."
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
          />
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
        >
          {publish ? 'Save & Publish Evaluation' : 'Save Draft Evaluation'}
        </button>
      </form>

      {/* Auditable Evaluation History */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-5 space-y-3">
        <h3 className="font-bold text-sm flex items-center gap-2">
          <History className="w-4 h-4 text-emerald-500" /> Auditable Evaluation History
        </h3>
        <div className="divide-y divide-zinc-800 text-xs">
          {(sub.history || []).map((h: any) => (
            <div key={h.id} className="py-2.5 flex items-center justify-between gap-2">
              <div>
                <span className="font-semibold">{h.evaluator_name}</span>{' '}
                <span className="font-mono text-zinc-500">({h.evaluation_type})</span>
                <p className="text-zinc-500">{h.feedback}</p>
              </div>
              <div className="text-right font-mono">
                <div className="text-emerald-400 font-bold">
                  {h.marks_awarded} / {h.max_marks}
                </div>
                <div className="text-[11px] text-zinc-500">{formatDateTime(h.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
