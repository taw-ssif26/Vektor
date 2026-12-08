'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Edit3,
  FilePlus,
  Plus,
  Save,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminCurriculumStudioPage() {
  const { toast } = useApp();
  const [segments, setSegments] = useState<any[]>([]);
  const [tutorials, setTutorials] = useState<any[]>([]);
  const [selectedTut, setSelectedTut] = useState<any>(null);

  // New tutorial state
  const [showCreateTut, setShowCreateTut] = useState(false);
  const [newSegId, setNewSegId] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newMinutes, setNewMinutes] = useState(35);
  const [newStatus, setNewStatus] = useState('published');

  // Video form (create or edit)
  const [editingVideoId, setEditingVideoId] = useState<number | null>(null);
  const [vidTitle, setVidTitle] = useState('');
  const [vidUrl, setVidUrl] = useState('');
  const [vidDur, setVidDur] = useState(480);

  // Resource form (create or edit)
  const [editingResId, setEditingResId] = useState<number | null>(null);
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState('pdf');
  const [resUrl, setResUrl] = useState('');
  const [resFile, setResFile] = useState<File | null>(null);

  // Question form (create or edit)
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qType, setQType] = useState('mcq');
  const [qMarks, setQMarks] = useState(10);
  const [qTimer, setQTimer] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctOpt, setCorrectOpt] = useState('a');
  const [acceptedAnswers, setAcceptedAnswers] = useState('');
  const [starterHtml, setStarterHtml] = useState('<h1>Hello, CodeSphere!</h1>');
  const [starterCss, setStarterCss] = useState('body { font-family: sans-serif; }');
  const [starterJs, setStarterJs] = useState('console.log("Ready");');
  const [jsAssertion, setJsAssertion] = useState("return document.querySelector('h1') !== null;");

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const loadList = useCallback(() => {
    apiFetch('/admin/segments')
      .then((segs) => {
        setSegments(segs || []);
        if (segs?.[0]) setNewSegId((prev) => prev || String(segs[0].id));
      })
      .catch(() => {});
    apiFetch('/instructor/tutorials')
      .then((tuts) => {
        setTutorials(tuts || []);
        if (tuts?.[0] && !selectedTut) {
          loadTutorialDetail(tuts[0].id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadTutorialDetail = async (id: number) => {
    try {
      const detail = await apiFetch(`/instructor/tutorials/${id}`);
      setSelectedTut(detail);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handleCreateTutorial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSegId) {
      toast('Create a segment first in Admin -> Segments.', 'error');
      return;
    }
    try {
      const created = await apiFetch('/instructor/tutorials', {
        method: 'POST',
        body: JSON.stringify({
          segment_id: Number(newSegId),
          title: newTitle,
          summary: newSummary,
          status: newStatus,
          estimated_minutes: Number(newMinutes),
        }),
      });
      toast('Tutorial created!', 'success');
      setShowCreateTut(false);
      setNewTitle('');
      setNewSummary('');
      loadList();
      loadTutorialDetail(created.id);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSaveTutorialMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTut) return;
    try {
      await apiFetch(`/instructor/tutorials/${selectedTut.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          segment_id: Number(selectedTut.segment_id),
          title: selectedTut.title,
          summary: selectedTut.summary || '',
          content_markdown: selectedTut.content_markdown || '',
          learning_objectives: selectedTut.learning_objectives || [],
          estimated_minutes: Number(selectedTut.estimated_minutes || 30),
          status: selectedTut.status,
          allow_late_submissions: Boolean(selectedTut.allow_late_submissions),
          completion_rules: selectedTut.completion_rules || {},
          display_order: Number(selectedTut.display_order || 0),
        }),
      });
      toast('Tutorial content & markdown saved!', 'success');
      loadList();
      loadTutorialDetail(selectedTut.id);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDeleteTutorial = async (id: number) => {
    if (!confirm('Delete this tutorial and all its videos, resources, and questions?')) return;
    await apiFetch(`/instructor/tutorials/${id}`, { method: 'DELETE' });
    toast('Tutorial deleted.', 'info');
    setSelectedTut(null);
    loadList();
  };

  // --- Video CRUD ---
  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTut) return;
    try {
      if (editingVideoId) {
        await apiFetch(`/instructor/videos/${editingVideoId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: vidTitle,
            youtube_url: vidUrl,
            duration_seconds: Number(vidDur),
            completion_threshold_pct: 90,
            is_required: true,
          }),
        });
        toast('Video lesson updated!', 'success');
      } else {
        await apiFetch(`/instructor/tutorials/${selectedTut.id}/videos`, {
          method: 'POST',
          body: JSON.stringify({
            title: vidTitle,
            youtube_url: vidUrl,
            duration_seconds: Number(vidDur),
            completion_threshold_pct: 90,
            is_required: true,
          }),
        });
        toast('Video lesson added!', 'success');
      }
      setEditingVideoId(null);
      setVidTitle('');
      setVidUrl('');
      loadTutorialDetail(selectedTut.id);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  // --- Resource CRUD ---
  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTut) return;
    try {
      if (editingResId) {
        await apiFetch(`/instructor/resources/${editingResId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: resTitle,
            resource_type: resType,
            external_url: resUrl || null,
          }),
        });
        toast('Resource updated!', 'success');
      } else {
        const fd = new FormData();
        fd.append('title', resTitle);
        fd.append('resource_type', resType);
        if (resUrl) fd.append('external_url', resUrl);
        if (resFile) fd.append('file', resFile);
        await apiFetch(`/instructor/tutorials/${selectedTut.id}/resources`, {
          method: 'POST',
          body: fd,
        });
        toast('Resource attached!', 'success');
      }
      setEditingResId(null);
      setResTitle('');
      setResUrl('');
      setResFile(null);
      loadTutorialDetail(selectedTut.id);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  // --- Question CRUD ---
  const populateQuestionForEdit = (q: any) => {
    setEditingQuestionId(q.id);
    setQTitle(q.title || '');
    setQPrompt(q.prompt_markdown || '');
    setQType(q.question_type || 'mcq');
    setQMarks(q.marks ?? 10);
    setQTimer(q.time_limit_seconds ? String(q.time_limit_seconds) : '');

    const cfg = q.config || {};
    if (q.question_type === 'mcq' && Array.isArray(cfg.options)) {
      setOptA(cfg.options[0]?.text || '');
      setOptB(cfg.options[1]?.text || '');
      setOptC(cfg.options[2]?.text || '');
      setOptD(cfg.options[3]?.text || '');
      const corr = cfg.options.find((o: any) => o.is_correct);
      setCorrectOpt(corr?.id || 'a');
    } else if (q.question_type === 'textbox') {
      setAcceptedAnswers((cfg.accepted_answers || []).join(' | '));
    } else if (q.question_type === 'fill_blank') {
      setAcceptedAnswers((cfg.blanks?.[0]?.accepted || []).join(' | '));
    } else if (q.question_type === 'coding') {
      const files = cfg.starter_files || [];
      setStarterHtml(files.find((f: any) => f.path === 'index.html')?.content || '');
      setStarterCss(files.find((f: any) => f.path === 'style.css')?.content || '');
      setStarterJs(files.find((f: any) => f.path === 'script.js')?.content || '');
      setJsAssertion(cfg.test_cases?.[0]?.assertion_js || '');
    }
  };

  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQTitle('');
    setQPrompt('');
    setQMarks(10);
    setQTimer('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setAcceptedAnswers('');
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTut) return;
    try {
      let config: Record<string, any> = {};
      let evalMode = 'auto';

      if (qType === 'mcq') {
        config = {
          allow_multiple: false,
          options: [
            { id: 'a', text: optA, is_correct: correctOpt === 'a' },
            { id: 'b', text: optB, is_correct: correctOpt === 'b' },
            { id: 'c', text: optC, is_correct: correctOpt === 'c' },
            { id: 'd', text: optD, is_correct: correctOpt === 'd' },
          ].filter((o) => o.text.trim()),
        };
      } else if (qType === 'textbox') {
        config = {
          accepted_answers: acceptedAnswers
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean),
        };
      } else if (qType === 'fill_blank') {
        config = {
          blanks: [
            {
              id: 'b1',
              accepted: acceptedAnswers
                .split('|')
                .map((s) => s.trim())
                .filter(Boolean),
            },
          ],
        };
      } else if (qType === 'coding') {
        config = {
          starter_files: [
            { path: 'index.html', language: 'html', content: starterHtml },
            { path: 'style.css', language: 'css', content: starterCss },
            { path: 'script.js', language: 'javascript', content: starterJs },
          ],
          test_cases: [
            {
              name: 'Primary Automated Check',
              weight: 1,
              assertion_js: jsAssertion,
            },
          ],
        };
      } else {
        evalMode = 'manual';
      }

      const payload = {
        tutorial_id: selectedTut.id,
        title: qTitle,
        prompt_markdown: qPrompt,
        question_type: qType,
        marks: Number(qMarks),
        evaluation_mode: evalMode,
        time_limit_seconds: qTimer ? Number(qTimer) : null,
        config,
      };

      if (editingQuestionId) {
        await apiFetch(`/instructor/questions/${editingQuestionId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast('Question updated!', 'success');
      } else {
        await apiFetch('/instructor/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Question added!', 'success');
      }
      resetQuestionForm();
      loadTutorialDetail(selectedTut.id);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
            Universal Curriculum Studio
          </div>
          <h1 className="text-2xl font-bold mt-0.5">
            Tutorials, Video Lessons, PDF Resources &amp; Question Bank
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateTut((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> New Tutorial Module
        </button>
      </div>

      {showCreateTut && (
        <form onSubmit={handleCreateTutorial} className="monolith-card p-5 space-y-4">
          <div className="font-bold text-sm">Create New Tutorial</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={newSegId}
              onChange={(e) => setNewSegId(e.target.value)}
              className={inputCls}
            >
              <option value="">— Select Segment —</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className={inputCls}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            <input
              type="number"
              value={newMinutes}
              onChange={(e) => setNewMinutes(Number(e.target.value))}
              placeholder="Estimated minutes"
              className={inputCls}
            />
          </div>
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Tutorial Title (e.g. 01. Semantic HTML5 & Accessibility)"
            className={inputCls}
          />
          <input
            type="text"
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="Short summary..."
            className={inputCls}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateTut(false)}
              className="px-4 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold">
              Create Tutorial
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Tutorial Selector */}
        <div className="lg:col-span-4 monolith-card p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 px-1">
            All Tutorials ({tutorials.length})
          </div>
          {tutorials.length === 0 ? (
            <div className="text-xs text-zinc-500 p-4 text-center">
              No tutorials yet. Create a segment first, then click <strong>New Tutorial Module</strong>.
            </div>
          ) : (
            tutorials.map((t) => (
              <div
                key={t.id}
                onClick={() => loadTutorialDetail(t.id)}
                className={`p-3 rounded-lg border cursor-pointer transition-all flex items-start justify-between gap-2 ${
                  selectedTut?.id === t.id
                    ? 'bg-emerald-50 dark:bg-blue-500/15 border-emerald-500'
                    : 'border-zinc-200/80 dark:border-[#235347] hover:border-emerald-400'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{t.title}</div>
                  <div className="text-[11px] text-zinc-500 truncate">
                    {t.segment_name} · {t.status}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteTutorial(t.id);
                  }}
                  className="p-1 text-zinc-400 hover:text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Right Editor: Metadata + Videos + Resources + Questions */}
        <div className="lg:col-span-8 space-y-6">
          {!selectedTut ? (
            <div className="monolith-card p-10 text-center text-xs text-zinc-500">
              Select a tutorial on the left or create a new one to edit its lesson notes, videos, PDF resources, and questions.
            </div>
          ) : (
            <>
              {/* 1. Tutorial Metadata & Markdown */}
              <form onSubmit={handleSaveTutorialMeta} className="monolith-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-emerald-500" /> Lesson Overview &amp; Markdown Notes
                  </h2>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg btn-royal text-white text-xs font-semibold"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Lesson
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={selectedTut.title || ''}
                    onChange={(e) => setSelectedTut({ ...selectedTut, title: e.target.value })}
                    placeholder="Title"
                    className={`sm:col-span-2 ${inputCls}`}
                  />
                  <select
                    value={selectedTut.status || 'published'}
                    onChange={(e) => setSelectedTut({ ...selectedTut, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={selectedTut.summary || ''}
                  onChange={(e) => setSelectedTut({ ...selectedTut, summary: e.target.value })}
                  placeholder="Short summary..."
                  className={inputCls}
                />
                <textarea
                  rows={5}
                  value={selectedTut.content_markdown || ''}
                  onChange={(e) => setSelectedTut({ ...selectedTut, content_markdown: e.target.value })}
                  placeholder="Markdown tutorial reading guide..."
                  className={inputCls}
                />
              </form>

              {/* 2. YouTube Videos */}
              <div className="monolith-card p-5 space-y-4">
                <h2 className="font-bold text-sm flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-emerald-500" /> YouTube Video Lessons ({selectedTut.videos?.length || 0})
                </h2>

                <div className="space-y-2">
                  {(selectedTut.videos || []).map((v: any) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{v.title}</div>
                        <div className="text-[11px] font-mono text-zinc-500 truncate">{v.youtube_url}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingVideoId(v.id);
                            setVidTitle(v.title);
                            setVidUrl(v.youtube_url);
                            setVidDur(v.duration_seconds || 480);
                          }}
                          className="p-1.5 rounded border border-zinc-300 dark:border-[#235347]"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/instructor/videos/${v.id}`, { method: 'DELETE' });
                            loadTutorialDetail(selectedTut.id);
                          }}
                          className="p-1.5 rounded border border-red-500/30 text-red-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSaveVideo} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2">
                  <input
                    type="text"
                    required
                    value={vidTitle}
                    onChange={(e) => setVidTitle(e.target.value)}
                    placeholder="Video Title"
                    className={`sm:col-span-4 ${inputCls}`}
                  />
                  <input
                    type="text"
                    required
                    value={vidUrl}
                    onChange={(e) => setVidUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className={`sm:col-span-5 ${inputCls}`}
                  />
                  <input
                    type="number"
                    value={vidDur}
                    onChange={(e) => setVidDur(Number(e.target.value))}
                    placeholder="Sec"
                    className={`sm:col-span-1 ${inputCls}`}
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2 px-3 rounded-lg btn-royal text-white text-xs font-semibold"
                  >
                    {editingVideoId ? 'Update' : 'Add Video'}
                  </button>
                </form>
              </div>

              {/* 3. Resources */}
              <div className="monolith-card p-5 space-y-4">
                <h2 className="font-bold text-sm flex items-center gap-1.5">
                  <FilePlus className="w-4 h-4 text-emerald-500" /> Downloadable Resources &amp; Links ({selectedTut.resources?.length || 0})
                </h2>

                <div className="space-y-2">
                  {(selectedTut.resources || []).map((r: any) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] text-xs"
                    >
                      <div>
                        <span className="font-semibold">{r.title}</span>{' '}
                        <span className="font-mono text-[10px] uppercase text-zinc-500">({r.resource_type})</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingResId(r.id);
                            setResTitle(r.title);
                            setResType(r.resource_type);
                            setResUrl(r.external_url || '');
                          }}
                          className="p-1.5 rounded border border-zinc-300 dark:border-[#235347]"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/instructor/resources/${r.id}`, { method: 'DELETE' });
                            loadTutorialDetail(selectedTut.id);
                          }}
                          className="p-1.5 rounded border border-red-500/30 text-red-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSaveResource} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2">
                  <input
                    type="text"
                    required
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="Resource Title"
                    className={`sm:col-span-4 ${inputCls}`}
                  />
                  <select
                    value={resType}
                    onChange={(e) => setResType(e.target.value)}
                    className={`sm:col-span-2 ${inputCls}`}
                  >
                    <option value="pdf">PDF</option>
                    <option value="slides">Slides</option>
                    <option value="zip">Starter ZIP</option>
                    <option value="link">Web Link</option>
                  </select>
                  <input
                    type="text"
                    value={resUrl}
                    onChange={(e) => setResUrl(e.target.value)}
                    placeholder="External URL or upload file ->"
                    className={`sm:col-span-4 ${inputCls}`}
                  />
                  {!editingResId && (
                    <input
                      type="file"
                      onChange={(e) => setResFile(e.target.files?.[0] || null)}
                      className="sm:col-span-12 text-xs text-zinc-500"
                    />
                  )}
                  <button
                    type="submit"
                    className="sm:col-span-2 py-2 px-3 rounded-lg btn-royal text-white text-xs font-semibold"
                  >
                    {editingResId ? 'Update' : 'Add'}
                  </button>
                </form>
              </div>

              {/* 4. Questions Builder & Editor */}
              <div className="monolith-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm">
                    Tutorial Practice Questions ({selectedTut.questions?.length || 0})
                  </h2>
                  {editingQuestionId && (
                    <button
                      type="button"
                      onClick={resetQuestionForm}
                      className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel Edit
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {(selectedTut.questions || []).map((q: any) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-[#235347] text-xs"
                    >
                      <div>
                        <div className="font-semibold">{q.title}</div>
                        <div className="text-[11px] font-mono text-zinc-500">
                          {q.question_type.toUpperCase()} · {q.marks} Marks · {q.evaluation_mode}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => populateQuestionForEdit(q)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-[#235347] hover:border-emerald-500"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!confirm('Delete this question?')) return;
                            await apiFetch(`/instructor/questions/${q.id}`, { method: 'DELETE' });
                            loadTutorialDetail(selectedTut.id);
                          }}
                          className="p-1.5 rounded border border-red-500/30 text-red-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSaveQuestion} className="space-y-3 pt-3 border-t border-zinc-200 dark:border-[#235347]">
                  <div className="text-xs font-bold text-emerald-600 dark:text-blue-300">
                    {editingQuestionId ? 'Edit Question' : 'Add New Question'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      required
                      value={qTitle}
                      onChange={(e) => setQTitle(e.target.value)}
                      placeholder="Question Title"
                      className={`sm:col-span-2 ${inputCls}`}
                    />
                    <select
                      value={qType}
                      onChange={(e) => setQType(e.target.value)}
                      className={inputCls}
                    >
                      <option value="mcq">MCQ</option>
                      <option value="textbox">Short Text Box</option>
                      <option value="fill_blank">Fill in the Blank</option>
                      <option value="coding">Multi-File Coding</option>
                      <option value="descriptive">Descriptive (Manual)</option>
                      <option value="file_upload">File Upload (Manual)</option>
                    </select>
                    <input
                      type="number"
                      value={qMarks}
                      onChange={(e) => setQMarks(Number(e.target.value))}
                      placeholder="Marks"
                      className={inputCls}
                    />
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Question prompt (supports Markdown)..."
                    className={inputCls}
                  />

                  {qType === 'mcq' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        ['a', optA, setOptA, 'Option A'],
                        ['b', optB, setOptB, 'Option B'],
                        ['c', optC, setOptC, 'Option C'],
                        ['d', optD, setOptD, 'Option D'],
                      ].map(([id, val, setter, ph]: any) => (
                        <div key={id} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correctOpt"
                            checked={correctOpt === id}
                            onChange={() => setCorrectOpt(id)}
                            className="accent-emerald-600"
                          />
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => setter(e.target.value)}
                            placeholder={ph}
                            className={inputCls}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {(qType === 'textbox' || qType === 'fill_blank') && (
                    <input
                      type="text"
                      value={acceptedAnswers}
                      onChange={(e) => setAcceptedAnswers(e.target.value)}
                      placeholder="Accepted answers separated by | (e.g. flex | display: flex)"
                      className={inputCls}
                    />
                  )}

                  {qType === 'coding' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <textarea
                          rows={3}
                          value={starterHtml}
                          onChange={(e) => setStarterHtml(e.target.value)}
                          placeholder="Starter index.html"
                          className={`${inputCls} font-mono`}
                        />
                        <textarea
                          rows={3}
                          value={starterCss}
                          onChange={(e) => setStarterCss(e.target.value)}
                          placeholder="Starter style.css"
                          className={`${inputCls} font-mono`}
                        />
                        <textarea
                          rows={3}
                          value={starterJs}
                          onChange={(e) => setStarterJs(e.target.value)}
                          placeholder="Starter script.js"
                          className={`${inputCls} font-mono`}
                        />
                      </div>
                      <input
                        type="text"
                        value={jsAssertion}
                        onChange={(e) => setJsAssertion(e.target.value)}
                        placeholder="JS Test Assertion returning boolean"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <input
                      type="number"
                      value={qTimer}
                      onChange={(e) => setQTimer(e.target.value)}
                      placeholder="Optional timer (seconds)"
                      className="w-48 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
                    >
                      {editingQuestionId ? 'Save Question Changes' : 'Add Question'}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
