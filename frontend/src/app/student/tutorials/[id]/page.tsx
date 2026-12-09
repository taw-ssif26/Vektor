'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { DetailWorkspaceSkeleton } from '@/components/DataStates';
import YouTubeLessonPlayer from '@/components/YouTubeLessonPlayer';
import QuestionSolverCard from '@/components/QuestionSolverCard';

export default function TutorialLearningPage() {
  const params = useParams();
  const [tutorial, setTutorial] = useState<any>(null);
  const [activeVideoIdx, setActiveVideoIdx] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const loadTutorial = useCallback(() => {
    apiFetch(`/student/tutorials/${params.id}`)
      .then((res) => {
        setTutorial(res);
        setError(null);
      })
      .catch((err) => setError(err.message));
  }, [params.id]);

  useEffect(() => {
    loadTutorial();
  }, [loadTutorial]);

  if (error) {
    return (
      <div className="p-6 rounded border border-red-500/40 bg-red-500/10 text-red-400 text-sm">
        {error}
      </div>
    );
  }
  if (!tutorial) {
    return <DetailWorkspaceSkeleton />;
  }

  const activeVideo = tutorial.videos?.[activeVideoIdx] || null;

  const handleVideoProgress = async (pos: number, dur: number) => {
    if (!activeVideo) return;
    try {
      const res = await apiFetch(`/student/videos/${activeVideo.id}/progress`, {
        method: 'POST',
        body: JSON.stringify({ position_seconds: pos, duration_seconds: dur }),
      });
      setTutorial((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          progress: res.tutorial_progress,
          videos: prev.videos.map((v: any) =>
            v.id === activeVideo.id ? { ...v, progress: res.video_progress } : v
          ),
        };
      });
    } catch {
      // ignore
    }
  };

  const handleResourceOpen = async (resItem: any) => {
    try {
      const out = await apiFetch(`/student/resources/${resItem.id}/complete`, {
        method: 'POST',
      });
      if (out.download_url) {
        window.open(out.download_url, '_blank', 'noopener,noreferrer');
      }
      loadTutorial();
    } catch {
      if (resItem.download_url) {
        window.open(resItem.download_url, '_blank', 'noopener,noreferrer');
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Breadcrumb & Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href={`/student/segments/${tutorial.segment_id}`}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-emerald-500"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {tutorial.segment_name}
        </Link>

        <div className="flex items-center gap-3">
          <div className="text-xs font-mono">
            Status:{' '}
            <span className="text-emerald-500 font-semibold uppercase">
              {tutorial.progress?.status?.replace('_', ' ')} ({tutorial.progress?.completion_percent}%)
            </span>
          </div>
          {tutorial.navigation?.prev_tutorial_id && (
            <Link
              href={`/student/tutorials/${tutorial.navigation.prev_tutorial_id}`}
              className="px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-xs"
            >
              ← Prev
            </Link>
          )}
          {tutorial.navigation?.next_tutorial_id && (
            <Link
              href={`/student/tutorials/${tutorial.navigation.next_tutorial_id}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-xs"
            >
              Next <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>
      </div>

      {/* PANEL 2: TUTORIAL / SEGMENT HERO CARD (Video + Overview + Segment Pill + Start Quiz CTA) */}
      <div className="monolith-card rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Embedded Video Player Column */}
          <div className="lg:col-span-7 space-y-3">
            {tutorial.videos?.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {tutorial.videos.map((v: any, idx: number) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveVideoIdx(idx)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      activeVideoIdx === idx
                        ? 'btn-violet-glow text-white'
                        : 'border border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-[#0B2B26]'
                    }`}
                  >
                    Lesson {idx + 1} {v.progress?.is_completed ? '✓' : ''}
                  </button>
                ))}
              </div>
            )}

            {activeVideo ? (
              <YouTubeLessonPlayer
                videoId={activeVideo.youtube_video_id}
                playlistId={activeVideo.playlist_id}
                fallbackUrl={activeVideo.youtube_url}
                title={activeVideo.title}
                initialPositionSeconds={activeVideo.progress?.last_position_seconds || 0}
                initialCompletionPercent={activeVideo.progress?.completion_percent || 0}
                isCompleted={activeVideo.progress?.is_completed || false}
                thresholdPct={activeVideo.completion_threshold_pct || 90}
                onProgressReport={handleVideoProgress}
              />
            ) : (
              <div className="aspect-video rounded-xl border border-zinc-800 bg-[#051F20] flex items-center justify-center text-xs text-zinc-400">
                Reading &amp; Assessment Module
              </div>
            )}
          </div>

          {/* Right Info Card matching Panel 2 */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5 h-full">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#235347]/40 border border-[#8EB69B]/45 text-[#DAF1DE] text-xs font-semibold">
                  {tutorial.segment_name}
                </span>
                <span className="font-mono text-xs text-zinc-400">
                  {tutorial.estimated_minutes} min
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold">{tutorial.title}</h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {tutorial.summary}
              </p>

              {tutorial.learning_objectives?.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {tutorial.learning_objectives.map((obj: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-zinc-500 dark:text-zinc-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e] shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              {tutorial.due_at ? (
                <span className="text-[11px] font-mono text-zinc-400">
                  Due {formatDateTime(tutorial.due_at)}
                </span>
              ) : (
                <span className="text-[11px] font-mono text-emerald-400">
                  Self-paced mastery
                </span>
              )}
              <a
                href="#assessments"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-violet-glow text-xs font-semibold"
              >
                Start Quiz <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Resources Pill Strip matching Panel 2 ("Download PDF", "View Slides") */}
        {tutorial.resources?.length > 0 && (
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="text-xs font-bold text-zinc-700 dark:text-zinc-200">Resources</div>
            <div className="flex flex-wrap gap-2.5">
              {tutorial.resources.map((r: any) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleResourceOpen(r)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#163832] hover:border-emerald-400 text-xs font-medium transition-colors"
                >
                  {r.resource_type === 'external_link' ? (
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>{r.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Written Lecture Notes */}
      {tutorial.content_markdown && (
        <div className="monolith-card rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-base flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" /> Engineering Notes &amp; Specification
          </h2>
          <div className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
            {tutorial.content_markdown}
          </div>
        </div>
      )}

      {/* Unified Practical Questions & Coding Assessments */}
      <section id="assessments" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">
            Questions &amp; Multi-File Challenges ({tutorial.questions?.length || 0})
          </h2>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            {['MCQ', 'Fill in the Blank', 'Code Answer', 'Text Box', 'Descriptive', 'File Upload'].map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/60 dark:bg-[#0B2B26] text-zinc-500 dark:text-zinc-400"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-5">
          {(tutorial.questions || []).map((q: any, idx: number) => (
            <QuestionSolverCard
              key={q.id}
              question={q}
              index={idx}
              onSubmitted={loadTutorial}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
