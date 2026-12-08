'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileUp,
  History,
  Send,
  Timer,
  UploadCloud,
} from 'lucide-react';
import { apiFetch, formatDuration } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import MultiFilePlayground, {
  ProjectFile,
  TestCaseResult,
} from '@/components/MultiFilePlayground';

interface Props {
  question: any;
  index: number;
  onSubmitted?: () => void;
  draftValue?: any;
  onDraftChange?: (val: any) => void;
  disabled?: boolean;
}

export default function QuestionSolverCard({
  question,
  index,
  onSubmitted,
  draftValue,
  onDraftChange,
  disabled = false,
}: Props) {
  const { toast } = useApp();
  const cfg = question.config || {};

  const [selectedOptions, setSelectedOptions] = useState<string[]>(
    draftValue?.selected_options || []
  );
  const [blanks, setBlanks] = useState<string[]>(
    draftValue?.blanks || Array.from({ length: cfg.blanks_count || 1 }, () => '')
  );
  const [textAns, setTextAns] = useState<string>(draftValue?.text || '');
  const [codeFiles, setCodeFiles] = useState<ProjectFile[]>(
    question.saved_project_files || cfg.starter_files || []
  );
  const [testResults, setTestResults] = useState<TestCaseResult[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>(draftValue?.attached_files || []);
  const [uploading, setUploading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [timerExpiresAt, setTimerExpiresAt] = useState<string | null>(
    question.timer?.expires_at || null
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (!timerExpiresAt) return;
    const update = () => {
      const diff = Math.floor((new Date(timerExpiresAt).getTime() - Date.now()) / 1000);
      setRemainingSeconds(Math.max(0, diff));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [timerExpiresAt]);

  const handleStartQuestionTimer = async () => {
    try {
      const res = await apiFetch(`/student/questions/${question.id}/start-timer`, {
        method: 'POST',
      });
      if (res.timer?.expires_at) {
        setTimerExpiresAt(res.timer.expires_at);
        toast('Authoritative server timer started for this question.', 'info');
      }
    } catch (err: any) {
      toast(err.message || 'Could not start timer', 'error');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const saved = await apiFetch(`/student/questions/${question.id}/upload`, {
        method: 'POST',
        body: fd,
      });
      const next = [...uploadedFiles, saved];
      setUploadedFiles(next);
      onDraftChange?.({ attached_files: next });
      toast(`Uploaded ${saved.filename}`, 'success');
    } catch (err: any) {
      toast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      let answer_payload: Record<string, any> = {};
      if (question.question_type === 'mcq') {
        answer_payload = { selected_options: selectedOptions };
      } else if (question.question_type === 'fill_blank') {
        answer_payload = { blanks };
      } else if (
        question.question_type === 'textbox' ||
        question.question_type === 'descriptive'
      ) {
        answer_payload = { text: textAns };
      }

      const res = await apiFetch(`/student/questions/${question.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          idempotency_key: `${question.id}-${Date.now()}`,
          answer_payload,
          code_files: question.question_type === 'coding' ? codeFiles : [],
          test_results: question.question_type === 'coding' ? testResults : [],
          attached_files: uploadedFiles,
        }),
      });

      const scoreMsg =
        res.marks_awarded !== null && res.marks_awarded !== undefined
          ? ` (${res.marks_awarded} / ${res.max_marks} pts)`
          : '';
      toast(`Submission #${res.version} recorded${scoreMsg}`, 'success');
      onSubmitted?.();
    } catch (err: any) {
      toast(err.message || 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const timerLocked =
    Boolean(question.time_limit_seconds) && !timerExpiresAt && question.attempts_used === 0;
  const timerExpired = remainingSeconds !== null && remainingSeconds <= 0;

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 uppercase tracking-wider">
            <span>Q{index + 1}</span>
            <span>·</span>
            <span className="text-emerald-600 dark:text-emerald-400">
              {question.question_type.replace('_', ' ')}
            </span>
            <span>·</span>
            <span>{question.marks} PTS</span>
            {question.is_mandatory && (
              <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[10px]">
                REQUIRED
              </span>
            )}
          </div>
          <h3 className="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {question.title}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {question.time_limit_seconds && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 font-mono text-xs">
              <Timer className="w-3.5 h-3.5 text-amber-500" />
              {timerExpiresAt ? (
                <span className={timerExpired ? 'text-red-500' : 'text-amber-400'}>
                  {timerExpired ? 'Expired' : formatDuration(remainingSeconds || 0)}
                </span>
              ) : (
                <span>{formatDuration(question.time_limit_seconds)} limit</span>
              )}
            </div>
          )}

          {question.progress_status === 'evaluated' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" /> {question.effective_score} / {question.marks}
            </span>
          )}
          {question.progress_status === 'awaiting_evaluation' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono">
              <Clock className="w-3.5 h-3.5" /> Pending Review
            </span>
          )}
        </div>
      </div>

      {/* Prompt */}
      <div className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed bg-zinc-50 dark:bg-[#0c0c0f] p-4 rounded border border-zinc-200/80 dark:border-zinc-800/80">
        {question.prompt_markdown}
      </div>

      {timerLocked ? (
        <div className="p-4 rounded border border-amber-500/30 bg-amber-500/5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-zinc-600 dark:text-zinc-300">
            This question has an individual server-enforced timer (
            {formatDuration(question.time_limit_seconds)}). Start when ready.
          </p>
          <button
            type="button"
            onClick={handleStartQuestionTimer}
            className="px-3.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs"
          >
            Start Timed Question
          </button>
        </div>
      ) : (
        <>
          {/* Type-specific Answer Surface */}
          {question.question_type === 'mcq' && (
            <div className="space-y-2.5">
              {(cfg.options || []).map((opt: any) => {
                const checked = selectedOptions.includes(String(opt.id));
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-3.5 p-3.5 rounded-xl border cursor-pointer text-sm transition-all ${
                      checked
                        ? 'border-emerald-500 bg-emerald-500/15 text-zinc-900 dark:text-white shadow-portal'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-[#141129]/80 hover:border-emerald-400/50'
                    }`}
                  >
                    <input
                      type={cfg.allow_multiple ? 'checkbox' : 'radio'}
                      name={`q-${question.id}`}
                      checked={checked}
                      disabled={disabled || timerExpired}
                      onChange={() => {
                        let next: string[];
                        if (cfg.allow_multiple) {
                          next = checked
                            ? selectedOptions.filter((x) => x !== String(opt.id))
                            : [...selectedOptions, String(opt.id)];
                        } else {
                          next = [String(opt.id)];
                        }
                        setSelectedOptions(next);
                        onDraftChange?.({ selected_options: next });
                      }}
                      className="sr-only"
                    />
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-bold uppercase shrink-0 transition-colors ${
                        checked
                          ? 'btn-violet-glow text-white'
                          : 'border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-[#1c1838] text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {opt.id}
                    </span>
                    <span className="font-medium">{opt.text}</span>
                  </label>
                );
              })}
            </div>
          )}

          {question.question_type === 'fill_blank' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {blanks.map((val, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-mono text-zinc-500 mb-1">
                    {cfg.placeholders?.[idx] || `Blank #${idx + 1}`}
                  </label>
                  <input
                    type="text"
                    value={val}
                    disabled={disabled || timerExpired}
                    onChange={(e) => {
                      const next = [...blanks];
                      next[idx] = e.target.value;
                      setBlanks(next);
                      onDraftChange?.({ blanks: next });
                    }}
                    placeholder="Type exact answer..."
                    className="w-full px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              ))}
            </div>
          )}

          {question.question_type === 'textbox' && (
            <div>
              <input
                type="text"
                maxLength={cfg.max_chars || 300}
                value={textAns}
                disabled={disabled || timerExpired}
                onChange={(e) => {
                  setTextAns(e.target.value);
                  onDraftChange?.({ text: e.target.value });
                }}
                placeholder={cfg.placeholder || 'Enter short response...'}
                className="w-full px-3.5 py-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}

          {question.question_type === 'descriptive' && (
            <div className="space-y-1.5">
              {cfg.rubric_hint && (
                <p className="text-xs text-zinc-500">Evaluation Focus: {cfg.rubric_hint}</p>
              )}
              <textarea
                rows={6}
                value={textAns}
                disabled={disabled || timerExpired}
                onChange={(e) => {
                  setTextAns(e.target.value);
                  onDraftChange?.({ text: e.target.value });
                }}
                placeholder="Write your structured technical explanation..."
                className="w-full px-3.5 py-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm focus:outline-none focus:border-emerald-500"
              />
              <div className="text-right text-[11px] font-mono text-zinc-500">
                {textAns.trim() ? textAns.trim().split(/\s+/).length : 0} / {cfg.max_words || 800}{' '}
                words
              </div>
            </div>
          )}

          {question.question_type === 'coding' && (
            <MultiFilePlayground
              initialFiles={codeFiles}
              starterFiles={cfg.starter_files}
              testCases={cfg.test_cases || []}
              readOnly={disabled || timerExpired}
              onAutosave={(nextFiles) => {
                apiFetch('/student/playground/save', {
                  method: 'POST',
                  body: JSON.stringify({
                    question_id: question.id,
                    title: question.title,
                    files: nextFiles,
                  }),
                }).catch(() => {});
              }}
              onChange={(nextFiles, results) => {
                setCodeFiles(nextFiles);
                setTestResults(results);
              }}
            />
          )}

          {question.question_type === 'file_upload' && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg cursor-pointer hover:border-emerald-500 transition-colors">
                <UploadCloud className="w-6 h-6 text-emerald-500 mb-1.5" />
                <span className="text-xs font-medium">
                  {uploading ? 'Uploading securely...' : 'Click to attach submission file'}
                </span>
                <span className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                  Allowed: {(cfg.allowed_extensions || []).join(', ')} (Max {cfg.max_size_mb || 15}{' '}
                  MB)
                </span>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploading || disabled || timerExpired}
                  className="hidden"
                />
              </label>

              {uploadedFiles.length > 0 && (
                <div className="space-y-1.5">
                  {uploadedFiles.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-3 py-2 rounded bg-zinc-100 dark:bg-zinc-900 text-xs font-mono"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <FileUp className="w-3.5 h-3.5 text-emerald-500" /> {f.filename}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setUploadedFiles((prev) => prev.filter((_, idx) => idx !== i))
                        }
                        className="text-red-400 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono">
              <span>Policy: {question.submission_policy.replace('_', ' ')}</span>
              <span>·</span>
              <span>Attempts: {question.attempts_used}</span>
              {question.submissions?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHistory((s) => !s)}
                  className="inline-flex items-center gap-1 text-emerald-500 hover:underline"
                >
                  <History className="w-3.5 h-3.5" /> History ({question.submissions.length})
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={submitting || disabled || timerExpired}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Submitting...' : 'Submit Answer'}
            </button>
          </div>

          {showHistory && question.submissions?.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-3">
              {question.submissions.map((s: any) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded bg-zinc-50 dark:bg-zinc-900/70 text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="font-mono font-semibold">Attempt #{s.version}</span>
                    <p className="text-zinc-500">{s.feedback}</p>
                  </div>
                  <div className="text-right font-mono">
                    {s.results_published ? (
                      <span className="text-emerald-400 font-semibold">
                        {s.marks_awarded} / {s.max_marks} pts
                      </span>
                    ) : (
                      <span className="text-amber-400">{s.evaluation_status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
