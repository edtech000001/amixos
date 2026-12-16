'use client';

// Ajustes → Correos (web): custom subject/body for every email Amixos writes.
// One expandable card per email. Invoice → its own columns (+ what it carries:
// PDF / link / both); the rest → businesses.email_templates (migration 288).
// Mobile twin: mobile/components/EmailTemplatesSection.tsx.

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Mail, RotateCcw, Save, Send } from 'lucide-react';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/i18n/LangProvider';
import { Button } from '@/components/ui/Button';
import {
  EMAIL_KINDS, EMAIL_KIND_TOKENS, customEmail, fetchEmailTemplates, sampleEmail, standardEmail,
  type EmailKind, type EmailTemplates,
} from '@amixos/shared/lib/emailTemplates';

import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { fetchGmailSender, sendViaGmail } from '@amixos/shared/lib/gmailSend';
import { todayLocalISO } from '@amixos/shared/lib/format';
import { sampleAttachment } from '@amixos/shared/lib/sampleEmailDoc';
import type { EstimateBusiness } from '@amixos/shared/lib/estimateDoc';

type Draft = { subject: string; body: string; delivery: string };

export function EmailTemplatesSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const t = full.dashboard.settings.emails;
  const ti = full.dashboard.settings.invoices;
  const [templates, setTemplates] = useState<EmailTemplates>({});
  const [open, setOpen] = useState<EmailKind | null>(null);
  const [draft, setDraft] = useState<Draft>({ subject: '', body: '', delivery: 'pdf' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const lastField = useRef<'subject' | 'body'>('body');

  useEffect(() => {
    if (business) void fetchEmailTemplates(supabase, business.id).then(setTemplates);
  }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saved = (k: EmailKind) => customEmail(k, templates, business);
  const openKind = (k: EmailKind) => {
    if (open === k) { setOpen(null); return; }
    const c = saved(k);
    setDraft({ subject: c.subject ?? '', body: c.body ?? '', delivery: business?.invoice_email_delivery || 'pdf' });
    setMsg(null);
    setOpen(k);
  };

  const insert = (token: string) => {
    const field = lastField.current;
    const el = field === 'subject' ? subjectRef.current : bodyRef.current;
    const value = draft[field];
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? value.length;
    const next = value.slice(0, s) + token + value.slice(e);
    setDraft(d => ({ ...d, [field]: next }));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(s + token.length, s + token.length); });
  };

  const save = async (k: EmailKind, d: Draft) => {
    if (!business) return;
    setSaving(true); setMsg(null);
    let error: unknown = null;
    if (k === 'invoice') {
      ({ error } = await supabase.from('businesses').update({
        invoice_email_subject: d.subject.trim() || null,
        invoice_email_body: d.body.trim() || null,
        invoice_email_delivery: d.delivery || 'pdf',
      }).eq('id', business.id));
      if (!error) await refetchBusiness();
    } else {
      // Re-read before merging so two people editing different emails don't
      // wipe each other's.
      const latest = await fetchEmailTemplates(supabase, business.id);
      const next: EmailTemplates = { ...latest, [k]: { subject: d.subject.trim() || null, body: d.body.trim() || null } };
      ({ error } = await supabase.from('businesses').update({ email_templates: next }).eq('id', business.id));
      if (!error) setTemplates(next);
    }
    setSaving(false);
    setMsg(error ? { text: t.saveError, error: true } : { text: t.saved, error: false });
  };

  // "Send me a test" — the draft with sample values, to the user's own Gmail.
  const [testing, setTesting] = useState(false);
  const sendTest = async (k: EmailKind) => {
    if (!business || testing) return;
    setTesting(true); setMsg(null);
    const env = { apiBaseUrl: getApiBaseUrl(), getJwt };
    const sender = await fetchGmailSender(env, business.id);
    if (!sender?.gmailSend || !sender.googleEmail) {
      setTesting(false);
      setMsg({ text: t.testNeedGmail, error: true });
      return;
    }
    const lang = locale === 'en' ? 'en' : 'es';
    const today = todayLocalISO();
    // Invoice / reminder emails: the delivery saved for invoices (the draft's only exists on the Invoice card).
    const delivery = k === 'invoice' ? draft.delivery : business.invoice_email_delivery;
    const { subject, body } = sampleEmail(k, draft, standardEmail(full, k), { business: business.name ?? '', lang, delivery, today });
    const attachment = sampleAttachment(k, business as unknown as EstimateBusiness, { lang, delivery, today });
    const r = await sendViaGmail(env, {
      businessId: business.id, to: [sender.googleEmail], cc: [], subject: `[Test] ${subject}`, body, attachment,
    });
    setTesting(false);
    setMsg(r.ok ? { text: t.testSent.replace('{{email}}', sender.googleEmail), error: false } : { text: t.testFailed, error: true });
  };

  const dirty = (k: EmailKind) => {
    const c = saved(k);
    return draft.subject !== (c.subject ?? '') || draft.body !== (c.body ?? '')
      || (k === 'invoice' && draft.delivery !== (business?.invoice_email_delivery || 'pdf'));
  };

  return (
    <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-6">
      <h2 className="text-base font-semibold text-ink mb-1">{t.title}</h2>
      <p className="text-xs text-faint mb-4">{t.subtitle}</p>
      <div className="flex flex-col gap-2">
        {EMAIL_KINDS.map(k => {
          const isOpen = open === k;
          const c = saved(k);
          const isCustom = !!(c.subject || c.body);
          const std = standardEmail(full, k);
          return (
            <div key={k} className={`rounded-xl border ${isOpen ? 'border-primary/40' : 'border-border-soft'}`}>
              <button type="button" onClick={() => openKind(k)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
                <Mail size={16} className="text-faint shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink">{t.kinds[k].name}</p>
                  <p className="text-xs text-faint">{t.kinds[k].hint}</p>
                </div>
                <span className={`text-[11px] font-semibold rounded-full px-2 py-0.5 ${isCustom ? 'bg-primary/10 text-primary' : 'bg-border-soft text-muted'}`}>
                  {isCustom ? t.custom : t.standard}
                </span>
                <ChevronDown size={16} className={`text-faint transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen ? (
                <div className="px-4 pb-4 flex flex-col gap-3 max-w-2xl">
                  {k === 'invoice' ? (
                    <div>
                      <label className="block text-sm font-medium text-ink mb-1.5">{ti.emailDeliveryLabel}</label>
                      <select value={draft.delivery} onChange={e => setDraft(d => ({ ...d, delivery: e.target.value }))}
                        className="w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary">
                        <option value="pdf">{ti.emailDeliveryPdf}</option>
                        <option value="link">{ti.emailDeliveryLink}</option>
                        <option value="both">{ti.emailDeliveryBoth}</option>
                      </select>
                      <p className="text-xs text-faint mt-1.5">{ti.emailDeliveryHint}</p>
                    </div>
                  ) : null}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-ink">{t.subjectLabel}</label>
                    <input ref={subjectRef} value={draft.subject} placeholder={std.subject}
                      onFocus={() => { lastField.current = 'subject'; }}
                      onChange={e => setDraft(d => ({ ...d, subject: e.target.value }))}
                      className="w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary" />
                    {k === 'policy' ? <p className="text-xs text-faint">{t.policySubjectHint}</p> : null}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-ink">{t.bodyLabel}</label>
                    <textarea ref={bodyRef} rows={7} value={draft.body} placeholder={std.body}
                      onFocus={() => { lastField.current = 'body'; }}
                      onChange={e => setDraft(d => ({ ...d, body: e.target.value }))}
                      className="w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary resize-y" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EMAIL_KIND_TOKENS[k].map(tok => {
                      const label = locale === 'en' ? tok.en : tok.es;
                      return (
                        <button key={tok.key} type="button" onMouseDown={e => e.preventDefault()} onClick={() => insert(label)}
                          className="rounded-full bg-primary/10 text-primary hover:bg-primary/20 px-2 py-0.5 text-[11px] font-mono transition">
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-faint">{t.varsHint}</p>
                  {k === 'invoice' ? (() => {
                    // Warn on a link/message mismatch (either direction).
                    const hasLink = /\{\{(link|enlace)\}\}/.test(draft.body.trim() || std.body);
                    const includeLink = draft.delivery === 'link' || draft.delivery === 'both';
                    const w = includeLink && !hasLink ? ti.emailLinkMissingWarning : !includeLink && hasLink ? ti.emailLinkUnusedWarning : null;
                    return w ? <div className="rounded-xl border border-warning/40 bg-warning/10 px-3 py-2"><p className="text-xs text-warning">{w}</p></div> : null;
                  })() : null}
                  {msg ? <p className={`text-xs ${msg.error ? 'text-red-500' : 'text-emerald-600'}`}>{msg.text}</p> : null}
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => void save(k, draft)} loading={saving} disabled={!dirty(k)}>
                      <Save size={14} className="mr-1.5" /> {t.save}
                    </Button>
                    {draft.subject || draft.body ? (
                      <Button variant="secondary" onClick={() => setDraft(d => ({ ...d, subject: '', body: '' }))}>
                        <RotateCcw size={14} className="mr-1.5" /> {t.reset}
                      </Button>
                    ) : null}
                    <Button variant="secondary" onClick={() => void sendTest(k)} loading={testing}>
                      <Send size={14} className="mr-1.5" /> {t.testBtn}
                    </Button>
                  </div>
                  <p className="text-xs text-faint">{t.testHint}</p>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
