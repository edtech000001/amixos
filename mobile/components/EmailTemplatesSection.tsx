// Ajustes → Correos (mobile): custom subject/body for every email Amixos
// writes. One expandable card per email. Invoice → its own columns (+ what it
// carries: PDF / link / both); the rest → businesses.email_templates
// (migration 288). Web twin: web/src/components/settings/EmailTemplatesSection.tsx.

import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { ChevronDown, Mail, RotateCcw, Send } from 'lucide-react-native';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { useApp } from '@/lib/AppContext';
import { createSupabaseClient } from '@/lib/supabase';
import { Button, Select } from '@amixos/shared/ui';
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
type Sel = { s: number; e: number } | null;

export function EmailTemplatesSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings.emails;
  const ti = full.dashboard.settings.invoices;
  const [templates, setTemplates] = useState<EmailTemplates>({});
  const [open, setOpen] = useState<EmailKind | null>(null);
  const [draft, setDraft] = useState<Draft>({ subject: '', body: '', delivery: 'pdf' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  // Chips insert at the last cursor position (RN TextInput's controlled
  // selection is unreliable, so it's tracked, not forced back).
  const sel = useRef<{ subject: Sel; body: Sel }>({ subject: null, body: null });
  const lastField = useRef<'subject' | 'body'>('body');

  useEffect(() => {
    if (business) void fetchEmailTemplates(supabase, business.id).then(setTemplates);
  }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saved = (k: EmailKind) => customEmail(k, templates, business);
  const openKind = (k: EmailKind) => {
    if (open === k) { setOpen(null); return; }
    const cur = saved(k);
    setDraft({ subject: cur.subject ?? '', body: cur.body ?? '', delivery: business?.invoice_email_delivery || 'pdf' });
    sel.current = { subject: null, body: null };
    setMsg(null);
    setOpen(k);
  };

  const insert = (token: string) => {
    const field = lastField.current;
    const value = draft[field];
    const r = sel.current[field];
    const s = r ? Math.min(r.s, value.length) : value.length;
    const e = r ? Math.min(r.e, value.length) : value.length;
    setDraft(d => ({ ...d, [field]: value.slice(0, s) + token + value.slice(e) }));
    sel.current[field] = { s: s + token.length, e: s + token.length };
  };

  const save = async (k: EmailKind) => {
    if (!business) return;
    setSaving(true); setMsg(null);
    let error: unknown = null;
    if (k === 'invoice') {
      ({ error } = await supabase.from('businesses').update({
        invoice_email_subject: draft.subject.trim() || null,
        invoice_email_body: draft.body.trim() || null,
        invoice_email_delivery: draft.delivery || 'pdf',
      }).eq('id', business.id));
      if (!error) await refetchBusiness();
    } else {
      // Re-read before merging so two people editing different emails don't
      // wipe each other's.
      const latest = await fetchEmailTemplates(supabase, business.id);
      const next: EmailTemplates = { ...latest, [k]: { subject: draft.subject.trim() || null, body: draft.body.trim() || null } };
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
    const cur = saved(k);
    return draft.subject !== (cur.subject ?? '') || draft.body !== (cur.body ?? '')
      || (k === 'invoice' && draft.delivery !== (business?.invoice_email_delivery || 'pdf'));
  };

  return (
    <View className="gap-3">
      <View className="mb-1">
        <Text className="text-sm text-muted">{t.subtitle}</Text>
      </View>
      {EMAIL_KINDS.map(k => {
        const isOpen = open === k;
        const cur = saved(k);
        const isCustom = !!(cur.subject || cur.body);
        const std = standardEmail(full, k);
        return (
          <View key={k} className="bg-card rounded-2xl p-4" style={{ borderWidth: 1, borderColor: isOpen ? c.primary : c.borderSoft ?? c.border }}>
            <Pressable onPress={() => openKind(k)} className="flex-row items-center gap-3 active:opacity-70">
              <Mail size={16} color={c.faint} />
              <View className="flex-1">
                <Text className="text-base font-semibold text-ink">{t.kinds[k].name}</Text>
                <Text className="text-xs text-muted mt-0.5">{t.kinds[k].hint}</Text>
              </View>
              <View className={`rounded-full px-2 py-0.5 ${isCustom ? 'bg-primary/15' : 'bg-border-soft'}`}>
                <Text className={`text-[11px] font-semibold ${isCustom ? 'text-primary' : 'text-muted'}`}>{isCustom ? t.custom : t.standard}</Text>
              </View>
              <ChevronDown size={16} color={c.faint} style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }} />
            </Pressable>
            {isOpen ? (
              <View className="mt-4 gap-3">
                {k === 'invoice' ? (
                  <View>
                    <Select
                      label={ti.emailDeliveryLabel}
                      value={draft.delivery}
                      onValueChange={(v: string) => setDraft(d => ({ ...d, delivery: v }))}
                      options={[
                        { value: 'pdf', label: ti.emailDeliveryPdf },
                        { value: 'link', label: ti.emailDeliveryLink },
                        { value: 'both', label: ti.emailDeliveryBoth },
                      ]}
                    />
                    <Text className="text-xs text-faint mt-1.5">{ti.emailDeliveryHint}</Text>
                  </View>
                ) : null}
                <View>
                  <Text className="text-sm font-semibold text-ink mb-1.5">{t.subjectLabel}</Text>
                  <View className="rounded-2xl border border-border bg-card px-4 py-1">
                    <TextInput
                      value={draft.subject}
                      placeholder={std.subject}
                      placeholderTextColor={c.faint}
                      onFocus={() => { lastField.current = 'subject'; }}
                      onChangeText={v => setDraft(d => ({ ...d, subject: v }))}
                      onSelectionChange={e => { sel.current.subject = { s: e.nativeEvent.selection.start, e: e.nativeEvent.selection.end }; }}
                      className="text-ink py-2"
                      style={{ fontSize: 16 }}
                    />
                  </View>
                  {k === 'policy' ? <Text className="text-xs text-faint mt-1.5">{t.policySubjectHint}</Text> : null}
                </View>
                <View>
                  <Text className="text-sm font-semibold text-ink mb-1.5">{t.bodyLabel}</Text>
                  <View className="rounded-2xl border border-border bg-card px-4 py-1">
                    <TextInput
                      multiline
                      value={draft.body}
                      placeholder={std.body}
                      placeholderTextColor={c.faint}
                      onFocus={() => { lastField.current = 'body'; }}
                      onChangeText={v => setDraft(d => ({ ...d, body: v }))}
                      onSelectionChange={e => { sel.current.body = { s: e.nativeEvent.selection.start, e: e.nativeEvent.selection.end }; }}
                      className="text-ink py-2"
                      style={{ fontSize: 16, textAlignVertical: 'top', minHeight: 140 }}
                    />
                  </View>
                </View>
                <View className="flex-row flex-wrap gap-1.5">
                  {EMAIL_KIND_TOKENS[k].map(tok => {
                    const label = locale === 'en' ? tok.en : tok.es;
                    return (
                      <Pressable key={tok.key} onPress={() => insert(label)} className="rounded-full bg-primary/15 px-2.5 py-1 active:opacity-70">
                        <Text className="text-[11px] font-mono text-primary">{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text className="text-xs text-faint">{t.varsHint}</Text>
                {k === 'invoice' ? (() => {
                  // Warn on a link/message mismatch (either direction).
                  const hasLink = /\{\{(link|enlace)\}\}/.test(draft.body.trim() || std.body);
                  const includeLink = draft.delivery === 'link' || draft.delivery === 'both';
                  const w = includeLink && !hasLink ? ti.emailLinkMissingWarning : !includeLink && hasLink ? ti.emailLinkUnusedWarning : null;
                  return w ? (
                    <View className="rounded-xl px-3 py-2.5 bg-card" style={{ borderWidth: 1, borderColor: c.warning }}>
                      <Text className="text-xs leading-4" style={{ color: c.warning }}>{w}</Text>
                    </View>
                  ) : null;
                })() : null}
                {msg ? <Text className="text-xs" style={{ color: msg.error ? '#EF4444' : '#059669' }}>{msg.text}</Text> : null}
                <View className="flex-row gap-2">
                  {draft.subject || draft.body ? (
                    <Pressable onPress={() => setDraft(d => ({ ...d, subject: '', body: '' }))}
                      className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border py-3 active:opacity-70">
                      <RotateCcw size={14} color={c.muted} />
                      <Text className="text-sm font-semibold text-muted">{t.reset}</Text>
                    </Pressable>
                  ) : null}
                  <View className="flex-1">
                    <Button onPress={() => void save(k)} loading={saving} disabled={!dirty(k)} fullWidth>
                      <Text className="text-white font-semibold">{t.save}</Text>
                    </Button>
                  </View>
                </View>
                <Pressable onPress={() => void sendTest(k)} disabled={testing}
                  className="flex-row items-center justify-center gap-1.5 rounded-xl border border-border py-3 active:opacity-70">
                  {testing ? <ActivityIndicator size="small" color={c.muted} /> : <Send size={14} color={c.muted} />}
                  <Text className="text-sm font-semibold text-muted">{t.testBtn}</Text>
                </Pressable>
                <Text className="text-xs text-faint">{t.testHint}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
