'use client';

import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function InstructorAwardCertificatePage() {
  const { toast } = useApp();
  const [templates, setTemplates] = useState<any[]>([]);
  const [studentId, setStudentId] = useState('4');
  const [templateId, setTemplateId] = useState('1');
  const [contextName, setContextName] = useState('HTML & CSS Layout Architecture');
  const [note, setNote] = useState('');

  useEffect(() => {
    apiFetch('/public/landing')
      .then((res) => {
        setTemplates(res.certificate_showcase || []);
        if (res.certificate_showcase?.[0]) {
          setTemplateId(String(res.certificate_showcase[0].id));
        }
      })
      .catch(() => {});
  }, []);

  const handleAward = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/instructor/certificates/award', {
        method: 'POST',
        body: JSON.stringify({
          template_id: Number(templateId),
          student_ids: [Number(studentId)],
          context_name: contextName,
          custom_note: note,
        }),
      });
      toast(`Certificate issued! Code: ${res.verification_codes.join(', ')}`, 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">Faculty Credentialing</div>
        <h1 className="text-2xl font-bold mt-1">Issue Official Student Certificate</h1>
      </div>

      <form
        onSubmit={handleAward}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B2B26] p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Certificate Template</label>
          <select
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.certificate_type})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Student Database ID</label>
          <input
            type="number"
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">
            Segment / Achievement Context Title
          </label>
          <input
            type="text"
            required
            value={contextName}
            onChange={(e) => setContextName(e.target.value)}
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-mono text-zinc-500 mb-1">Citation Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Awarded with distinction..."
            className="w-full px-3 py-2 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
        >
          <GraduationCap className="w-4 h-4" /> Generate Vector PDF & Award
        </button>
      </form>
    </div>
  );
}
