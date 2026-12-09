'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock, PlayCircle } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { CardGridSkeleton, Skeleton } from '@/components/DataStates';

export default function SegmentDetailPage() {
  const params = useParams();
  const [segment, setSegment] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch(`/student/segments/${params.id}`)
      .then(setSegment)
      .catch((err) => setError(err.message));
  }, [params.id]);

  if (error) {
    return (
      <div className="p-6 rounded border border-red-500/40 bg-red-500/10 text-red-400 text-sm">
        {error}
      </div>
    );
  }
  if (!segment) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-32" />
        <div className="monolith-card p-6 space-y-3">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-full max-w-2xl" />
          <Skeleton className="h-3 w-48" />
        </div>
        <CardGridSkeleton count={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/student/segments"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-emerald-500"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Segments
      </Link>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-3">
        <h1 className="text-2xl font-bold">{segment.name}</h1>
        <p className="text-sm text-zinc-500 max-w-3xl">{segment.description}</p>
        <div className="text-xs font-mono text-zinc-500 pt-1">
          Instructors: {segment.instructors?.map((i: any) => i.full_name).join(', ')}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-bold text-lg">Structured Tutorials</h2>
        {segment.tutorials?.map((t: any) => (
          <div
            key={t.id}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span
                  className={`px-2 py-0.5 rounded uppercase ${
                    t.progress_status === 'completed'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : t.progress_status === 'awaiting_evaluation'
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                  }`}
                >
                  {t.progress_status.replace('_', ' ')} ({t.completion_percent}%)
                </span>
                <span className="text-zinc-500">~{t.estimated_minutes} min</span>
                {t.due_at && <span className="text-zinc-500">Due {formatDateTime(t.due_at)}</span>}
              </div>
              <h3 className="text-base font-bold">{t.title}</h3>
              <p className="text-xs text-zinc-500">{t.summary}</p>
              <div className="flex items-center gap-4 text-xs font-mono text-zinc-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <PlayCircle className="w-3.5 h-3.5 text-emerald-500" /> {t.videos_count} Videos
                </span>
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-500" /> {t.resources_count} Resources
                </span>
                <span className="inline-flex items-center gap-1">
                  {t.progress_status === 'completed' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                  )}{' '}
                  {t.questions_count} Assessments
                </span>
              </div>
            </div>

            <Link
              href={`/student/tutorials/${t.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Open Tutorial <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
