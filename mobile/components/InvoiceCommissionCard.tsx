// Total commission on an invoice's jobs (migration 291) — mobile twin of the
// web card. Only the earner and the business's owner/admins get rows back.

import { useEffect, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { DatePicker } from '@amixos/shared/ui/DatePicker';
import { formatDateLong } from '@amixos/shared/lib/format';
import { useLang } from '@/lib/i18n/LangProvider';
import {
  fetchInvoiceCommission,
  setCommissionPaid,
  paidDateISO,
  commissionTotals,
  formatCommissionMoney,
  type CommissionRow,
} from '@amixos/shared/lib/commissions';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function InvoiceCommissionCard({ supabase, businessId, invoiceId, refreshKey }: { supabase: any; businessId: string; invoiceId: string; refreshKey: string }) {
  const { t: full } = useLang();
  const t = full.dashboard.commissions;
  const [rows, setRows] = useState<CommissionRow[]>([]);
  const [busy, setBusy] = useState(false);
  // Mark all paid asks for the date first (today by default); null = not asking.
  const [askDay, setAskDay] = useState<string | null>(null);
  const { locale } = useLang();
  const load = () => fetchInvoiceCommission(supabase, businessId, invoiceId).then(setRows).catch(() => setRows([]));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, invoiceId, refreshKey]);
  if (!rows.length) return null;

  // One tap marks every Owed job on the invoice paid, whoever earns it.
  // Only Owed rows — Waiting ones aren't earned until the client pays.
  const owedRows = rows.filter(r => r.status === 'owed');
  const paidRows = rows.filter(r => r.status === 'paid');
  // paid: true + day = mark paid on that day; paid: false = undo.
  const setMany = async (list: CommissionRow[], paid: boolean, day?: string) => {
    setAskDay(null);
    setBusy(true);
    const errs = await Promise.all(list.map(r => setCommissionPaid(supabase, r.job_id, paid, day)));
    setBusy(false);
    if (errs.some(Boolean)) Alert.alert('', t.actionError);
    await load();
  };
  const markAllPaid = () => setAskDay(paidDateISO(null));
  const undoAll = () => Alert.alert('', t.undoAllConfirm, [
    { text: full.common.buttons.cancel, style: 'cancel' },
    { text: t.undoAll, style: 'destructive', onPress: () => void setMany(paidRows, false) },
  ]);

  const tot = commissionTotals(rows);
  const paid = tot.byCompany.reduce((s, c) => s + c.paid, 0);
  const total = tot.owed + tot.waiting + paid;
  const earners = Array.from(new Set(rows.map(r => r.earner_name).filter(Boolean))).join(', ');
  const parts = ([[t.totalsOwed, tot.owed], [t.totalsWaiting, tot.waiting], [t.paid, paid]] as const).filter(([, v]) => v > 0);

  return (
    <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 mb-4">
      <View className="flex-row items-baseline justify-between gap-3">
        <Text className="text-[11px] text-faint font-semibold uppercase tracking-wide">{t.itemLabel}</Text>
        <Text className="text-lg font-bold text-ink">{formatCommissionMoney(total)}</Text>
      </View>
      {earners ? <Text className="text-sm text-muted mt-1">{t.commissionTo}: {earners}</Text> : null}
      {parts.length > 1 || (parts.length === 1 && parts[0][0] !== t.paid) ? (
        <Text className="text-xs text-faint mt-1">{parts.map(([l, v]) => `${l} ${formatCommissionMoney(v)}`).join(' · ')}</Text>
      ) : null}
      {/* Set once when marked paid — fix a mistake with Undo paid. */}
      {paidRows.length ? (
        <Text className="text-xs font-semibold mt-1" style={{ color: '#16A34A' }}>
          {t.paidOn.replace('{{date}}', formatDateLong(paidRows[0].commission_paid_at ?? '', locale))}
        </Text>
      ) : null}
      {askDay !== null ? (
        <View className="mt-3 gap-2">
          <DatePicker label={t.paidOnLabel} value={askDay} onChange={v => setAskDay(v || askDay)} />
          <View className="flex-row justify-end gap-2">
            <PressableScale scaleTo={0.97} onPress={() => setAskDay(null)} className="px-3 py-2 rounded-xl">
              <Text className="text-sm font-semibold text-muted">{full.common.buttons.cancel}</Text>
            </PressableScale>
            <PressableScale scaleTo={0.97} onPress={() => void setMany(owedRows, true, askDay)} disabled={busy} className="px-4 py-2 rounded-xl bg-primary">
              <Text className="text-sm font-semibold text-white">{t.markAllPaid}</Text>
            </PressableScale>
          </View>
        </View>
      ) : owedRows.length || paidRows.length ? (
        <View className="flex-row justify-end gap-2 mt-3">
          {paidRows.length ? (
            <PressableScale scaleTo={0.97} onPress={undoAll} disabled={busy} className="px-3 py-2 rounded-xl">
              <Text className="text-sm font-semibold text-muted">{t.undoAll}</Text>
            </PressableScale>
          ) : null}
          {owedRows.length ? (
            <PressableScale scaleTo={0.97} onPress={markAllPaid} disabled={busy} className="px-4 py-2 rounded-xl bg-primary">
              <Text className="text-sm font-semibold text-white">{t.markAllPaid}</Text>
            </PressableScale>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
