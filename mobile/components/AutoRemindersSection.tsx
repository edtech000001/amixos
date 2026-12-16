// Ajustes → Correos → Automatic reminders (migration 289). The daily sender is
// web /api/cron/invoice-reminders. Web twin: web/src/components/settings/AutoRemindersSection.tsx.

import { useEffect, useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { useApp } from '@/lib/AppContext';
import { createSupabaseClient } from '@/lib/supabase';
import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { fetchGmailSender, type GmailSender } from '@amixos/shared/lib/gmailSend';
import { fetchAutoReminderSettings, type AutoReminderSettings } from '@amixos/shared/lib/autoReminders';
import { formatDateLong, todayLocalISO } from '@amixos/shared/lib/format';

type NumKey = 'firstDays' | 'everyDays' | 'max';
const COL: Record<NumKey, string> = { firstDays: 'auto_reminder_first_days', everyDays: 'auto_reminder_every_days', max: 'auto_reminder_max' };
const RANGE: Record<NumKey, [number, number]> = { firstDays: [0, 365], everyDays: [1, 365], max: [1, 20] };

export function AutoRemindersSection() {
  const supabase = createSupabaseClient();
  const { business, user } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings.emails.auto;
  const [cfg, setCfg] = useState<AutoReminderSettings | null>(null);
  const [sender, setSender] = useState<GmailSender | null>(null);
  const [nums, setNums] = useState<Record<NumKey, string>>({ firstDays: '', everyDays: '', max: '' });
  const [err, setErr] = useState(false);

  useEffect(() => {
    if (!business) return;
    void fetchAutoReminderSettings(supabase, business.id).then(r => {
      setCfg(r);
      if (r) setNums({ firstDays: String(r.firstDays), everyDays: String(r.everyDays), max: String(r.max) });
    });
    void fetchGmailSender({ apiBaseUrl: getApiBaseUrl(), getJwt }, business.id).then(setSender);
  }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!business || !cfg) return null; // migration 289 not run yet

  const save = async (patch: Record<string, unknown>, next: AutoReminderSettings) => {
    const prev = cfg;
    setCfg(next);
    setErr(false);
    const { error } = await supabase.from('businesses').update(patch).eq('id', business.id);
    if (error) { setCfg(prev); setErr(true); }
  };

  const canSend = !!sender?.gmailSend && !!sender.googleEmail;
  const locked = !cfg.enabled && !canSend;
  const toggle = () => {
    const on = !cfg.enabled;
    // Start date stays once set: switching off and on again doesn't widen it.
    const since = cfg.since ?? todayLocalISO();
    void save(
      on
        ? { auto_reminders_enabled: true, auto_reminders_since: since, auto_reminders_sender: user?.id ?? null, auto_reminders_error: null, auto_reminders_error_at: null }
        : { auto_reminders_enabled: false },
      { ...cfg, enabled: on, since: on ? since : cfg.since, sender: on ? user?.id ?? null : cfg.sender, error: on ? null : cfg.error },
    );
  };

  const commitNum = (k: NumKey) => {
    const [lo, hi] = RANGE[k];
    const n = Math.round(Number(nums[k]));
    if (!Number.isFinite(n) || n < lo || n > hi) { setNums(v => ({ ...v, [k]: String(cfg[k]) })); return; }
    if (n === cfg[k]) return;
    void save({ [COL[k]]: n }, { ...cfg, [k]: n });
  };

  const dateLoc = locale === 'en' ? 'en-US' : 'es-MX';
  const numField = (k: NumKey, label: string, unit?: string) => (
    <View>
      <Text className="text-sm font-semibold text-ink mb-1.5">{label}</Text>
      <View className="flex-row items-center gap-2">
        <View className="rounded-2xl border border-border bg-card px-4 py-1" style={{ width: 84 }}>
          <TextInput
            value={nums[k]}
            keyboardType="number-pad"
            returnKeyType="done"
            onChangeText={v => setNums(p => ({ ...p, [k]: v.replace(/[^0-9]/g, '') }))}
            onEndEditing={() => commitNum(k)}
            className="text-ink py-2"
            style={{ fontSize: 16 }}
          />
        </View>
        {unit ? <Text className="text-xs text-faint flex-1">{unit}</Text> : null}
      </View>
    </View>
  );

  return (
    <View className="bg-card rounded-2xl p-4 mt-4" style={{ borderWidth: 1, borderColor: c.borderSoft ?? c.border }}>
      <View className="flex-row items-start gap-3">
        <View className="flex-1">
          <Text className="text-base font-semibold text-ink">{t.title}</Text>
          <Text className="text-xs text-muted mt-0.5">{t.subtitle}</Text>
        </View>
        {/* Style-driven Pressable toggle, same as PriceSyncSheet. */}
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel={t.enable}
          accessibilityState={{ checked: cfg.enabled, disabled: locked }}
          disabled={locked}
          hitSlop={8}
          onPress={toggle}
          style={{ width: 46, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center',
                   backgroundColor: cfg.enabled ? c.primary : 'rgba(120,120,128,0.36)', opacity: locked ? 0.5 : 1 }}
        >
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignSelf: cfg.enabled ? 'flex-end' : 'flex-start' }} />
        </Pressable>
      </View>

      {locked && sender !== null ? <Text className="text-xs mt-3" style={{ color: '#d97706' }}>{t.needGmail}</Text> : null}

      {cfg.enabled ? (
        <View className="mt-4 pt-4 gap-4 border-t border-border-soft">
          {numField('firstDays', t.firstLabel, t.daysUnit)}
          {numField('everyDays', t.everyLabel, t.everyUnit)}
          {numField('max', t.maxLabel)}
          {sender?.googleEmail ? <Text className="text-xs text-muted">{t.sendingFrom.replace('{{email}}', sender.googleEmail)}</Text> : null}
          {cfg.since ? <Text className="text-xs text-faint">{t.onlyNew.replace('{{date}}', formatDateLong(cfg.since, dateLoc))}</Text> : null}
          {cfg.error ? (
            <View className="rounded-xl px-3 py-2" style={{ backgroundColor: 'rgba(217,119,6,0.1)', borderWidth: 1, borderColor: 'rgba(217,119,6,0.4)' }}>
              <Text className="text-xs" style={{ color: '#d97706' }}>
                {cfg.error === 'gmail_not_connected' || cfg.error === 'reconnect_required' ? t.errGmail : t.errOther.replace('{{error}}', cfg.error)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {err ? <Text className="text-xs text-red-500 mt-3">{full.dashboard.settings.emails.saveError}</Text> : null}
    </View>
  );
}
