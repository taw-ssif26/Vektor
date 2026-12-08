'use client';

import React, { useEffect, useState } from 'react';
import { Edit3, Mail, Megaphone, Save, Send, Trash2, X } from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useApp } from '@/context/AppContext';

export default function AdminAnnouncementsAndEmailsPage() {
  const { toast } = useApp();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [emailData, setEmailData] = useState<any>({ templates: [], logs: [] });

  // Announcement create/edit
  const [editingAnn, setEditingAnn] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState('important');
  const [sendEmail, setSendEmail] = useState(true);

  // Email template editor
  const [selectedEmailTpl, setSelectedEmailTpl] = useState<any>(null);
  const [testEmail, setTestEmail] = useState('');

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26] text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-emerald-500';

  const load = () => {
    apiFetch('/admin/announcements').then(setAnnouncements).catch(() => {});
    apiFetch('/admin/emails')
      .then((res) => {
        setEmailData(res);
        if (res.templates?.length > 0 && !selectedEmailTpl) {
          setSelectedEmailTpl(res.templates[0]);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAnn) {
        await apiFetch(`/admin/announcements/${editingAnn.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title,
            body,
            scope: editingAnn.scope || 'platform',
            priority,
            is_published: Boolean(editingAnn.is_published),
          }),
        });
        toast('Announcement updated!', 'success');
        setEditingAnn(null);
      } else {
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
      }
      setTitle('');
      setBody('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSaveEmailTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmailTpl) return;
    try {
      await apiFetch(`/admin/emails/templates/${encodeURIComponent(selectedEmailTpl.slug)}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: selectedEmailTpl.name,
          subject_template: selectedEmailTpl.subject_template,
          html_template: selectedEmailTpl.html_template,
        }),
      });
      toast(`Saved email template '${selectedEmailTpl.slug}'!`, 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleSendTest = async () => {
    const res = await apiFetch('/admin/emails/test', {
      method: 'POST',
      body: JSON.stringify({
        recipient_email: testEmail,
        template_slug: selectedEmailTpl?.slug || 'announcement',
      }),
    });
    toast(`Test email status: ${res.status}`, 'info');
    load();
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-mono uppercase text-emerald-600 dark:text-emerald-400">
          Communications &amp; Brevo HTML Templates
        </div>
        <h1 className="text-2xl font-bold mt-0.5">
          Announcements, In-App Alerts &amp; Editable Email Templates
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Broadcast & Existing Announcements */}
        <div className="lg:col-span-6 space-y-5">
          <form onSubmit={handleSaveAnnouncement} className="monolith-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-emerald-500" />
                <span>{editingAnn ? 'Edit Announcement' : 'Broadcast Official Announcement'}</span>
              </h2>
              {editingAnn && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAnn(null);
                    setTitle('');
                    setBody('');
                  }}
                  className="text-xs text-zinc-500 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>

            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement Headline"
              className={inputCls}
            />
            <textarea
              rows={4}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Announcement message..."
              className={inputCls}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-[#235347] bg-zinc-50 dark:bg-[#0B2B26]"
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent Alert</option>
              </select>

              {!editingAnn && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendEmail}
                    onChange={(e) => setSendEmail(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  <span>Also send Brevo email</span>
                </label>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-royal text-white font-semibold"
              >
                <Send className="w-3.5 h-3.5" /> {editingAnn ? 'Save Changes' : 'Publish'}
              </button>
            </div>
          </form>

          <div className="monolith-card p-5 space-y-3">
            <h3 className="font-bold text-sm">Published Announcements ({announcements.length})</h3>
            {announcements.length === 0 ? (
              <div className="text-xs text-zinc-500 py-4 text-center">No announcements yet.</div>
            ) : (
              announcements.map((an) => (
                <div
                  key={an.id}
                  className="p-3.5 rounded-lg border border-zinc-200 dark:border-[#235347] space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{an.title}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnn(an);
                          setTitle(an.title);
                          setBody(an.body);
                          setPriority(an.priority);
                        }}
                        className="p-1 rounded border border-zinc-300 dark:border-[#235347]"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm('Delete this announcement?')) return;
                          await apiFetch(`/admin/announcements/${an.id}`, { method: 'DELETE' });
                          load();
                        }}
                        className="p-1 rounded border border-red-500/30 text-red-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400">{an.body}</p>
                  <div className="text-[10px] font-mono text-zinc-400">
                    {an.priority.toUpperCase()} · {formatDateTime(an.created_at)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Editable Email Templates & Outbox */}
        <div className="lg:col-span-6 space-y-5">
          <form onSubmit={handleSaveEmailTemplate} className="monolith-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-500" /> Transactional HTML Email Editor
              </h2>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg btn-royal text-white text-xs font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> Save Template
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(emailData.templates || []).map((t: any) => (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => setSelectedEmailTpl(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    selectedEmailTpl?.slug === t.slug
                      ? 'btn-royal text-white border-transparent'
                      : 'border-zinc-200 dark:border-[#235347] text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            {selectedEmailTpl && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={selectedEmailTpl.subject_template || ''}
                  onChange={(e) =>
                    setSelectedEmailTpl({ ...selectedEmailTpl, subject_template: e.target.value })
                  }
                  placeholder="Email Subject Template"
                  className={inputCls}
                />
                <textarea
                  rows={7}
                  value={selectedEmailTpl.html_template || ''}
                  onChange={(e) =>
                    setSelectedEmailTpl({ ...selectedEmailTpl, html_template: e.target.value })
                  }
                  placeholder="HTML Email Template..."
                  className={`${inputCls} font-mono`}
                />
              </div>
            )}

            <div className="flex gap-2 pt-2 border-t border-zinc-200 dark:border-[#235347]">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Send test email to..."
                className={inputCls}
              />
              <button
                type="button"
                onClick={handleSendTest}
                className="px-4 py-2 rounded-lg border border-zinc-300 dark:border-[#235347] text-xs font-semibold shrink-0"
              >
                Send Test
              </button>
            </div>
          </form>

          <div className="monolith-card p-5 space-y-2.5">
            <h3 className="font-bold text-sm">Recent Email Outbox Logs ({emailData.logs?.length || 0})</h3>
            {(emailData.logs || []).length === 0 ? (
              <div className="text-xs text-zinc-500 py-4 text-center">No emails dispatched yet.</div>
            ) : (
              (emailData.logs || []).slice(0, 8).map((lg: any) => (
                <div
                  key={lg.id}
                  className="flex items-center justify-between text-xs py-2 border-b border-zinc-200/70 dark:border-[#235347] last:border-b-0"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{lg.subject}</div>
                    <div className="text-[11px] font-mono text-zinc-500 truncate">{lg.recipient_email}</div>
                  </div>
                  <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-blue-300">
                    {lg.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
