'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Edit3, Eye, Plus, Save, Trash2, Trophy, X } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminContestsPage() {
  const { toast } = useApp();
  const [contests, setContests] = useState<any[]>([]);
  const [showContestForm, setShowContestForm] = useState(false);
  const [editingContestId, setEditingContestId] = useState<number | null>(null);

  // Contest metadata state
  const [title, setTitle] = useState('Grand Contest');
  const [subtitle, setSubtitle] = useState('Show your skills. Win the top rank.');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [rules, setRules] = useState('');
  const [status, setStatus] = useState('active');
  const [startAt, setStartAt] = useState('2026-12-15T12:00');
  const [endAt, setEndAt] = useState('2026-12-15T15:00');
  const [durationMinutes, setDurationMinutes] = useState(180);
  const [resultsPublished, setResultsPublished] = useState(true);
  const [leaderboardVisible, setLeaderboardVisible] = useState(true);

  // Contest problem bank state
  const [targetContestId, setTargetContestId] = useState<number | null>(null);
  const [editingProbId, setEditingProbId] = useState<number | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qType, setQType] = useState('textbox');
  const [qMarks, setQMarks] = useState(25);
  const [qAccepted, setQAccepted] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [correctOpt, setCorrectOpt] = useState('a');
  const [jsAssertion, setJsAssertion] = useState("return document.querySelectorAll('*').length > 0;");

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const load = () => {
    apiFetch('/admin/contests').then(setContests).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const toLocalInput = (iso?: string) => {
    if (!iso) return '2026-12-15T12:00';
    try {
      const d = new Date(iso);
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
        d.getHours()
      )}:${pad(d.getMinutes())}`;
    } catch {
      return '2026-12-15T12:00';
    }
  };

  const openEditContest = (c: any) => {
    setEditingContestId(c.id);
    setShowContestForm(true);
    setTitle(c.title || '');
    setSubtitle(c.subtitle || '');
    setDescription(c.description || '');
    setInstructions(c.instructions || '');
    setRules(c.rules || '');
    setStatus(c.status || 'active');
    setStartAt(toLocalInput(c.start_at));
    setEndAt(toLocalInput(c.end_at));
    setDurationMinutes(c.duration_minutes || 180);
    setResultsPublished(Boolean(c.results_published));
    setLeaderboardVisible(Boolean(c.leaderboard_visible));
  };

  const handleSaveContest = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      subtitle,
      description,
      instructions,
      rules,
      is_grand_contest: true,
      status,
      eligibility_mode: 'all_active',
      eligible_segment_ids: [],
      start_at: new Date(startAt).toISOString(),
      end_at: new Date(endAt).toISOString(),
      duration_minutes: Number(durationMinutes),
      allow_late_submissions: false,
      results_published: resultsPublished,
      leaderboard_visible: leaderboardVisible,
    };

    try {
      if (editingContestId) {
        await apiFetch(`/admin/contests/${editingContestId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast('Contest updated!', 'success');
      } else {
        await apiFetch('/admin/contests', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Contest created!', 'success');
      }
      setShowContestForm(false);
      setEditingContestId(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDeleteContest = async (id: number) => {
    if (!confirm('Delete this contest and all its problems/submissions?')) return;
    await apiFetch(`/admin/contests/${id}`, { method: 'DELETE' });
    toast('Contest deleted.', 'info');
    load();
  };

  const openProblemEditor = (contestId: number, prob?: any) => {
    setTargetContestId(contestId);
    if (prob) {
      setEditingProbId(prob.id);
      setQTitle(prob.title || '');
      setQPrompt(prob.prompt_markdown || '');
      setQType(prob.question_type || 'textbox');
      setQMarks(prob.marks ?? 25);
      const cfg = prob.config || {};
      setQAccepted((cfg.accepted_answers || []).join(' | '));
      if (Array.isArray(cfg.options)) {
        setOptA(cfg.options[0]?.text || '');
        setOptB(cfg.options[1]?.text || '');
        setOptC(cfg.options[2]?.text || '');
        setCorrectOpt(cfg.options.find((o: any) => o.is_correct)?.id || 'a');
      }
      if (cfg.test_cases?.[0]?.assertion_js) {
        setJsAssertion(cfg.test_cases[0].assertion_js);
      }
    } else {
      setEditingProbId(null);
      setQTitle('');
      setQPrompt('');
      setQType('textbox');
      setQMarks(25);
      setQAccepted('');
    }
  };

  const handleSaveProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetContestId) return;

    let config: Record<string, any> = {};
    let evalMode = 'auto';
    if (qType === 'textbox') {
      config = {
        accepted_answers: qAccepted
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean),
      };
    } else if (qType === 'mcq') {
      config = {
        allow_multiple: false,
        options: [
          { id: 'a', text: optA, is_correct: correctOpt === 'a' },
          { id: 'b', text: optB, is_correct: correctOpt === 'b' },
          { id: 'c', text: optC, is_correct: correctOpt === 'c' },
        ].filter((o) => o.text.trim()),
      };
    } else if (qType === 'coding') {
      config = {
        starter_files: [
          { path: 'index.html', language: 'html', content: '<div id="app"></div>' },
          { path: 'style.css', language: 'css', content: '' },
          { path: 'script.js', language: 'javascript', content: '' },
        ],
        test_cases: [{ name: 'Contest Check', weight: 1, assertion_js: jsAssertion }],
      };
    } else {
      evalMode = 'manual';
    }

    const payload = {
      contest_id: targetContestId,
      title: qTitle,
      prompt_markdown: qPrompt,
      question_type: qType,
      marks: Number(qMarks),
      evaluation_mode: evalMode,
      config,
    };

    try {
      if (editingProbId) {
        await apiFetch(`/instructor/questions/${editingProbId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast('Contest problem updated!', 'success');
      } else {
        await apiFetch('/instructor/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Contest problem added!', 'success');
      }
      setTargetContestId(null);
      setEditingProbId(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-amber-500">Grand Contest Operations</div>
          <h1 className="text-2xl font-bold mt-0.5">Grand Contest Schedule, Rules &amp; Problem Bank</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingContestId(null);
            setShowContestForm((s) => !s);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Create Contest
        </button>
      </div>

      {showContestForm && (
        <form onSubmit={handleSaveContest} className="monolith-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">
              {editingContestId ? 'Edit Contest' : 'Create New Grand Contest'}
            </h2>
            <button
              type="button"
              onClick={() => setShowContestForm(false)}
              className="text-xs text-zinc-500 flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contest Title"
              className={inputCls}
            />
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Subtitle"
              className={inputCls}
            />
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
              <option value="upcoming">Upcoming</option>
              <option value="active">Active (Live)</option>
              <option value="paused">Paused</option>
              <option value="ended">Ended</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Start Date &amp; Time</label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">End Date &amp; Time</label>
              <input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Duration (Minutes)</label>
              <input
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className={inputCls}
              />
            </div>
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contest overview..."
            className={inputCls}
          />
          <textarea
            rows={2}
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            placeholder="Contest rules & instructions..."
            className={inputCls}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resultsPublished}
                  onChange={(e) => setResultsPublished(e.target.checked)}
                  className="accent-emerald-600"
                />
                <span>Publish Contest Results</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={leaderboardVisible}
                  onChange={(e) => setLeaderboardVisible(e.target.checked)}
                  className="accent-emerald-600"
                />
                <span>Leaderboard Visible</span>
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg btn-royal text-white font-semibold"
            >
              <Save className="w-3.5 h-3.5" /> Save Contest
            </button>
          </div>
        </form>
      )}

      {contests.length === 0 ? (
        <div className="monolith-card p-8 text-center text-xs text-zinc-500">
          No contests created yet. Click <strong>Create Contest</strong> to schedule your Grand Contest and add problems.
        </div>
      ) : (
        contests.map((c) => (
          <div key={c.id} className="monolith-card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-500 uppercase font-semibold">
                  <Trophy className="w-3.5 h-3.5" /> {c.status} · {c.participants_count} Participants
                </span>
                <h2 className="text-xl font-bold mt-0.5">{c.title}</h2>
                <div className="text-xs font-mono text-zinc-500 mt-0.5">
                  {formatDateTime(c.start_at)} → {formatDateTime(c.end_at)} ({c.duration_minutes}m)
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/student/contests/${c.id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview Arena
                </Link>
                <button
                  type="button"
                  onClick={() => openEditContest(c)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Contest
                </button>
                <button
                  type="button"
                  onClick={() => openProblemEditor(c.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg btn-royal text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Problem
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteContest(c.id)}
                  className="p-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Problem Bank List */}
            <div className="space-y-2">
              {(c.questions || []).map((q: any) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-[#235347] text-xs"
                >
                  <div>
                    <div className="font-semibold">{q.title}</div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {q.question_type.toUpperCase()} · {q.marks} Marks
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openProblemEditor(c.id, q)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-[#235347]"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm('Delete this contest problem?')) return;
                        await apiFetch(`/instructor/questions/${q.id}`, { method: 'DELETE' });
                        load();
                      }}
                      className="p-1.5 rounded border border-red-500/30 text-red-500"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Problem Create/Edit Form */}
            {targetContestId === c.id && (
              <form onSubmit={handleSaveProblem} className="pt-4 border-t border-zinc-200 dark:border-[#235347] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-600 dark:text-blue-300">
                    {editingProbId ? 'Edit Contest Problem' : 'Add Contest Problem'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTargetContestId(null)}
                    className="text-xs text-zinc-500"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={qTitle}
                    onChange={(e) => setQTitle(e.target.value)}
                    placeholder="Problem Title"
                    className={`sm:col-span-2 ${inputCls}`}
                  />
                  <select value={qType} onChange={(e) => setQType(e.target.value)} className={inputCls}>
                    <option value="textbox">Short Output / Textbox</option>
                    <option value="mcq">MCQ</option>
                    <option value="coding">Multi-File Coding</option>
                    <option value="descriptive">Descriptive (Manual)</option>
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
                  placeholder="Problem statement (Markdown)..."
                  className={inputCls}
                />
                {qType === 'textbox' && (
                  <input
                    type="text"
                    value={qAccepted}
                    onChange={(e) => setQAccepted(e.target.value)}
                    placeholder="Accepted answers separated by |"
                    className={inputCls}
                  />
                )}
                {qType === 'mcq' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      ['a', optA, setOptA, 'Option A'],
                      ['b', optB, setOptB, 'Option B'],
                      ['c', optC, setOptC, 'Option C'],
                    ].map(([id, val, setter, ph]: any) => (
                      <div key={id} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={correctOpt === id}
                          onChange={() => setCorrectOpt(id)}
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
                {qType === 'coding' && (
                  <input
                    type="text"
                    value={jsAssertion}
                    onChange={(e) => setJsAssertion(e.target.value)}
                    placeholder="JS Assertion returning boolean"
                    className={`${inputCls} font-mono`}
                  />
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
                  >
                    {editingProbId ? 'Save Problem' : 'Add Problem'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ))
      )}
    </div>
  );
}
