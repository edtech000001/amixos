'use client';

// "Send from Gmail" preview for the whole dashboard (mounted once in the
// dashboard layout). Send buttons call trySendViaGmail() (shared/src/lib/
// gmailSend.ts); when Gmail is connected this shows the editable email —
// To / CC / subject / message, the PDF attachment, "Sending from …" — and
// performs the send. Mobile twin: mobile/components/EmailPreviewHost.tsx.

import { useEffect, useState } from 'react';
import { Paperclip, X, Send, Mail, Loader2, CheckCircle2 } from 'lucide-react';
import {
  registerEmailPreviewHost, isEmailAddress,
  type EmailPreviewRequest, type EmailPreviewResult, type GmailSendError,
} from '@amixos/shared/lib/gmailSend';
import { useLang } from '@/i18n/LangProvider';

interface Active extends EmailPreviewRequest { resolve: (r: EmailPreviewResult) => void }

function Recipients({ label, list, onChange, addLabel }: { label: string; list: string[]; onChange: (l: string[]) => void; addLabel: string }) {
  const [draft, setDraft] = useState('');
  const commit = () => {
    const parts = draft.split(/[,;\s]+/).map(s => s.trim()).filter(Boolean);
    if (!parts.length) return;
    onChange([...list, ...parts.filter(p => isEmailAddress(p) && !list.includes(p))]);
    setDraft('');
  };
  return (
    <div className="flex items-start gap-2 border-b border-border-soft py-2">
      <span className="w-16 shrink-0 whitespace-nowrap pt-1.5 text-sm text-faint">{label}</span>
      <div className="flex-1 flex flex-wrap items-center gap-1.5">
        {list.map(a => (
          <span key={a} className="flex items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-1 text-xs text-ink">
            {a}
            <button type="button" onClick={() => onChange(list.filter(x => x !== a))} aria-label={`✕ ${a}`} className="text-faint hover:text-ink">
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(); } }}
          onBlur={commit}
          placeholder={list.length ? '' : addLabel}
          className="flex-1 min-w-[140px] bg-transparent py-1 text-sm text-ink focus:outline-none"
        />
      </div>
    </div>
  );
}

export default function EmailPreviewHost() {
  const { t } = useLang();
  const p = t.common.emailPreview;
  const [active, setActive] = useState<Active | null>(null);
  const [to, setTo] = useState<string[]>([]);
  const [cc, setCc] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Confirmation after Gmail accepted the message (failures keep the sheet open with the error).
  const [sentMsg, setSentMsg] = useState('');
  const flashSent = (to: string[]) => {
    setSentMsg(`${p.sent} · ${to[0]}${to.length > 1 ? ` +${to.length - 1}` : ''}`);
    setTimeout(() => setSentMsg(''), 3500);
  };

  useEffect(() => registerEmailPreviewHost(req => new Promise<EmailPreviewResult>(resolve => {
    setTo(req.to); setCc(req.cc); setSubject(req.subject); setBody(req.body);
    setBusy(false); setError('');
    setActive({ ...req, resolve });
  })), []);

  const toast = sentMsg ? (
    <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[95] flex items-center gap-2 rounded-full bg-emerald-600 text-white text-sm font-semibold px-4 py-2.5 shadow-lg">
      <CheckCircle2 size={16} /> {sentMsg}
    </div>
  ) : null;
  if (!active) return toast;
  const close = (r: EmailPreviewResult) => { if (busy) return; active.resolve(r); setActive(null); };
  const errText = (e: GmailSendError) =>
    e === 'gmail_not_connected' ? p.errNotConnected : e === 'reconnect_required' ? p.errReconnect : e === 'pdf_failed' ? p.errPdf : p.errSend;
  const send = async () => {
    if (!to.length) { setError(p.errNoTo); return; }
    setBusy(true); setError('');
    const r = await active.send({ to, cc, subject, body });
    setBusy(false);
    if ('error' in r) setError(errText(r.error)); else { active.resolve('sent'); setActive(null); flashSent(to); }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4" onClick={() => close('cancel')}>
      <div className="bg-card rounded-2xl w-full max-w-xl p-5 shadow-xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-1">
          <p className="text-lg font-bold text-ink">{p.title}</p>
          <button type="button" onClick={() => close('cancel')} className="p-1.5 rounded-lg hover:bg-border-soft" aria-label={t.common.buttons.cancel}>
            <X size={18} className="text-faint" />
          </button>
        </div>
        <p className="text-xs text-faint mb-2">{p.sendingFrom.replace('{{email}}', active.from)}</p>
        <div className="overflow-y-auto">
          <Recipients label={p.to} list={to} onChange={setTo} addLabel={p.addEmail} />
          <Recipients label={p.cc} list={cc} onChange={setCc} addLabel={p.addEmail} />
          <div className="flex items-center gap-2 border-b border-border-soft py-2">
            <span className="w-16 shrink-0 whitespace-nowrap text-sm text-faint">{p.subject}</span>
            <input value={subject} onChange={e => setSubject(e.target.value)} className="flex-1 bg-transparent py-1 text-sm font-semibold text-ink focus:outline-none" />
          </div>
          <textarea
            value={body}
            onChange={e => setBody(e.target.value)}
            aria-label={p.message}
            rows={8}
            className="w-full mt-3 rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary resize-y"
          />
          {active.attachmentName ? (
            <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink">
              <Paperclip size={15} className="text-faint" /> {active.attachmentName}
            </div>
          ) : null}
        </div>
        {error ? <p className="mt-3 text-sm font-semibold text-red-500">{error}</p> : null}
        <div className="flex items-center justify-between gap-2 mt-4">
          <button type="button" onClick={() => close('mailapp')} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-muted hover:bg-border-soft disabled:opacity-50">
            <Mail size={15} /> {p.mailApp}
          </button>
          <button type="button" onClick={() => void send()} disabled={busy || !to.length}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:opacity-90 disabled:opacity-50">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} {busy ? p.sending : p.send}
          </button>
        </div>
      </div>
    </div>
  );
}
