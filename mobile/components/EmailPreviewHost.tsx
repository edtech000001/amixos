// "Send from Gmail" preview for the whole app (mounted once in app/_layout).
// Send buttons call trySendViaGmail() (shared/src/lib/gmailSend.ts); when Gmail
// is connected this bottom sheet shows the editable email — To / CC / subject /
// message, the PDF, "Sending from …" — and performs the send.
// Web twin: web/src/components/EmailPreviewHost.tsx.
// Sheet structure per CLAUDE.md: backdrop Pressable first, card a plain sibling.

import { useEffect, useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, Modal as RNModal, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Paperclip, Send, Mail, CheckCircle2 } from 'lucide-react-native';
import { SHEET_BACKDROP } from '@amixos/shared/ui/sheetBackdrop';
import { useSheetSides } from '@amixos/shared/ui/useSheetSides';
import {
  registerEmailPreviewHost, isEmailAddress,
  type EmailPreviewRequest, type EmailPreviewResult, type GmailSendError,
} from '@amixos/shared/lib/gmailSend';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';

interface Active extends EmailPreviewRequest { resolve: (r: EmailPreviewResult) => void }

function Recipients({ label, list, onChange, addLabel }: { label: string; list: string[]; onChange: (l: string[]) => void; addLabel: string }) {
  const c = useThemeColors();
  const [draft, setDraft] = useState('');
  const addFrom = (text: string) => {
    const parts = text.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
    if (parts.length) onChange([...list, ...parts.filter(x => isEmailAddress(x) && !list.includes(x))]);
    setDraft('');
  };
  const commit = () => addFrom(draft);
  return (
    <View className="flex-row items-start gap-2 border-b border-border-soft py-2">
      <Text className="w-16 pt-2 text-sm text-faint" numberOfLines={1}>{label}</Text>
      <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
        {list.map(a => (
          <View key={a} className="flex-row items-center gap-1 rounded-full bg-surface border border-border pl-2.5 pr-1.5 py-1">
            <Text className="text-xs text-ink">{a}</Text>
            <Pressable onPress={() => onChange(list.filter(x => x !== a))} hitSlop={8} accessibilityLabel={`✕ ${a}`}>
              <X size={12} color={c.faint} />
            </Pressable>
          </View>
        ))}
        <TextInput
          value={draft}
          onChangeText={v => (/[,;]$/.test(v) ? addFrom(v.slice(0, -1)) : setDraft(v))}
          onSubmitEditing={commit}
          onBlur={commit}
          placeholder={list.length ? '' : addLabel}
          placeholderTextColor={c.faint}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          className="flex-1 py-1.5 text-ink"
          style={{ minWidth: 140, fontSize: 14 }}
        />
      </View>
    </View>
  );
}

export function EmailPreviewHost() {
  const { t } = useLang();
  const p = t.common.emailPreview;
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const sheetSides = useSheetSides();
  const [active, setActive] = useState<Active | null>(null);
  // Confirmation after Gmail accepted the message (failures keep the sheet open with the error).
  const [sentMsg, setSentMsg] = useState('');
  const flashSent = (to: string[]) => {
    setSentMsg(`${p.sent} · ${to[0]}${to.length > 1 ? ` +${to.length - 1}` : ''}`);
    setTimeout(() => setSentMsg(''), 3500);
  };
  const [to, setTo] = useState<string[]>([]);
  const [cc, setCc] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => registerEmailPreviewHost(req => new Promise<EmailPreviewResult>(resolve => {
    setTo(req.to); setCc(req.cc); setSubject(req.subject); setBody(req.body);
    setBusy(false); setError('');
    setActive({ ...req, resolve });
  })), []);

  const close = (r: EmailPreviewResult) => { if (busy || !active) return; active.resolve(r); setActive(null); };
  const errText = (e: GmailSendError) =>
    e === 'gmail_not_connected' ? p.errNotConnected : e === 'reconnect_required' ? p.errReconnect : e === 'pdf_failed' ? p.errPdf : p.errSend;
  const send = async () => {
    if (!active) return;
    if (!to.length) { setError(p.errNoTo); return; }
    setBusy(true); setError('');
    const r = await active.send({ to, cc, subject, body });
    setBusy(false);
    if ('error' in r) setError(errText(r.error)); else { active.resolve('sent'); setActive(null); flashSent(to); }
  };

  return (
    <>
    {sentMsg ? (
      <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 90, alignItems: 'center', zIndex: 100 }}>
        <View className="flex-row items-center gap-2 rounded-full px-4 py-2.5" style={{ backgroundColor: '#059669' }}>
          <CheckCircle2 size={16} color="#fff" />
          <Text className="text-sm font-semibold text-white">{sentMsg}</Text>
        </View>
      </View>
    ) : null}
    <RNModal visible={!!active} transparent animationType="fade" onRequestClose={() => close('cancel')}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end">
        <Pressable onPress={() => close('cancel')} style={SHEET_BACKDROP} />
        <View className="bg-card rounded-t-3xl px-5 pt-3 max-h-[92%]" style={[{ paddingBottom: insets.bottom + 16 }, sheetSides]}>
          <View className="items-center mb-3"><View className="w-10 h-1 rounded-full bg-border" /></View>
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-ink">{p.title}</Text>
            <Pressable onPress={() => close('cancel')} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.common.buttons.cancel}>
              <X size={20} color={c.faint} />
            </Pressable>
          </View>
          {active ? <Text className="text-xs text-faint mb-1">{p.sendingFrom.replace('{{email}}', active.from)}</Text> : null}
          <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
            <Recipients label={p.to} list={to} onChange={setTo} addLabel={p.addEmail} />
            <Recipients label={p.cc} list={cc} onChange={setCc} addLabel={p.addEmail} />
            <View className="flex-row items-center gap-2 border-b border-border-soft py-2">
              <Text className="w-16 text-sm text-faint" numberOfLines={1}>{p.subject}</Text>
              <TextInput value={subject} onChangeText={setSubject} className="flex-1 py-1.5 font-semibold text-ink" style={{ fontSize: 14 }} />
            </View>
            <TextInput
              value={body}
              onChangeText={setBody}
              multiline
              accessibilityLabel={p.message}
              className="mt-3 rounded-2xl border border-border bg-surface px-3.5 py-3 text-ink"
              style={{ minHeight: 160, fontSize: 14, textAlignVertical: 'top' }}
            />
            {active?.attachmentName ? (
              <View className="mt-3 self-start flex-row items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2">
                <Paperclip size={15} color={c.faint} />
                <Text className="text-sm text-ink">{active.attachmentName}</Text>
              </View>
            ) : null}
            {error ? <Text className="mt-3 text-sm font-semibold text-red-500">{error}</Text> : null}
          </ScrollView>
          <Pressable onPress={() => void send()} disabled={busy || !to.length} accessibilityRole="button"
            className="mt-4 flex-row items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary active:opacity-90"
            style={busy || !to.length ? { opacity: 0.5 } : undefined}>
            {busy ? <ActivityIndicator color="#fff" /> : <Send size={16} color="#fff" />}
            <Text className="text-sm font-semibold text-white">{busy ? p.sending : p.send}</Text>
          </Pressable>
          <Pressable onPress={() => close('mailapp')} disabled={busy} accessibilityRole="button"
            className="mt-2 flex-row items-center justify-center gap-2 py-3 rounded-2xl active:bg-surface">
            <Mail size={15} color={c.muted} />
            <Text className="text-sm font-semibold text-muted">{p.mailApp}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </RNModal>
    </>
  );
}
