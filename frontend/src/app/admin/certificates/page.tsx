'use client';

import React, { useEffect, useState } from 'react';
import { Download, GraduationCap, Plus, ShieldOff } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminCertificatesPage() {
  const { toast } = useApp();
  const [data, setData] = useState<any>({ templates: [], awards: [] });
  const [showTpl, setShowTpl] = useState(false);
  const [name, setName] = useState('');
  const [titleText, setTitleText] = useState('Certificate of Excellence');
  const [certType, setCertType] = useState('special_achievement');
  const [accent, setAccent] = useState('#10B981');
  const [bgStyle, setBgStyle] = useState('obsidian_gold');

  // Bulk award
  const [awardTplId, setAwardTplId] = useState<string>('');
  const [awardStudentIds, setAwardStudentIds] = useState<string>('4');
  const [awardContext, setAwardContext] = useState('Vektor Grand Contest 2026');

  const load = () => {
    apiFetch('/admin/certificates')
      .then((res) => {
        setData(res);
        if (!awardTplId && res.templates?.[0]) setAwardTplId(String(res.templates[0].id));
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/certificates/templates', {
        method: 'POST',
        body: JSON.stringify({
          name,
          certificate_type: certType,
          title_text: titleText,
          accent_hex: accent,
          background_style: bgStyle,
        }),
      });
      toast('Certificate template saved!', 'success');
      setShowTpl(false);
      setName('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleBulkAward = async (e: React.FormEvent) => {
    e.preventDefault();
    const ids = awardStudentIds
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !isNaN(n) && n > 0);
    try {
      const res = await apiFetch('/instructor/certificates/award', {
        method: 'POST',
        body: JSON.stringify({
          template_id: Number(awardTplId),
          student_ids: ids,
          context_name: awardContext,
        }),
      });
      toast(`Issued ${res.issued_count} PDF certificate(s)`, 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const revokeAward = async (id: number) => {
    const reason = prompt('Enter revocation reason for audit log:', 'Administrative correction');
    if (!reason) return;
    await apiFetch(`/admin/certificates/awards/${id}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    toast('Certificate revoked and logged.', 'info');
    load();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">
            Certificate Designer & Registry
          </div>
          <h1 className="text-2xl font-bold mt-1">Templates, PDF Issuance & Revocations</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowTpl((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> New Template
        </button>
      </div>

      {showTpl && (
        <form
          onSubmit={handleCreateTemplate}
          className="rounded-xl border border-emerald-500/40 bg-white dark:bg-[#131026] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Internal Template Name"
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
            <input
              type="text"
              required
              value={titleText}
              onChange={(e) => setTitleText(e.target.value)}
              placeholder="Headline on Certificate"
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
            <select
              value={bgStyle}
              onChange={(e) => setBgStyle(e.target.value)}
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            >
              <option value="obsidian_gold">Obsidian Dark</option>
              <option value="cyber_emerald">Cyber Emerald</option>
              <option value="minimal_ivory">Minimal Ivory</option>
            </select>
            <select
              value={certType}
              onChange={(e) => setCertType(e.target.value)}
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            >
              <option value="segment_completion">Segment Completion</option>
              <option value="contest_ranking">Contest Ranking</option>
              <option value="contest_participation">Contest Participation</option>
              <option value="side_quest">Side Quest</option>
              <option value="special_achievement">Special Achievement</option>
            </select>
            <input
              type="text"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              className="px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold">
            Save Certificate Template
          </button>
        </form>
      )}

      {/* Bulk Award Form */}
      <form
        onSubmit={handleBulkAward}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Template</label>
          <select
            value={awardTplId}
            onChange={(e) => setAwardTplId(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          >
            {data.templates.map((t: any) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">
            Student IDs (comma-sep)
          </label>
          <input
            type="text"
            value={awardStudentIds}
            onChange={(e) => setAwardStudentIds(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Context Title</label>
          <input
            type="text"
            value={awardContext}
            onChange={(e) => setAwardContext(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold"
        >
          <GraduationCap className="w-4 h-4" /> Issue PDFs
        </button>
      </form>

      {/* Issued Registry */}
      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-800 font-mono text-zinc-500 bg-zinc-50 dark:bg-[#15151a]">
            <tr>
              <th className="px-4 py-3">VERIFY ID</th>
              <th className="px-4 py-3">RECIPIENT</th>
              <th className="px-4 py-3">CONTEXT</th>
              <th className="px-4 py-3">STATUS</th>
              <th className="px-4 py-3">ISSUED</th>
              <th className="px-4 py-3 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {data.awards.map((aw: any) => (
              <tr key={aw.id}>
                <td className="px-4 py-3 font-mono text-emerald-400">{aw.verification_code}</td>
                <td className="px-4 py-3">
                  {aw.student_name} <span className="font-mono text-zinc-500">({aw.student_code})</span>
                </td>
                <td className="px-4 py-3">{aw.context_name}</td>
                <td className="px-4 py-3 font-mono uppercase">
                  <span className={aw.status === 'issued' ? 'text-emerald-500' : 'text-red-400'}>
                    {aw.status}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-zinc-500">{formatDateTime(aw.issued_at)}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  {aw.download_url && (
                    <a
                      href={aw.download_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 text-emerald-400 font-mono"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </a>
                  )}
                  {aw.status === 'issued' && (
                    <button
                      type="button"
                      onClick={() => revokeAward(aw.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-500/40 text-red-400"
                    >
                      <ShieldOff className="w-3 h-3" /> Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
