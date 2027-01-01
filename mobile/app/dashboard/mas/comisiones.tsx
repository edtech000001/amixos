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
import { PaidDateSheet } from '@/components/PaidDateSheet';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { formatDateLong } from '@amixos/shared/lib/format';
import {
  fetchCommissionRows,
  setCommissionPaid,
  paidDateISO,
  commissionTotals,
  commissionYear,
  commissionYears,
  groupCommissionsByInvoice,
  fetchInvoiceNumbers,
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
  // Mark paid asks for the date first (today by default) — one job, or every
  // owed job on an invoice.
  const [ask, setAsk] = useState<{ jobIds: string[]; amount: number } | null>(null);
  const [view, setView] = useState<'job' | 'invoice'>('job');
  const [invNums, setInvNums] = useState<Record<string, string>>({});

  const load = async () => {
    try { setRows(await fetchCommissionRows(supabase)); } catch { setRows([]); }
  };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  // Year filter: a paid commission counts in the year it was paid, others in their job's year.
  const [year, setYear] = useState<number | 'all'>(() => new Date().getFullYear());
  const years = useMemo(() => commissionYears(rows ?? []), [rows]);
  const inCompany = useMemo(() => (rows ?? []).filter(r => (!company || r.business_id === company) && (year === 'all' || commissionYear(r) === year)), [rows, company, year]);
  const totals = useMemo(() => commissionTotals(inCompany), [inCompany]);
  const paidTotal = useMemo(() => Math.round(totals.byCompany.reduce((n, co) => n + co.paid, 0) * 100) / 100, [totals]);
  const companies = useMemo(() => commissionTotals(rows ?? []).byCompany, [rows]);
  const visible = inCompany.filter(r => status === 'all' || r.status === status);
  const groups = useMemo(() => (view === 'invoice' ? groupCommissionsByInvoice(visible) : []), [view, visible]);
  useEffect(() => {
    if (view !== 'invoice') return;
    const ids = Array.from(new Set((rows ?? []).map(r => r.invoice_id).filter((x): x is string => !!x && !invNums[x])));
    if (ids.length) void fetchInvoiceNumbers(supabase, ids).then(m => setInvNums(prev => ({ ...prev, ...m })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, rows]);

  const setPaid = async (jobIds: string[], paid: boolean, day?: string) => {
    setAsk(null);
    setBusyId(jobIds[0] ?? null);
    const errs = await Promise.all(jobIds.map(id => setCommissionPaid(supabase, id, paid, day)));
    setBusyId(null);
    if (errs.some(Boolean)) Alert.alert('', t.actionError);
    await load();
  };
  const togglePaid = (r: CommissionRow) => {
    if (r.status !== 'paid') { setAsk({ jobIds: [r.job_id], amount: r.amount }); return; }
    Alert.alert('', t.undoConfirm, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      { text: t.undoPaid, style: 'destructive', onPress: () => void setPaid([r.job_id], false) },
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
        {/* 2×2: owed, waiting, the potential total (owed + waiting), paid this year. */}
        <View className="flex-row flex-wrap" style={{ marginHorizontal: -5, rowGap: 10 }}>
          {([
            [t.totalsOwed, totals.owed, '#D97706'],
            [t.totalsWaiting, totals.waiting, c.ink],
            [t.totalsUnpaid, Math.round((totals.owed + totals.waiting) * 100) / 100, c.primary],
            [year === 'all' ? t.totalsPaidAll : `${t.totalsPaidIn} ${year}`, paidTotal, '#16A34A'],
          ] as const).map(([label, value, color]) => (
            <View key={label} style={{ width: '50%', paddingHorizontal: 5 }}>
            <View className="bg-card rounded-2xl border border-border-soft p-3">
              <Text className="text-[11px] font-semibold text-faint uppercase" numberOfLines={2}>{label}</Text>
              <Text className="text-base font-bold mt-1" style={{ color }} numberOfLines={1} adjustsFontSizeToFit>{formatCommissionMoney(value)}</Text>
            </View>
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
        {/* By job / By invoice — highlight via style, not swapped classNames. */}
        <View className="flex-row items-center gap-3">
        <View className="flex-row rounded-xl border border-border overflow-hidden self-start">
          {(['job', 'invoice'] as const).map(v => (
            <Pressable key={v} onPress={() => setView(v)} className="px-4 py-2"
              style={{ backgroundColor: view === v ? c.primary : c.card }}>
              <Text className="text-sm font-medium" style={{ color: view === v ? '#fff' : c.muted }}>
                {v === 'job' ? t.viewByJob : t.viewByInvoice}
              </Text>
            </Pressable>
          ))}
        </View>
          {/* Year filter — down here with the other filters, in thumb reach. */}
          <View className="flex-1">
            <Select value={String(year)} onValueChange={v => setYear(v === 'all' ? 'all' : Number(v))} placeholder={t.allTime}
              options={[{ value: 'all', label: t.allTime }, ...years.map(y => ({ value: String(y), label: String(y) }))]} />
          </View>
        </View>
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
        ) : view === 'invoice' ? (
          <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
            {groups.map((g, i) => {
              // Owed AND waiting — commission can be paid ahead of the client.
          const owedIds = g.rows.filter(r => r.status !== 'paid').map(r => r.job_id);
              const title = g.invoiceId ? (invNums[g.invoiceId] ?? '…') : t.notInvoiced;
              const here = g.businessId === business?.id && !!g.invoiceId;
              const split = ([[t.totalsOwed, g.owed], [t.totalsWaiting, g.waiting], [t.paid, g.paid]] as const)
                .filter(([, v]) => v > 0).map(([l, v]) => `${l} ${formatCommissionMoney(v)}`).join(' · ');
              return (
                <Pressable key={g.key} disabled={!here}
                  onPress={() => { markSectionVisitor('facturas'); router.push(`/dashboard/facturas/${g.invoiceId}` as never); }}
                  className={`px-4 py-3.5 active:bg-surface ${i ? 'border-t border-border-soft' : ''}`}>
                  <View className="flex-row items-start gap-3">
                    <View className="flex-1 min-w-0">
                      <Text className="text-xs text-faint" numberOfLines={1}>
                        {[g.businessName, g.date ? formatDateLong(g.date, locale) : null, (g.rows.length === 1 ? t.jobsCountOne : t.jobsCount.replace('{{n}}', String(g.rows.length)))].filter(Boolean).join(' · ')}
                      </Text>
                      <Text className="text-sm font-semibold text-ink" numberOfLines={1}>{title}</Text>
                      {g.clients ? <Text className="text-xs text-muted" numberOfLines={1}>{g.clients}</Text> : null}
                    </View>
                    <Text className="text-sm font-bold text-ink">{formatCommissionMoney(g.total)}</Text>
                  </View>
                  <View className="flex-row items-center justify-between mt-2 gap-2">
                    <Text className="text-xs text-faint flex-1" numberOfLines={2}>{split}</Text>
                    {owedIds.length ? (
                      <PressableScale scaleTo={0.97} onPress={() => setAsk({ jobIds: owedIds, amount: Math.round((g.owed + g.waiting) * 100) / 100 })} disabled={busyId !== null}
                        className="px-3 py-1.5 rounded-xl bg-primary">
                        <Text className="text-xs font-semibold text-white">{owedIds.length > 1 ? t.markAllPaid : t.markPaid}</Text>
                      </PressableScale>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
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
                    <PressableScale key={r.status} scaleTo={0.97} onPress={() => togglePaid(r)} disabled={busyId === r.job_id}
                      className={r.status === 'paid' ? 'px-3 py-1.5 rounded-xl' : 'px-3 py-1.5 rounded-xl bg-primary'}>
                      <Text className={`text-xs font-semibold ${r.status === 'paid' ? 'text-muted' : 'text-white'}`}>
                        {r.status === 'paid' ? t.undoPaid : t.markPaid}
                      </Text>
                    </PressableScale>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
      <PaidDateSheet open={!!ask} amount={ask?.amount ?? 0} saveLabel={(ask?.jobIds.length ?? 0) > 1 ? t.markAllPaid : t.markPaid}
        onClose={() => setAsk(null)}
        onSave={day => { if (ask) void setPaid(ask.jobIds, true, day); }} />
    </SafeAreaView>
  );
}
