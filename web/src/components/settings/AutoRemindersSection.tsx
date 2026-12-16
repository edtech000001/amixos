'use client';

// Ajustes → Correos → Automatic reminders (migration 289). The daily sender is
// web /api/cron/invoice-reminders. Mobile twin: mobile/components/AutoRemindersSection.tsx.

import { useEffect, useState } from 'react';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/i18n/LangProvider';
import { Toggle } from '@/components/ui/Toggle';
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
  const t = full.dashboard.settings.emails.auto;
  const [cfg, setCfg] = useState<AutoReminderSettings | null>(null);
  const [sender, setSender] = useState<GmailSender | null>(null);
  const [nums, setNums] = useState<Record<NumKey, string>>({ firstDays: '', everyDays: '', max: '' });
  const [err, setErr] = useState(false);

  useEffect(() => {
    if (!business) return;
    void fetchAutoReminderSettings(supabase, business.id).then(c => {
      setCfg(c);
      if (c) setNums({ firstDays: String(c.firstDays), everyDays: String(c.everyDays), max: String(c.max) });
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
  const toggle = (on: boolean) => {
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
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="number" inputMode="numeric" min={RANGE[k][0]} max={RANGE[k][1]}
          value={nums[k]}
          onChange={e => setNums(v => ({ ...v, [k]: e.target.value }))}
          onBlur={() => commitNum(k)}
          className="w-20 rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {unit ? <span className="text-xs text-faint">{unit}</span> : null}
      </span>
    </label>
  );

  return (
    <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-6">
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-semibold text-ink mb-1">{t.title}</h2>
          <p className="text-xs text-faint">{t.subtitle}</p>
        </div>
        <Toggle checked={cfg.enabled} onChange={toggle} disabled={!cfg.enabled && !canSend} aria-label={t.enable} />
      </div>

      {!cfg.enabled && !canSend && sender !== null ? (
        <p className="text-xs text-warning mt-3">{t.needGmail}</p>
      ) : null}

      {cfg.enabled ? (
        <div className="mt-4 pt-4 border-t border-border-soft flex flex-col gap-4">
          <div className="flex flex-wrap gap-6">
            {numField('firstDays', t.firstLabel, t.daysUnit)}
            {numField('everyDays', t.everyLabel, t.everyUnit)}
            {numField('max', t.maxLabel)}
          </div>
          {sender?.googleEmail ? <p className="text-xs text-muted">{t.sendingFrom.replace('{{email}}', sender.googleEmail)}</p> : null}
          {cfg.since ? <p className="text-xs text-faint">{t.onlyNew.replace('{{date}}', formatDateLong(cfg.since, dateLoc))}</p> : null}
          {cfg.error ? (
            <div className="rounded-xl border border-warning/40 bg-warning/10 px-3 py-2">
              <p className="text-xs text-warning">
                {cfg.error === 'gmail_not_connected' || cfg.error === 'reconnect_required' ? t.errGmail : t.errOther.replace('{{error}}', cfg.error)}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {err ? <p className="text-xs text-red-500 mt-3">{full.dashboard.settings.emails.saveError}</p> : null}
    </div>
  );
}
