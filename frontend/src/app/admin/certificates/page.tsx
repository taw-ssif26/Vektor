'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileUp,
  Plus,
  RefreshCw,
  Save,
  ShieldOff,
  Sliders,
  Trash2,
} from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { PaginationBar, TableRowsSkeleton } from '@/components/DataStates';

const DEFAULT_LAYOUT = {
  text_color_hex: '#051F20',
  muted_color_hex: '#475569',
  show_header: false,
  show_title: false,
  show_subtitle: false,
  show_signatory: false,
  show_student_name: true,
  student_name_x_pct: 50.0,
  student_name_y_pct: 52.0,
  student_name_size: 30,
  show_student_code: true,
  student_code_x_pct: 50.0,
  student_code_y_pct: 46.5,
  student_code_size: 11,
  show_body: true,
  body_x_pct: 50.0,
  body_y_pct: 39.0,
  body_size: 13,
  show_custom_note: true,
  show_issue_date: true,
  issue_date_x_pct: 14.0,
  issue_date_y_pct: 14.5,
  show_verify_code: true,
  verify_code_x_pct: 14.0,
  verify_code_y_pct: 11.0,
};

export default function AdminCertificatesPage() {
  const { toast } = useApp();
  const [data, setData] = useState<any>({ templates: [], awards: [] });
  const [students, setStudents] = useState<any[]>([]);
  const [selectedTpl, setSelectedTpl] = useState<any>(null);
  const [previewNonce, setPreviewNonce] = useState<number>(Date.now());
  const [sampleName, setSampleName] = useState('Alex Johnson');
  const [uploadingAsset, setUploadingAsset] = useState(false);

  // Create new template modal/panel
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('segment_completion');
  const [newStyle, setNewStyle] = useState('codesphere_royal');

  // Manual issuance state
  const [issueStudentId, setIssueStudentId] = useState<string>('');
  const [issueTplId, setIssueTplId] = useState<string>('');
  const [issueContext, setIssueContext] = useState('HTML & CSS Tutorial Series');
  const [issueNote, setIssueNote] = useState('');

  // Award inline edit + registry pagination
  const [editingAward, setEditingAward] = useState<any>(null);
  const [loadingRegistry, setLoadingRegistry] = useState<boolean>(true);
  const [awardSearch, setAwardSearch] = useState<string>('');
  const [awardPage, setAwardPage] = useState<number>(1);
  const [awardPageSize, setAwardPageSize] = useState<number>(15);

  const load = () => {
    setLoadingRegistry(true);
    apiFetch('/admin/certificates')
      .then((res) => {
        setData(res);
        if (res.templates?.length > 0) {
          setIssueTplId((prev) => prev || String(res.templates[0].id));
          setSelectedTpl((prev: any) => {
            if (!prev) return res.templates[0];
            return res.templates.find((t: any) => t.id === prev.id) || res.templates[0];
          });
        } else {
          setSelectedTpl(null);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingRegistry(false));

    apiFetch('/admin/students')
      .then((res) => {
        const list = res.items || [];
        setStudents(list);
        if (list[0]) setIssueStudentId((prev) => prev || String(list[0].id));
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiFetch('/admin/certificates/templates', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          certificate_type: newType,
          title_text: 'Certificate of Completion',
          subtitle_text: 'Awarded to',
          body_template: 'for successfully completing {{context_name}}.',
          organization_name: 'CodeSphere',
          signatory_name: 'Event Director',
          signatory_title: 'Authorized Signatory',
          accent_hex: '#235347',
          background_style: newStyle,
          dimensions: 'A4_LANDSCAPE',
          layout_config: DEFAULT_LAYOUT,
          is_active: true,
        }),
      });
      toast('Certificate template created! You can now upload a Designer PDF or calibrate fields.', 'success');
      setShowCreate(false);
      setNewName('');
      setSelectedTpl(created);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSaveSelectedTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTpl) return;
    try {
      const updated = await apiFetch(`/admin/certificates/templates/${selectedTpl.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: selectedTpl.name,
          certificate_type: selectedTpl.certificate_type,
          title_text: selectedTpl.title_text,
          subtitle_text: selectedTpl.subtitle_text,
          body_template: selectedTpl.body_template,
          organization_name: selectedTpl.organization_name,
          signatory_name: selectedTpl.signatory_name,
          signatory_title: selectedTpl.signatory_title,
          accent_hex: selectedTpl.accent_hex,
          background_style: selectedTpl.background_style,
          dimensions: selectedTpl.dimensions || 'A4_LANDSCAPE',
          layout_config: selectedTpl.layout_config || DEFAULT_LAYOUT,
          is_active: Boolean(selectedTpl.is_active),
        }),
      });
      setSelectedTpl(updated);
      setPreviewNonce(Date.now());
      toast('Template & coordinate settings saved!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleUploadDesignerAsset = async (file: File) => {
    if (!selectedTpl) return;
    setUploadingAsset(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const updated = await apiFetch(`/admin/certificates/templates/${selectedTpl.id}/asset`, {
        method: 'POST',
        body: fd,
      });
      setSelectedTpl(updated);
      setPreviewNonce(Date.now());
      toast(`Uploaded designer template (${file.name})!`, 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setUploadingAsset(false);
    }
  };

  const handleRemoveDesignerAsset = async () => {
    if (!selectedTpl) return;
    try {
      const updated = await apiFetch(`/admin/certificates/templates/${selectedTpl.id}/asset`, {
        method: 'DELETE',
      });
      setSelectedTpl(updated);
      setPreviewNonce(Date.now());
      toast('Removed custom background; reverted to built-in vector theme.', 'info');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleRegenerateAllPdfs = async () => {
    if (!selectedTpl) return;
    try {
      const res = await apiFetch(
        `/admin/certificates/templates/${selectedTpl.id}/regenerate-awards`,
        { method: 'POST' }
      );
      toast(
        `Re-rendered ${res.regenerated_count} issued certificate PDF(s) with the updated design!`,
        'success'
      );
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDeleteTemplate = async (id: number) => {
    if (!confirm('Delete this certificate template?')) return;
    try {
      await apiFetch(`/admin/certificates/templates/${id}`, { method: 'DELETE' });
      toast('Template deleted', 'info');
      setSelectedTpl(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleIssueSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueStudentId || !issueTplId) {
      toast('Select both a student and a certificate template.', 'error');
      return;
    }
    try {
      const res = await apiFetch('/admin/certificates/issue', {
        method: 'POST',
        body: JSON.stringify({
          student_id: Number(issueStudentId),
          template_id: Number(issueTplId),
          context_name: issueContext,
          custom_note: issueNote || null,
        }),
      });
      toast(`Certificate issued (${res.verification_code})!`, 'success');
      setIssueNote('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSaveAwardEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAward) return;
    try {
      await apiFetch(`/admin/certificates/awards/${editingAward.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          context_name: editingAward.context_name,
          custom_note: editingAward.custom_note || '',
          template_id: Number(editingAward.template_id),
          status: editingAward.status,
        }),
      });
      toast('Issued certificate updated and PDF regenerated!', 'success');
      setEditingAward(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const revokeAward = async (id: number) => {
    const reason = prompt('Reason for revoking this certificate:', 'Administrative correction');
    if (!reason) return;
    await apiFetch(`/admin/certificates/awards/${id}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    toast('Certificate revoked.', 'info');
    load();
  };

  const deleteAward = async (id: number) => {
    if (!confirm('Permanently delete this certificate record?')) return;
    await apiFetch(`/admin/certificates/awards/${id}`, { method: 'DELETE' });
    toast('Certificate record deleted.', 'info');
    load();
  };

  const lc = { ...DEFAULT_LAYOUT, ...(selectedTpl?.layout_config || {}) };
  const updateLc = (patch: Record<string, any>) => {
    setSelectedTpl({
      ...selectedTpl,
      layout_config: { ...lc, ...patch },
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
            Designer PDF Studio &amp; Credential Registry
          </div>
          <h1 className="text-2xl font-bold mt-0.5">
            PDF Certificate Templates, Designer Upload &amp; Issuance
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Upload your designer’s vector <code>.pdf</code> (or high-res <code>.png/.jpg</code>) whenever ready, calibrate dynamic text coordinates, and re-render all issued PDFs in one click.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> New Certificate Template
        </button>
      </div>

      {/* Create Template Form */}
      {showCreate && (
        <form onSubmit={handleCreateTemplate} className="monolith-card p-6 space-y-4">
          <h2 className="font-bold text-sm">Create Certificate Template</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Template Name (e.g., Official Segment Certificate)"
              className={inputCls}
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className={inputCls}
            >
              <option value="segment_completion">Segment Auto-Completion</option>
              <option value="contest_winner">Grand Contest Winner</option>
              <option value="contest_participation">Grand Contest Participation</option>
              <option value="special_achievement">Special Recognition</option>
            </select>
            <select
              value={newStyle}
              onChange={(e) => setNewStyle(e.target.value)}
              className={inputCls}
            >
              <option value="codesphere_royal">CodeSphere Royal Blue (Built-in)</option>
              <option value="minimal_ivory">Classic Ivory Border (Built-in)</option>
              <option value="obsidian_gold">Obsidian Gold Dark (Built-in)</option>
              <option value="cosmic_violet">Deep Midnight Indigo (Built-in)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold">
              Create Template
            </button>
          </div>
        </form>
      )}

      {/* Template Selector Strip */}
      {data.templates?.length === 0 ? (
        <div className="monolith-card p-8 text-center space-y-3">
          <div className="text-base font-bold">No Certificate Templates Yet</div>
          <p className="text-xs text-zinc-500 max-w-lg mx-auto">
            Click <strong>New Certificate Template</strong> above to create a template. You can use a built-in theme today and upload your graphic designer’s custom PDF file later without losing any verification IDs!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Template List + Designer PDF Upload + Field & Coordinate Editor */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap gap-2">
              {data.templates.map((t: any) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTpl(t)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all flex items-center gap-2 ${
                    selectedTpl?.id === t.id
                      ? 'btn-royal text-white border-transparent'
                      : 'bg-white dark:bg-[#0B2B26] border-zinc-200 dark:border-[#235347] text-zinc-700 dark:text-zinc-200'
                  }`}
                >
                  <span>{t.name}</span>
                  {t.background_asset_key && (
                    <span className="px-1.5 py-0.5 rounded bg-green-500/20 text-green-300 text-[10px] font-mono">
                      PDF/ART
                    </span>
                  )}
                </button>
              ))}
            </div>

            {selectedTpl && (
              <form onSubmit={handleSaveSelectedTemplate} className="monolith-card p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-[#235347] pb-3">
                  <div>
                    <h2 className="font-bold text-base">{selectedTpl.name}</h2>
                    <span className="text-[11px] font-mono text-zinc-500">
                      Mode:{' '}
                      {selectedTpl.background_asset_key
                        ? `Custom Designer Asset (${selectedTpl.background_asset_mime})`
                        : `Built-in Vector Style (${selectedTpl.background_style})`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRegenerateAllPdfs}
                      title="Re-render all already-issued certificates using this template"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs font-semibold hover:border-emerald-500"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-500" /> Re-render Issued PDFs
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(selectedTpl.id)}
                      className="p-1.5 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10"
                      title="Delete template"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* DESIGNER PDF / IMAGE UPLOAD DROPZONE */}
                <div className="rounded-xl border-2 border-dashed border-emerald-400/50 bg-emerald-50/40 dark:bg-[#0B2B26]/70 p-5 text-center space-y-2.5">
                  <FileUp className="w-7 h-7 text-emerald-600 dark:text-blue-400 mx-auto" />
                  <div className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white">
                    {selectedTpl.background_asset_key
                      ? 'Designer Template Uploaded & Active'
                      : 'Upload Designer PDF or Artwork (.pdf, .png, .jpg, .webp)'}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                    Upload the blank master certificate designed by your graphic designer. Vector PDFs are merged losslessly via <code>pypdf</code>, stamping each student’s name, context, date, and verification ID at your exact coordinates below.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white text-xs font-semibold">
                      <span>{uploadingAsset ? 'Uploading...' : 'Upload PDF / Image File'}</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadDesignerAsset(f);
                        }}
                      />
                    </label>
                    {selectedTpl.background_asset_key && (
                      <button
                        type="button"
                        onClick={handleRemoveDesignerAsset}
                        className="px-3 py-2 rounded-lg border border-red-500/40 text-red-500 text-xs font-semibold hover:bg-red-500/10"
                      >
                        Remove Custom File
                      </button>
                    )}
                  </div>
                </div>

                {/* Text & Placeholder Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Template Name</label>
                    <input
                      type="text"
                      value={selectedTpl.name || ''}
                      onChange={(e) => setSelectedTpl({ ...selectedTpl, name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Certificate Category</label>
                    <select
                      value={selectedTpl.certificate_type || 'segment_completion'}
                      onChange={(e) => setSelectedTpl({ ...selectedTpl, certificate_type: e.target.value })}
                      className={inputCls}
                    >
                      <option value="segment_completion">Segment Auto-Completion</option>
                      <option value="contest_winner">Grand Contest Winner</option>
                      <option value="contest_participation">Grand Contest Participation</option>
                      <option value="special_achievement">Special Recognition</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Organization Header</label>
                    <input
                      type="text"
                      value={selectedTpl.organization_name || ''}
                      onChange={(e) => setSelectedTpl({ ...selectedTpl, organization_name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Certificate Title</label>
                    <input
                      type="text"
                      value={selectedTpl.title_text || ''}
                      onChange={(e) => setSelectedTpl({ ...selectedTpl, title_text: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Signatory Name</label>
                    <input
                      type="text"
                      value={selectedTpl.signatory_name || ''}
                      onChange={(e) => setSelectedTpl({ ...selectedTpl, signatory_name: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Signatory Title</label>
                    <input
                      type="text"
                      value={selectedTpl.signatory_title || ''}
                      onChange={(e) => setSelectedTpl({ ...selectedTpl, signatory_title: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
                    Body Copy (supports <code>{'{{context_name}}'}</code>, <code>{'{{student_name}}'}</code>, <code>{'{{issue_date}}'}</code>)
                  </label>
                  <textarea
                    rows={2}
                    value={selectedTpl.body_template || ''}
                    onChange={(e) => setSelectedTpl({ ...selectedTpl, body_template: e.target.value })}
                    className={inputCls}
                  />
                </div>

                {!selectedTpl.background_asset_key && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Built-in Fallback Style</label>
                      <select
                        value={selectedTpl.background_style || 'codesphere_royal'}
                        onChange={(e) => setSelectedTpl({ ...selectedTpl, background_style: e.target.value })}
                        className={inputCls}
                      >
                        <option value="codesphere_royal">CodeSphere Royal Blue</option>
                        <option value="minimal_ivory">Classic Ivory</option>
                        <option value="obsidian_gold">Obsidian Gold</option>
                        <option value="cosmic_violet">Deep Midnight</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Accent Color Hex</label>
                      <input
                        type="text"
                        value={selectedTpl.accent_hex || '#235347'}
                        onChange={(e) => setSelectedTpl({ ...selectedTpl, accent_hex: e.target.value })}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>
                )}

                {/* DESIGNER OVERLAY COORDINATE CALIBRATOR */}
                <div className="pt-3 border-t border-zinc-200 dark:border-[#235347] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-blue-300">
                    <Sliders className="w-4 h-4" />
                    <span>Designer PDF Overlay Placement (% from Left / Bottom)</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {[
                      ['show_student_name', 'Stamp Student Name'],
                      ['show_student_code', 'Stamp Student ID'],
                      ['show_body', 'Stamp Body Line'],
                      ['show_verify_code', 'Stamp Verify ID'],
                      ['show_issue_date', 'Stamp Issue Date'],
                      ['show_title', 'Stamp Title Text'],
                      ['show_header', 'Stamp Org Header'],
                      ['show_signatory', 'Stamp Signatory'],
                    ].map(([k, lbl]) => (
                      <label key={k} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(lc[k])}
                          onChange={(e) => updateLc({ [k]: e.target.checked })}
                          className="accent-emerald-600"
                        />
                        <span>{lbl}</span>
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Name X (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={lc.student_name_x_pct}
                        onChange={(e) => updateLc({ student_name_x_pct: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Name Y (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={lc.student_name_y_pct}
                        onChange={(e) => updateLc({ student_name_y_pct: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Name Font pt</label>
                      <input
                        type="number"
                        value={lc.student_name_size}
                        onChange={(e) => updateLc({ student_name_size: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Text Hex</label>
                      <input
                        type="text"
                        value={lc.text_color_hex}
                        onChange={(e) => updateLc({ text_color_hex: e.target.value })}
                        className={`${inputCls} font-mono`}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Body X (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={lc.body_x_pct}
                        onChange={(e) => updateLc({ body_x_pct: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Body Y (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={lc.body_y_pct}
                        onChange={(e) => updateLc({ body_y_pct: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Verify X (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={lc.verify_code_x_pct}
                        onChange={(e) => updateLc({ verify_code_x_pct: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500 mb-1">Verify Y (%)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={lc.verify_code_y_pct}
                        onChange={(e) => updateLc({ verify_code_y_pct: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedTpl.is_active)}
                      onChange={(e) => setSelectedTpl({ ...selectedTpl, is_active: e.target.checked })}
                      className="accent-emerald-600"
                    />
                    <span>Template Active for Auto/Manual Issuance</span>
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold"
                  >
                    <Save className="w-4 h-4" /> Save Template &amp; Refresh Preview
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Live Rendered PDF Preview + Manual Issue */}
          <div className="lg:col-span-5 space-y-5">
            {selectedTpl && (
              <div className="monolith-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-emerald-500" /> Live Rendered PDF Preview
                  </h3>
                  <a
                    href={`/api/v1/admin/certificates/templates/${selectedTpl.id}/sample.pdf?sample_name=${encodeURIComponent(
                      sampleName
                    )}&t=${previewNonce}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Open Full PDF ↗
                  </a>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sampleName}
                    onChange={(e) => setSampleName(e.target.value)}
                    placeholder="Sample Recipient Name"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewNonce(Date.now())}
                    className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs font-semibold shrink-0"
                  >
                    Refresh
                  </button>
                </div>

                <div className="rounded-xl overflow-hidden border border-zinc-200 dark:border-[#235347] bg-zinc-900 h-[310px]">
                  <iframe
                    key={`${selectedTpl.id}-${previewNonce}`}
                    title="Live Certificate PDF Preview"
                    src={`/api/v1/admin/certificates/templates/${selectedTpl.id}/sample.pdf?sample_name=${encodeURIComponent(
                      sampleName
                    )}&t=${previewNonce}`}
                    className="w-full h-full"
                  />
                </div>
              </div>
            )}

            {/* Issue Certificate to Student */}
            <form onSubmit={handleIssueSingle} className="monolith-card p-5 space-y-3.5">
              <h3 className="font-bold text-sm">Issue Official Certificate</h3>
              <select
                value={issueStudentId}
                onChange={(e) => setIssueStudentId(e.target.value)}
                className={inputCls}
              >
                <option value="">— Select Student —</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.student_code})
                  </option>
                ))}
              </select>

              <select
                value={issueTplId}
                onChange={(e) => setIssueTplId(e.target.value)}
                className={inputCls}
              >
                <option value="">— Select Template —</option>
                {data.templates.map((t: any) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                value={issueContext}
                onChange={(e) => setIssueContext(e.target.value)}
                placeholder="Context (e.g. HTML & CSS Fundamentals)"
                className={inputCls}
              />

              <input
                type="text"
                value={issueNote}
                onChange={(e) => setIssueNote(e.target.value)}
                placeholder="Optional distinction note (e.g. Rank #1 Distinction)"
                className={inputCls}
              />

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg btn-royal text-white text-xs font-semibold"
              >
                Generate &amp; Issue PDF Certificate
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Issued Award Modal */}
      {editingAward && (
        <form onSubmit={handleSaveAwardEdit} className="monolith-card p-5 space-y-3 border-emerald-500">
          <div className="font-bold text-sm">
            Edit Issued Certificate — {editingAward.student_name} ({editingAward.verification_code})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={editingAward.context_name || ''}
              onChange={(e) => setEditingAward({ ...editingAward, context_name: e.target.value })}
              placeholder="Context Name"
              className={inputCls}
            />
            <input
              type="text"
              value={editingAward.custom_note || ''}
              onChange={(e) => setEditingAward({ ...editingAward, custom_note: e.target.value })}
              placeholder="Custom Note"
              className={inputCls}
            />
            <select
              value={editingAward.status}
              onChange={(e) => setEditingAward({ ...editingAward, status: e.target.value })}
              className={inputCls}
            >
              <option value="issued">Issued (Valid)</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingAward(null)}
              className="px-4 py-1.5 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded-lg btn-royal text-white text-xs font-semibold">
              Save &amp; Regenerate PDF
            </button>
          </div>
        </form>
      )}

      {/* Issued Certificates Registry Table */}
      {(() => {
        const allAwards = data.awards || [];
        const filteredAwards = awardSearch.trim()
          ? allAwards.filter((aw: any) => {
              const q = awardSearch.trim().toLowerCase();
              return (
                String(aw.verification_code || '').toLowerCase().includes(q) ||
                String(aw.student_name || '').toLowerCase().includes(q) ||
                String(aw.student_code || '').toLowerCase().includes(q) ||
                String(aw.context_name || '').toLowerCase().includes(q)
              );
            })
          : allAwards;
        const pagedAwards = filteredAwards.slice(
          (awardPage - 1) * awardPageSize,
          awardPage * awardPageSize
        );

        return (
          <div className="monolith-card overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#235347] flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-sm">
                Issued Certificates Registry ({filteredAwards.length})
              </h2>
              <input
                type="text"
                value={awardSearch}
                onChange={(e) => {
                  setAwardSearch(e.target.value);
                  setAwardPage(1);
                }}
                placeholder="Filter verification ID, student, context..."
                className="w-64 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-[#235347] bg-white dark:bg-[#0B2B26] text-xs focus:outline-none focus:border-[#8EB69B]"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-[#0B2B26] text-zinc-500 font-mono uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Verify Code</th>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Context &amp; Template</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Issued</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-[#235347]">
                  {loadingRegistry ? (
                    <TableRowsSkeleton rows={5} cols={6} />
                  ) : pagedAwards.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-xs text-zinc-500">
                        {awardSearch
                          ? 'No issued certificates match your search.'
                          : 'No certificates issued yet. Certificates will appear here automatically upon segment completion or manual issuance.'}
                      </td>
                    </tr>
                  ) : (
                    pagedAwards.map((aw: any) => (
                      <tr key={aw.id} className="hover:bg-[#F4FAF6]/70 dark:hover:bg-[#163832]/40 transition-colors">
                        <td className="px-4 py-3 font-mono font-semibold">{aw.verification_code}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold">{aw.student_name}</div>
                          <div className="text-[11px] font-mono text-zinc-500">{aw.student_code}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{aw.context_name}</div>
                          <div className="text-[11px] text-zinc-500">{aw.template_name}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              aw.status === 'issued'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#DAF1DE]'
                                : 'bg-red-500/15 text-red-600 dark:text-red-300'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" /> {aw.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-zinc-500">
                          {formatDateTime(aw.issued_at)}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {aw.download_url && (
                            <a
                              href={aw.download_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-[#235347] hover:border-emerald-500"
                            >
                              <Download className="w-3 h-3" /> PDF
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingAward(aw)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-[#235347] hover:border-emerald-500"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          {aw.status === 'issued' && (
                            <button
                              type="button"
                              onClick={() => revokeAward(aw.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-500/40 text-amber-500 hover:bg-amber-500/10"
                            >
                              <ShieldOff className="w-3 h-3" /> Revoke
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteAward(aw.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-500/30 text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {!loadingRegistry && filteredAwards.length > 0 && (
              <PaginationBar
                page={awardPage}
                pageSize={awardPageSize}
                total={filteredAwards.length}
                onPageChange={setAwardPage}
                onPageSizeChange={setAwardPageSize}
                pageSizeOptions={[10, 15, 30, 50]}
                itemLabel="certificates"
              />
            )}
          </div>
        );
      })()}
    </div>
  );
}
