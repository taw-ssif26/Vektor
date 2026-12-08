'use client';

import React, { useEffect, useState } from 'react';
import { Mail, Megaphone, Send } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminAnnouncementsAndEmailsPage() {
  const { toast } = useApp();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [emailData, setEmailData] = useState<any>({ templates: [], logs: [] });

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState('important');
  const [sendEmail, setSendEmail] = useState(true);
  const [testEmail, setTestEmail] = useState('');

  const load = () => {
    apiFetch('/admin/announcements').then(setAnnouncements).catch(() => {});
    apiFetch('/admin/emails').then(setEmailData).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title,
          body,
          scope: 'platform',
          priority,
          send_email: sendEmail,
        }),
      });
      toast(`Broadcast dispatched to ${res.recipients_notified} student(s)`, 'success');
      setTitle('');
      setBody('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSendTest = async () => {
    const res = await apiFetch('/admin/emails/test', {
      method: 'POST',
      body: JSON.stringify({ recipient_email: testEmail }),
    });
    toast(`Test email status: ${res.status}`, 'info');
    load();
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-500">
          Communications & Brevo Delivery
        </div>
        <h1 className="text-2xl font-bold mt-1">Announcements, In-App Alerts & Email Logs</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handlePublish}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-6 space-y-4"
        >
          <h2 className="font-bold text-base flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-emerald-500" /> Broadcast Official Announcement
          </h2>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement Headline"
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          />
          <textarea
            rows={4}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Message body..."
            className="w-full px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="px-3 py-1.5 rounded border border-zinc-700 bg-zinc-950"
            >
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent Alert</option>
            </select>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Also dispatch Brevo email</span>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-600 text-white font-semibold"
            >
              <Send className="w-3.5 h-3.5" /> Publish
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] p-6 space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Mail className="w-4 h-4 text-emerald-500" /> Brevo Transactional Pipeline
          </h2>
          <div className="flex gap-2">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="test@vektor.academy"
              className="flex-1 px-3 py-2 rounded border border-zinc-700 bg-zinc-950 text-xs"
            />
            <button
              type="button"
              onClick={handleSendTest}
              className="px-3.5 py-2 rounded border border-emerald-500/40 text-emerald-400 text-xs font-mono"
            >
              Send Test Email
            </button>
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-zinc-800 text-xs">
            {(emailData.logs || []).map((l: any) => (
              <div key={l.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{l.subject}</div>
                  <div className="font-mono text-[11px] text-zinc-500">
                    To: {l.recipient_email} · {formatDateTime(l.created_at)}
                  </div>
                </div>
                <span className="font-mono text-emerald-400 uppercase">{l.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Published Announcements */}
      <div className="space-y-2.5">
        {announcements.map((a) => (
          <div
            key={a.id}
            className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131026] text-xs space-y-1"
          >
            <div className="flex justify-between font-mono text-zinc-500">
              <span className="text-emerald-400 uppercase">{a.priority}</span>
              <span>{formatDateTime(a.created_at)}</span>
            </div>
            <div className="font-bold text-sm">{a.title}</div>
            <p className="text-zinc-400">{a.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
