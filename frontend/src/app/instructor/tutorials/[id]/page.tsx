'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  FilePlus,
  Plus,
  Save,
  Trash2,
  Video,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { DetailWorkspaceSkeleton } from '@/components/DataStates';

export default function InstructorTutorialStudioPage() {
  const params = useParams();
  const { toast } = useApp();
  const [tut, setTut] = useState<any>(null);

  // Video add state
  const [ytUrl, setYtUrl] = useState('');
  const [ytPreviewId, setYtPreviewId] = useState<string | null>(null);
  const [vidTitle, setVidTitle] = useState('');
  const [vidDur, setVidDur] = useState(480);

  // Resource add state
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState('pdf');
  const [resExternalUrl, setResExternalUrl] = useState('');
  const [resFile, setResFile] = useState<File | null>(null);

  // Question builder state
  const [qTitle, setQTitle] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qType, setQType] = useState('mcq');
  const [qMarks, setQMarks] = useState(10);
  const [qEvalMode, setQEvalMode] = useState('auto');
  const [qTimerSec, setQTimerSec] = useState('');
  const [mcqOptA, setMcqOptA] = useState('');
  const [mcqOptB, setMcqOptB] = useState('');
  const [mcqOptC, setMcqOptC] = useState('');
  const [mcqCorrect, setMcqCorrect] = useState('a');
  const [acceptedBlank, setAcceptedBlank] = useState('');
  const [jsAssertion, setJsAssertion] = useState(
    "return document.querySelectorAll('*').length > 0;"
  );

  const load = useCallback(() => {
    apiFetch(`/instructor/tutorials/${params.id}`)
      .then(setTut)
      .catch((err) => toast(err.message, 'error'));
  }, [params.id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (!tut) return <DetailWorkspaceSkeleton />;

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/instructor/tutorials/${tut.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          segment_id: tut.segment_id,
          title: tut.title,
          summary: tut.summary,
          content_markdown: tut.content_markdown,
          learning_objectives: tut.learning_objectives || [],
          estimated_minutes: Number(tut.estimated_minutes),
          status: tut.status,
          allow_late_submissions: tut.allow_late_submissions,
          completion_rules: tut.completion_rules,
          display_order: tut.display_order,
        }),
      });
      toast('Tutorial saved!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleParseYoutube = async () => {
    try {
      const parsed = await apiFetch('/instructor/youtube/parse', {
        method: 'POST',
        body: JSON.stringify({ url: ytUrl }),
      });
      setYtPreviewId(parsed.video_id);
      toast(`Extracted YouTube ID: ${parsed.video_id || parsed.playlist_id}`, 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/instructor/tutorials/${tut.id}/videos`, {
        method: 'POST',
        body: JSON.stringify({
          title: vidTitle,
          youtube_url: ytUrl,
          duration_seconds: Number(vidDur),
          completion_threshold_pct: 90,
          is_required: true,
        }),
      });
      setYtUrl('');
      setYtPreviewId(null);
      setVidTitle('');
      toast('YouTube video attached!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('title', resTitle);
      fd.append('resource_type', resType);
      if (resExternalUrl) fd.append('external_url', resExternalUrl);
      if (resFile) fd.append('file', resFile);
      await apiFetch(`/instructor/tutorials/${tut.id}/resources`, {
        method: 'POST',
        body: fd,
      });
      setResTitle('');
      setResExternalUrl('');
      setResFile(null);
      toast('Resource attached!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let config: Record<string, any> = {};
      let evalMode = qEvalMode;
      if (qType === 'mcq') {
        config = {
          allow_multiple: false,
          options: [
            { id: 'a', text: mcqOptA, is_correct: mcqCorrect === 'a' },
            { id: 'b', text: mcqOptB, is_correct: mcqCorrect === 'b' },
            { id: 'c', text: mcqOptC, is_correct: mcqCorrect === 'c' },
          ].filter((o) => o.text.trim()),
        };
      } else if (qType === 'fill_blank') {
        config = {
          blanks: [
            {
              placeholder: 'Answer',
              accepted: acceptedBlank.split('|').map((s) => s.trim()),
              case_sensitive: false,
            },
          ],
        };
      } else if (qType === 'textbox') {
        config = {
          accepted_answers: acceptedBlank.split('|').map((s) => s.trim()),
          max_chars: 250,
        };
      } else if (qType === 'descriptive' || qType === 'file_upload') {
        evalMode = 'manual';
        config = {
          max_words: 500,
          allowed_extensions: ['.pdf', '.zip', '.png', '.html', '.js'],
          max_size_mb: 15,
        };
      } else if (qType === 'coding') {
        config = {
          starter_files: [
            {
              path: 'index.html',
              language: 'html',
              content:
                '<!DOCTYPE html>\n<html>\n<head><link rel="stylesheet" href="style.css" /></head>\n<body>\n  <main id="app">Build solution</main>\n  <script src="script.js"></script>\n</body>\n</html>',
            },
            { path: 'style.css', language: 'css', content: 'body { font-family: sans-serif; }\n' },
            { path: 'script.js', language: 'javascript', content: '// Solution JS\n' },
          ],
          test_cases: [
            {
              id: `tc-${Date.now()}`,
              name: 'Automated Specification Check',
              assertion_js: jsAssertion,
              weight: 1.0,
              is_hidden: false,
            },
          ],
        };
      }

      await apiFetch('/instructor/questions', {
        method: 'POST',
        body: JSON.stringify({
          tutorial_id: tut.id,
          title: qTitle,
          prompt_markdown: qPrompt,
          question_type: qType,
          marks: Number(qMarks),
          evaluation_mode: evalMode,
          time_limit_seconds: qTimerSec ? Number(qTimerSec) : null,
          config,
        }),
      });
      setQTitle('');
      setQPrompt('');
      toast('Assessment question added to tutorial!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href="/instructor/tutorials"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-emerald-500"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Tutorials
        </Link>
        <Link
          href={`/student/tutorials/${tut.id}`}
          className="px-3.5 py-1.5 rounded border border-emerald-500/40 text-emerald-500 text-xs font-mono"
        >
          Preview Student Interface →
        </Link>
      </div>

      {/* 1. Tutorial Core Settings */}
      <form
        onSubmit={handleSaveMetadata}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">1. Tutorial Metadata & Publication</h1>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" /> Save Changes
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-mono text-zinc-500 mb-1">Title</label>
            <input
              type="text"
              value={tut.title}
              onChange={(e) => setTut({ ...tut, title: e.target.value })}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Publication Status</label>
            <select
              value={tut.status}
              onChange={(e) => setTut({ ...tut, status: e.target.value })}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Summary</label>
          <input
            type="text"
            value={tut.summary}
            onChange={(e) => setTut({ ...tut, summary: e.target.value })}
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">
            Written Lecture Notes (Markdown)
          </label>
          <textarea
            rows={5}
            value={tut.content_markdown}
            onChange={(e) => setTut({ ...tut, content_markdown: e.target.value })}
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
          />
        </div>
      </form>

      {/* 2. YouTube Video Integration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Video className="w-4 h-4 text-emerald-500" /> 2. YouTube Video Lessons (
            {tut.videos?.length || 0})
          </h2>

          <div className="space-y-2">
            {tut.videos?.map((v: any) => (
              <div
                key={v.id}
                className="p-3 rounded border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold">{v.title}</div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    ID: {v.youtube_video_id} · Threshold: {v.completion_threshold_pct}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/instructor/videos/${v.id}`, { method: 'DELETE' });
                    load();
                  }}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddVideo} className="space-y-3 pt-3 border-t border-zinc-800">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                placeholder="Paste YouTube watch, youtu.be, or shorts URL..."
                className="flex-1 px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleParseYoutube}
                className="px-3 py-2 rounded border border-zinc-700 text-xs font-mono"
              >
                Preview
              </button>
            </div>

            {ytPreviewId && (
              <iframe
                title="YouTube Preview"
                src={`https://www.youtube.com/embed/${ytPreviewId}`}
                className="w-full aspect-video rounded border border-zinc-800"
              />
            )}

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={vidTitle}
                onChange={(e) => setVidTitle(e.target.value)}
                placeholder="Lesson title"
                className="col-span-2 px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              />
              <input
                type="number"
                value={vidDur}
                onChange={(e) => setVidDur(Number(e.target.value))}
                placeholder="Secs"
                className="px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Attach Video Lesson
            </button>
          </form>
        </div>

        {/* 3. Resource Attachments */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <FilePlus className="w-4 h-4 text-emerald-500" /> 3. Downloadable Resources & Links (
            {tut.resources?.length || 0})
          </h2>

          <div className="space-y-2">
            {tut.resources?.map((r: any) => (
              <div
                key={r.id}
                className="p-3 rounded border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold">{r.title}</div>
                  <div className="font-mono text-[11px] text-zinc-500">{r.resource_type}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/instructor/resources/${r.id}`, { method: 'DELETE' });
                    load();
                  }}
                  className="text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddResource} className="space-y-3 pt-3 border-t border-zinc-800">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Resource title"
                className="col-span-2 px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              />
              <select
                value={resType}
                onChange={(e) => setResType(e.target.value)}
                className="px-2 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              >
                <option value="pdf">PDF / File</option>
                <option value="zip">ZIP Bundle</option>
                <option value="external_link">External URL</option>
              </select>
            </div>

            {resType === 'external_link' ? (
              <input
                type="url"
                required
                value={resExternalUrl}
                onChange={(e) => setResExternalUrl(e.target.value)}
                placeholder="https://developer.mozilla.org/..."
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
              />
            ) : (
              <input
                type="file"
                onChange={(e) => setResFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-zinc-400"
              />
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Resource
            </button>
          </form>
        </div>
      </div>

      {/* 4. Unified Question Engine Builder */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-5">
        <h2 className="font-bold text-lg">
          4. Unified Assessment Question Builder ({tut.questions?.length || 0} Attached)
        </h2>

        <div className="space-y-2">
          {tut.questions?.map((q: any, idx: number) => (
            <div
              key={q.id}
              className="p-3.5 rounded border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs"
            >
              <div>
                <span className="font-mono text-emerald-500 mr-2">
                  Q{idx + 1} [{q.question_type.toUpperCase()} · {q.marks}p · {q.evaluation_mode}]
                </span>
                <span className="font-semibold">{q.title}</span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/instructor/questions/${q.id}`, { method: 'DELETE' });
                  load();
                }}
                className="text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddQuestion} className="space-y-4 pt-4 border-t border-zinc-800">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Question Type</label>
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value)}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              >
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="fill_blank">Fill in the Blank</option>
                <option value="textbox">Short Textbox</option>
                <option value="descriptive">Descriptive Essay</option>
                <option value="coding">Multi-File HTML/CSS/JS Coding</option>
                <option value="file_upload">File Upload Assignment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Marks</label>
              <input
                type="number"
                value={qMarks}
                onChange={(e) => setQMarks(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">Grading Mode</label>
              <select
                value={qEvalMode}
                onChange={(e) => setQEvalMode(e.target.value)}
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              >
                <option value="auto">Automatic</option>
                <option value="manual">Manual Instructor</option>
                <option value="hybrid">Hybrid (Auto + Manual)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">
                Timer (Seconds, Optional)
              </label>
              <input
                type="number"
                value={qTimerSec}
                onChange={(e) => setQTimerSec(e.target.value)}
                placeholder="e.g. 900"
                className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">Question Title</label>
            <input
              type="text"
              required
              value={qTitle}
              onChange={(e) => setQTitle(e.target.value)}
              placeholder="e.g. Responsive Card Grid Implementation"
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">
              Specification / Prompt
            </label>
            <textarea
              rows={3}
              required
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            />
          </div>

          {qType === 'mcq' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                required
                value={mcqOptA}
                onChange={(e) => setMcqOptA(e.target.value)}
                placeholder="Option A"
                className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
              />
              <input
                type="text"
                required
                value={mcqOptB}
                onChange={(e) => setMcqOptB(e.target.value)}
                placeholder="Option B"
                className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
              />
              <input
                type="text"
                value={mcqOptC}
                onChange={(e) => setMcqOptC(e.target.value)}
                placeholder="Option C"
                className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
              />
              <select
                value={mcqCorrect}
                onChange={(e) => setMcqCorrect(e.target.value)}
                className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
              >
                <option value="a">Correct: A</option>
                <option value="b">Correct: B</option>
                <option value="c">Correct: C</option>
              </select>
            </div>
          )}

          {(qType === 'fill_blank' || qType === 'textbox') && (
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">
                Accepted Answers (pipe-separated: e.g. flex|display: flex)
              </label>
              <input
                type="text"
                required
                value={acceptedBlank}
                onChange={(e) => setAcceptedBlank(e.target.value)}
                className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
              />
            </div>
          )}

          {qType === 'coding' && (
            <div>
              <label className="block text-xs font-mono text-zinc-500 mb-1">
                Isolated Sandbox JavaScript Assertion (returns boolean)
              </label>
              <input
                type="text"
                required
                value={jsAssertion}
                onChange={(e) => setJsAssertion(e.target.value)}
                className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
              />
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Add Question to Tutorial
          </button>
        </form>
      </div>
    </div>
  );
}
