'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, UploadCloud } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { PaginationBar, Skeleton } from '@/components/DataStates';

export default function AdminCsvImportsPage() {
  const { toast } = useApp();
  const [conflictMode, setConflictMode] = useState<'skip' | 'update' | 'report'>('skip');
  const [sendInvites, setSendInvites] = useState(true);
  const [preview, setPreview] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobPage, setJobPage] = useState(1);
  const [jobPageSize, setJobPageSize] = useState(10);

  const loadJobs = () => {
    setLoadingJobs(true);
    apiFetch('/admin/imports')
      .then(setJobs)
      .catch(() => {})
      .finally(() => setLoadingJobs(false));
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleUploadPreview = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSummary(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('conflict_mode', conflictMode);
      const res = await apiFetch('/admin/imports/preview', {
        method: 'POST',
        body: fd,
      });
      setPreview(res);
      toast(`Validated ${res.total_records} CSV rows`, 'info');
      loadJobs();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    try {
      const res = await apiFetch(`/admin/imports/${preview.job_id}/confirm`, {
        method: 'POST',
        body: JSON.stringify({
          conflict_mode: conflictMode,
          send_invitations: sendInvites,
        }),
      });
      setSummary(res);
      setPreview(null);
      toast(`Imported ${res.imported_count} student accounts`, 'success');
      loadJobs();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const downloadSampleTemplate = () => {
    const csv =
      'student_id,name,email,phone,institution,segments\n' +
      'CS-2026-001,Participant One,participant1@institution.edu,01700000001,University Name,HTML Fundamentals|CSS & Layout\n' +
      'CS-2026-002,Participant Two,participant2@institution.edu,01700000002,University Name,HTML Fundamentals\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'codesphere_student_import_template.csv';
    a.click();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase text-emerald-500">
            Batch Provisioning Pipeline
          </div>
          <h1 className="text-2xl font-bold mt-1">Validated Student CSV Bulk Import</h1>
        </div>
        <button
          type="button"
          onClick={downloadSampleTemplate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-zinc-300 dark:border-zinc-700 text-xs font-mono"
        >
          <Download className="w-3.5 h-3.5 text-emerald-500" /> Sample CSV Template
        </button>
      </div>

      {/* Upload & Conflict Policy */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs font-mono text-zinc-500 mb-1">
              Conflict Resolution Policy
            </label>
            <select
              value={conflictMode}
              onChange={(e) => setConflictMode(e.target.value as any)}
              className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
            >
              <option value="skip">Skip existing records safely</option>
              <option value="update">Update existing student metadata & add segments</option>
              <option value="report">Report conflicts without modifying existing accounts</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={sendInvites}
              onChange={(e) => setSendInvites(e.target.checked)}
              className="accent-emerald-500"
            />
            <span>Dispatch password setup invitation emails automatically via Brevo</span>
          </label>
        </div>

        <label className="flex flex-col items-center justify-center p-9 border-2 border-dashed border-zinc-300 dark:border-[#235347] bg-zinc-50/70 dark:bg-[#0B2B26]/70 rounded-xl cursor-pointer hover:border-emerald-500 transition-colors text-center">
          <UploadCloud className="w-9 h-9 text-zinc-400 dark:text-blue-300 mb-2.5" />
          <span className="text-sm font-semibold text-zinc-800 dark:text-white">
            Drag &amp; drop a CSV file or click to upload
          </span>
          <span className="text-xs text-zinc-500 mt-1 mb-4">
            Supports UTF-8 format (student_id, name, email, phone, institution, segments)
          </span>
          <span className="px-5 py-2 rounded-lg btn-royal text-white text-xs font-semibold">
            Upload File
          </span>
          <input type="file" accept=".csv,text/csv" onChange={handleUploadPreview} className="hidden" />
        </label>
      </div>

      {/* Step 2: Validation Preview */}
      {preview && (
        <div className="rounded-xl border border-emerald-500/40 bg-white dark:bg-[#0B2B26] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base">
                Validation Preview — {preview.filename}
              </h2>
              <p className="text-xs font-mono text-zinc-500">
                Total: {preview.total_records} · Valid: {preview.valid_records} · Invalid/Conflicts:{' '}
                {preview.invalid_records}
              </p>
            </div>
            <div className="flex gap-2">
              {preview.invalid_records > 0 && (
                <a
                  href={`/api/v1/admin/imports/${preview.job_id}/errors.csv`}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded border border-red-500/40 text-red-400 text-xs font-mono"
                >
                  <Download className="w-3.5 h-3.5" /> Error Report CSV
                </a>
              )}
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                Confirm & Execute Batch Import
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 font-mono text-zinc-500">
                <tr>
                  <th className="py-2 px-2">ROW</th>
                  <th className="py-2 px-2">STUDENT ID</th>
                  <th className="py-2 px-2">NAME</th>
                  <th className="py-2 px-2">EMAIL</th>
                  <th className="py-2 px-2">SEGMENTS</th>
                  <th className="py-2 px-2">VALIDATION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {preview.preview_rows.map((r: any) => (
                  <tr key={r.row_number}>
                    <td className="py-2 px-2 font-mono">{r.row_number}</td>
                    <td className="py-2 px-2 font-mono">{r.student_code}</td>
                    <td className="py-2 px-2">{r.full_name}</td>
                    <td className="py-2 px-2 font-mono">{r.email}</td>
                    <td className="py-2 px-2">{(r.segment_names || []).join(', ') || '—'}</td>
                    <td className="py-2 px-2">
                      {r.valid ? (
                        <span className="inline-flex items-center gap-1 text-emerald-500 font-mono">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-400">
                          <AlertCircle className="w-3.5 h-3.5" /> {(r.errors || []).join('; ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import Summary */}
      {summary && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
          <div>
            IMPORT COMPLETE — Total: {summary.total_records} | Imported: {summary.imported_count} |
            Updated: {summary.updated_count} | Skipped: {summary.skipped_count} | Failed:{' '}
            {summary.failed_count}
          </div>
          {summary.failed_count > 0 && (
            <a
              href={`/api/v1/admin/imports/${summary.job_id}/errors.csv`}
              className="text-red-400 underline"
            >
              Download Failed Rows CSV
            </a>
          )}
        </div>
      )}

      {/* Historical Import Jobs */}
      <div className="monolith-card overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#235347] flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
          <h3 className="font-display font-bold text-sm">Import Job History ({jobs.length})</h3>
        </div>
        <div className="divide-y divide-zinc-200 dark:divide-[#235347]/70 px-5 text-xs">
          {loadingJobs ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-4 w-36" />
              </div>
            ))
          ) : jobs.length === 0 ? (
            <div className="py-8 text-center text-zinc-500">No CSV import jobs run yet.</div>
          ) : (
            jobs
              .slice((jobPage - 1) * jobPageSize, jobPage * jobPageSize)
              .map((j) => (
                <div key={j.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold">{j.filename}</span>{' '}
                    <span className="font-mono text-zinc-500">
                      ({j.status} · {j.conflict_mode})
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-zinc-500">
                    <span>
                      +{j.imported_count} / ~{j.updated_count} / !{j.failed_count}
                    </span>
                    {j.failed_count > 0 && (
                      <a
                        href={`/api/v1/admin/imports/${j.id}/errors.csv`}
                        className="text-emerald-500 hover:underline"
                      >
                        Errors CSV
                      </a>
                    )}
                    <span>{formatDateTime(j.created_at)}</span>
                  </div>
                </div>
              ))
          )}
        </div>
        {!loadingJobs && jobs.length > 0 && (
          <PaginationBar
            page={jobPage}
            pageSize={jobPageSize}
            total={jobs.length}
            onPageChange={setJobPage}
            onPageSizeChange={setJobPageSize}
            pageSizeOptions={[5, 10, 25, 50]}
            itemLabel="import jobs"
          />
        )}
      </div>
    </div>
  );
}
