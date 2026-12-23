// Commission pay on a job (migration 291) — mobile twin of the web
// JobCommissionCard: who earns it, the per-line breakdown from the price
// sheet, and paid / owed. Renders nothing when the business has it off.

import { useEffect, useState } from 'react';
import { View, Text, TextInput, Alert, Keyboard } from 'react-native';
import { createSupabaseClient } from '@/lib/supabase';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { Select } from '@amixos/shared/ui';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { formatDateLong, formatMoneyInput } from '@amixos/shared/lib/format';
import { DatePicker } from '@amixos/shared/ui/DatePicker';
import {
  loadJobCommission,
  setCommissionPaid,
  paidDateISO,
  commissionLabel,
  formatCommissionMoney,
  type JobCommission,
} from '@amixos/shared/lib/commissions';

const STATUS_COLORS = {
  waiting: { bg: '#E5E7EB', fg: '#4B5563' },
  owed: { bg: '#FEF3C7', fg: '#B45309' },
  paid: { bg: '#DCFCE7', fg: '#15803D' },
} as const;

export function JobCommissionCard({ jobId, businessId, userId, canEdit, isAdmin, refreshKey }: {
  jobId: string;
  businessId: string;
  userId: string | null;
  canEdit: boolean;
  isAdmin: boolean;
  refreshKey: string;
}) {
  const supabase = createSupabaseClient();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.commissions;
  const [data, setData] = useState<JobCommission | null>(null);
  const [overrideText, setOverrideText] = useState('');
  const [busy, setBusy] = useState(false);
  // Brief "Saved" after the amount autosaves (on blur), so it's clear no button is needed.
  const [savedFlash, setSavedFlash] = useState(false);
  // Mark paid asks for the date first (today by default); null = not asking.
  const [askDay, setAskDay] = useState<string | null>(null);

  const load = async () => {
    const d = await loadJobCommission(supabase, businessId, jobId).catch(() => null);
    setData(d);
    setOverrideText(d?.override == null ? '' : formatMoneyInput(String(d.override)));
  };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [jobId, businessId, refreshKey]);

  if (!data) return null;
  const isEarner = !!userId && data.earnerId === userId;
  // Crew and viewers don't see commission — only job editors, admins and the earner.
  if (!canEdit && !isAdmin && !isEarner) return null;

  const update = async (patch: Record<string, unknown>) => {
    setBusy(true);
    const { error } = await supabase.from('jobs').update(patch).eq('id', jobId);
    setBusy(false);
    if (error) Alert.alert('', t.actionError);
    await load();
    return !error;
  };
  const typedOverride = (() => {
    const v = overrideText.replace(/,/g, '').trim();
    const n = v ? parseFloat(v) : null;
    return n == null || Number.isFinite(n) ? n : undefined; // undefined = unparseable
  })();
  const saveOverride = async () => {
    if (typedOverride === undefined || typedOverride === data.override) return;
    if (await update({ commission_override: typedOverride })) {
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
    }
  };
  const overrideDirty = typedOverride !== undefined && typedOverride !== data.override;
  // Live total: the typed amount while editing, else the saved/calculated one.
  const shownAmount = data.status !== 'paid' && isAdmin && typedOverride != null ? typedOverride : data.amount;
  const setPaid = async (paid: boolean, day?: string) => {
    setAskDay(null);
    setBusy(true);
    const err = await setCommissionPaid(supabase, jobId, paid, day);
    setBusy(false);
    if (err) Alert.alert('', t.actionError);
    await load();
  };
  const togglePaid = () => {
    // Marking paid freezes the server amount — save a typed one first.
    if (data.status !== 'paid') { void saveOverride().then(() => setAskDay(paidDateISO(null))); return; }
    Alert.alert('', t.undoConfirm, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      { text: t.undoPaid, style: 'destructive', onPress: () => void setPaid(false) },
    ]);
  };

  const earnerName = data.earners.find(e => e.userId === data.earnerId)?.name;
  const statusText = data.status === 'paid' && data.paidAt
    ? t.paidOn.replace('{{date}}', formatDateLong(data.paidAt, locale))
    : t[data.status];
  const sc = STATUS_COLORS[data.status];

  return (
    // mb-5: the job screen stacks cards without a gap of its own.
    <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-5 mb-5">
      <View className="flex-row items-center justify-between gap-3 mb-3">
        <Text className="text-xs font-semibold text-faint uppercase tracking-wide">{t.itemLabel}</Text>
        {data.earnerId ? (
          <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: sc.bg }}>
            <Text className="text-[11px] font-semibold" style={{ color: sc.fg }}>{statusText}</Text>
          </View>
        ) : null}
      </View>

      <Text className="text-sm font-semibold text-ink mb-1">{t.commissionTo}</Text>
      {canEdit && data.status !== 'paid' ? (
        <View className="mb-4">
          <Select
            value={data.earnerId ?? ''}
            onValueChange={v => void update({ commission_user_id: v || null })}
            placeholder={t.nobody}
            options={[{ value: '', label: t.nobody }, ...data.earners.map(e => ({ value: e.userId, label: e.name }))]}
          />
        </View>
      ) : (
        <Text className="text-sm text-ink mb-4">{earnerName ?? t.nobody}</Text>
      )}

      {data.earnerId ? (
        <>
          {data.lines.length ? (
            <View className="gap-1.5 mb-3">
              {data.lines.map(l => (
                <View key={l.id} className="flex-row items-baseline justify-between gap-3">
                  <Text className="text-sm text-muted flex-1" numberOfLines={2}>
                    {l.description} · {l.mode === 'flat' ? commissionLabel(l.rate, l.mode, l.unitLabel, t.flatWord)
                      : `${l.quantity.toLocaleString('en-US')}${l.unitLabel ? ` ${l.unitLabel}` : ''} × ${commissionLabel(l.rate, l.mode, null, t.flatWord)}`}
                  </Text>
                  <Text className="text-sm text-ink">{formatCommissionMoney(l.amount)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text className="text-xs text-faint mb-3">{t.breakdownEmpty}</Text>
          )}

          {isAdmin && data.status !== 'paid' ? (
            <View className="mb-3">
              <Text className="text-xs font-semibold text-muted mb-1">{t.override}</Text>
              <View className="flex-row items-center gap-2">
              <View className="flex-row items-center w-40 rounded-xl border border-border bg-card px-3">
                <Text className="text-faint">$</Text>
                <TextInput value={overrideText} editable={!busy} keyboardType="decimal-pad" placeholder="—" placeholderTextColor={c.faint}
                  onChangeText={v => setOverrideText(formatMoneyInput(v.replace(/[^0-9.,]/g, '')))}
                  onEndEditing={saveOverride}
                  className="flex-1 py-2 pl-1 text-ink" style={{ fontSize: 16 }} />
              </View>
              {/* The number pad has no return key — Save closes it, which saves (onEndEditing). */}
              {overrideDirty ? (
                <PressableScale scaleTo={0.97} onPress={() => Keyboard.dismiss()} className="px-4 py-2 rounded-xl bg-primary">
                  <Text className="text-sm font-semibold text-white">{full.common.buttons.save}</Text>
                </PressableScale>
              ) : null}
              </View>
              {savedFlash
                ? <Text className="text-[11px] font-semibold mt-1" style={{ color: '#16A34A' }}>{t.saveSuccess}</Text>
                : <Text className="text-[11px] text-faint mt-1">{t.overrideHint}</Text>}
            </View>
          ) : null}

          <View className="flex-row items-center justify-between gap-3 pt-3 border-t border-border-soft">
            <Text className="text-base font-bold text-ink">{formatCommissionMoney(shownAmount)}</Text>
            {askDay === null && (isAdmin || isEarner) && data.status !== 'waiting' ? (
              <PressableScale key={data.status} scaleTo={0.97} onPress={togglePaid} disabled={busy}
                className={data.status === 'paid' ? 'px-3 py-2 rounded-xl' : 'px-4 py-2 rounded-xl bg-primary'}>
                <Text className={`text-sm font-semibold ${data.status === 'paid' ? 'text-muted' : 'text-white'}`}>
                  {data.status === 'paid' ? t.undoPaid : t.markPaid}
                </Text>
              </PressableScale>
            ) : null}
          </View>
          {/* Paid date is set once, here — fix a mistake with Undo. */}
          {askDay !== null ? (
            <View className="mt-3 gap-2">
              <DatePicker label={t.paidOnLabel} value={askDay} onChange={v => setAskDay(v || askDay)} />
              <View className="flex-row justify-end gap-2">
                <PressableScale scaleTo={0.97} onPress={() => setAskDay(null)} className="px-3 py-2 rounded-xl">
                  <Text className="text-sm font-semibold text-muted">{full.common.buttons.cancel}</Text>
                </PressableScale>
                <PressableScale scaleTo={0.97} onPress={() => void setPaid(true, askDay)} disabled={busy} className="px-4 py-2 rounded-xl bg-primary">
                  <Text className="text-sm font-semibold text-white">{t.markPaid}</Text>
                </PressableScale>
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
