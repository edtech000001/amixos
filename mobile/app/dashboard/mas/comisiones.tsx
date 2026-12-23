// My commissions (migration 291) — mobile twin of web /dashboard/comisiones.
// Commission jobs from every business the user earns in, plus — for
// owners/admins — what their business owes. Lives in the Más stack.

import { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { markSectionVisitor } from '@/lib/sectionEntry';
import { Select } from '@amixos/shared/ui';
import { SkeletonList } from '@amixos/shared/ui/Skeleton';
import { DatePicker } from '@amixos/shared/ui/DatePicker';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { formatDateLong } from '@amixos/shared/lib/format';
import {
  fetchCommissionRows,
  setCommissionPaid,
  paidDateISO,
  commissionTotals,
  formatCommissionMoney,
  type CommissionRow,
  type CommissionStatus,
} from '@amixos/shared/lib/commissions';

const STATUS_COLORS = {
  waiting: { bg: '#E5E7EB', fg: '#4B5563' },
  owed: { bg: '#FEF3C7', fg: '#B45309' },
  paid: { bg: '#DCFCE7', fg: '#15803D' },
} as const;

export default function CommissionsScreen() {
  const router = useRouter();
  const supabase = createSupabaseClient();
  const { business, user } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.commissions;
  const [rows, setRows] = useState<CommissionRow[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [status, setStatus] = useState<CommissionStatus | 'all'>('all');
  const [company, setCompany] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  // Mark paid asks for the date first (today by default).
  const [ask, setAsk] = useState<{ jobId: string; day: string } | null>(null);

  const load = async () => {
    try { setRows(await fetchCommissionRows(supabase)); } catch { setRows([]); }
  };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  const inCompany = useMemo(() => (rows ?? []).filter(r => !company || r.business_id === company), [rows, company]);
  const totals = useMemo(() => commissionTotals(inCompany), [inCompany]);
  const companies = useMemo(() => commissionTotals(rows ?? []).byCompany, [rows]);
  const visible = inCompany.filter(r => status === 'all' || r.status === status);

  const setPaid = async (r: CommissionRow, paid: boolean, day?: string) => {
    setAsk(null);
    setBusyId(r.job_id);
    const err = await setCommissionPaid(supabase, r.job_id, paid, day);
    setBusyId(null);
    if (err) Alert.alert('', t.actionError);
    await load();
  };
  const togglePaid = (r: CommissionRow) => {
    if (r.status !== 'paid') { setAsk({ jobId: r.job_id, day: paidDateISO(null) }); return; }
    Alert.alert('', t.undoConfirm, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      { text: t.undoPaid, style: 'destructive', onPress: () => void setPaid(r, false) },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="flex-row items-center px-4 pt-2 pb-3 border-b border-border-soft">
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/dashboard/mas' as never))}
          hitSlop={12} className="p-2 -ml-2 rounded-lg active:bg-border-soft">
          <ChevronLeft size={22} color={c.ink} />
        </Pressable>
        <Text className="ml-2 flex-1 text-lg font-bold text-ink">{t.title}</Text>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-5 pb-32 gap-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <View className="flex-row gap-2.5">
          {([
            [t.totalsOwed, totals.owed, '#D97706'],
            [t.totalsWaiting, totals.waiting, c.ink],
            [t.totalsPaidYear, totals.paidThisYear, '#16A34A'],
          ] as const).map(([label, value, color]) => (
            <View key={label} className="flex-1 bg-card rounded-2xl border border-border-soft p-3">
              <Text className="text-[11px] font-semibold text-faint uppercase" numberOfLines={2}>{label}</Text>
              <Text className="text-base font-bold mt-1" style={{ color }} numberOfLines={1} adjustsFontSizeToFit>{formatCommissionMoney(value)}</Text>
            </View>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {(['all', 'owed', 'waiting', 'paid'] as const).map(s => {
            const on = status === s;
            return (
              <Pressable key={s} onPress={() => setStatus(s)}
                className="px-3.5 py-2 rounded-full border"
                style={{ backgroundColor: on ? c.primary : c.card, borderColor: on ? c.primary : c.border }}>
                <Text className="text-sm font-medium" style={{ color: on ? '#fff' : c.ink }}>
                  {s === 'all' ? t.filterAll : s === 'waiting' ? t.totalsWaiting : t[s]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {companies.length > 1 ? (
          <Select value={company} onValueChange={setCompany} placeholder={t.allCompanies}
            options={[{ value: '', label: t.allCompanies }, ...companies.map(co => ({ value: co.businessId, label: co.name }))]} />
        ) : null}

        {rows === null ? (
          <SkeletonList rows={4} />
        ) : visible.length === 0 ? (
          <View className="py-12 items-center">
            <Text className="text-sm font-semibold text-ink">{t.empty}</Text>
            {rows.length === 0 ? <Text className="text-xs text-faint mt-1 text-center">{t.emptyHint}</Text> : null}
          </View>
        ) : (
          <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
            {visible.map((r, i) => {
              const title = [r.job_number ? `#${r.job_number}` : null, r.job_title].filter(Boolean).join(' · ') || '—';
              const here = r.business_id === business?.id;
              const sc = STATUS_COLORS[r.status];
              const statusText = r.status === 'paid' && r.commission_paid_at
                ? t.paidOn.replace('{{date}}', formatDateLong(r.commission_paid_at, locale))
                : t[r.status];
              return (
                <Pressable key={r.job_id} disabled={!here}
                  onPress={() => { markSectionVisitor('trabajos'); router.push(`/dashboard/trabajos/${r.job_id}` as never); }}
                  className={`px-4 py-3.5 active:bg-surface ${i ? 'border-t border-border-soft' : ''}`}>
                  <View className="flex-row items-start gap-3">
                    <View className="flex-1 min-w-0">
                      <Text className="text-xs text-faint" numberOfLines={1}>
                        {[r.business_name, r.job_date ? formatDateLong(r.job_date, locale) : null, r.earner_id !== user?.id ? r.earner_name : null].filter(Boolean).join(' · ')}
                      </Text>
                      <Text className="text-sm font-semibold text-ink" numberOfLines={1}>{title}</Text>
                      {r.client_name ? <Text className="text-xs text-muted" numberOfLines={1}>{r.client_name}</Text> : null}
                    </View>
                    <Text className="text-sm font-bold text-ink">{formatCommissionMoney(r.amount)}</Text>
                  </View>
                  <View className="flex-row items-center justify-between mt-2">
                    <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: sc.bg }}>
                      <Text className="text-[11px] font-semibold" style={{ color: sc.fg }}>{statusText}</Text>
                    </View>
                    {ask?.jobId !== r.job_id && r.status !== 'waiting' ? (
                      <PressableScale key={r.status} scaleTo={0.97} onPress={() => togglePaid(r)} disabled={busyId === r.job_id}
                        className={r.status === 'paid' ? 'px-3 py-1.5 rounded-xl' : 'px-3 py-1.5 rounded-xl bg-primary'}>
                        <Text className={`text-xs font-semibold ${r.status === 'paid' ? 'text-muted' : 'text-white'}`}>
                          {r.status === 'paid' ? t.undoPaid : t.markPaid}
                        </Text>
                      </PressableScale>
                    ) : null}
                  </View>
                  {ask?.jobId === r.job_id ? (
                    <View className="mt-3 gap-2">
                      <DatePicker label={t.paidOnLabel} value={ask.day} onChange={v => setAsk({ jobId: r.job_id, day: v || ask.day })} />
                      <View className="flex-row justify-end gap-2">
                        <PressableScale scaleTo={0.97} onPress={() => setAsk(null)} className="px-3 py-1.5 rounded-xl">
                          <Text className="text-xs font-semibold text-muted">{full.common.buttons.cancel}</Text>
                        </PressableScale>
                        <PressableScale scaleTo={0.97} onPress={() => void setPaid(r, true, ask.day)} disabled={busyId === r.job_id} className="px-3 py-1.5 rounded-xl bg-primary">
                          <Text className="text-xs font-semibold text-white">{t.markPaid}</Text>
                        </PressableScale>
                      </View>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
