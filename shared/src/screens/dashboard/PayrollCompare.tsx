// Payroll history → Compare: one worker (or everyone) by month / pay period /
// year with changes vs the previous row and last year — or up to 4 workers
// side by side, rows whose amounts don't match highlighted.
// Web twin: PayrollCompare.web.tsx (same data hook) — keep both in sync.

import { useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, Modal as RNModal } from 'react-native';
import { ChevronLeft, ChevronRight, ChevronDown, Check, Search } from 'lucide-react-native';
import { useLang } from '../../i18n';
import { useThemeColors } from '../../theme';
import { pctChange, amountsDiffer } from '../../lib/payrollCompare';
import { SHEET_BACKDROP } from '../../ui/sheetBackdrop';
import { useSheetSides } from '../../ui/useSheetSides';
import type { PayrollHistoryEntry } from './PayrollHistoryScreen';
import { usePayrollCompare, MAX_COMPARE_WORKERS, type CompareMode } from './usePayrollCompare';

// Built once: constructing an Intl.NumberFormat per call froze big histories.
const USD0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const fmt = (n: number) => USD0.format(n);
const fmtExact = (n: number) => USD.format(n);
const delta = (cur: number, prev: number) => {
  const p = pctChange(cur, prev);
  return p === null ? '—' : `${p >= 0 ? '▲' : '▼'} ${Math.abs(p).toFixed(0)}%`;
};
// Multi-worker table: fixed heights so the pinned label column lines up with the scrolled one.
const HEAD_H = 40;
const ROW_H = 58;
const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function PayrollCompare({ entries }: { entries: PayrollHistoryEntry[] }) {
  const { t: full } = useLang();
  const c = useThemeColors();
  const sheetSides = useSheetSides();
  const t = full.dashboard.reports.payroll.compare;
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<CompareMode>('month');
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const { workers, series, rows, value, prevKey, lastYearKey, yearTotal } = usePayrollCompare(entries, selected, mode, year, full.dashboard.dateLocale);
  const multi = series.length > 1;

  const [pickOpen, setPickOpen] = useState(false);
  const [q, setQ] = useState('');
  const shown = useMemo(() => workers.filter(w => !q.trim() || norm(w.name).includes(norm(q.trim()))), [workers, q]);
  const toggle = (id: string) => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : s.length >= MAX_COMPARE_WORKERS ? s : [...s, id]));
  const pickLabel = selected.length === 0 ? t.all
    : selected.length === 1 ? (workers.find(w => w.id === selected[0])?.name ?? '')
    : `${selected.length} ${t.workers}`;

  const max = Math.max(1, ...rows.map(r => value(0, r.key).gross));
  const yearCur = yearTotal(0, year);
  const yearPrev = yearTotal(0, year - 1);
  const modes: [CompareMode, string][] = [['month', t.monthly], ['period', t.byPeriod], ['year', t.yearly]];

  return (
    <ScrollView contentContainerClassName="px-5 py-4 pb-24">
      {/* Worker picker — several at once compares them side by side. */}
      <Pressable onPress={() => setPickOpen(true)} accessibilityRole="button"
        className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 mb-3">
        <Text className="text-sm font-semibold text-ink flex-1" numberOfLines={1}>{pickLabel}</Text>
        <ChevronDown size={18} color={c.muted} />
      </Pressable>

      <View className="flex-row gap-2 mb-3">
        {modes.map(([m, label]) => (
          <Pressable key={m} onPress={() => setMode(m)}
            className={`flex-1 py-2 rounded-xl border items-center ${mode === m ? 'bg-primary border-primary' : 'bg-card border-border'}`}>
            <Text className={`text-sm font-semibold ${mode === m ? 'text-white' : 'text-muted'}`}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {mode !== 'year' ? (
        <View className="flex-row items-center justify-between bg-card rounded-2xl border border-border-soft shadow-sm px-4 py-3 mb-3">
          <Pressable onPress={() => setYear(y => y - 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel={String(year - 1)}>
            <ChevronLeft size={20} color={c.muted} />
          </Pressable>
          {multi ? (
            <View className="items-center flex-1">
              <Text className="text-xs text-faint">{t.yearTotal} {year}</Text>
              <View className="flex-row flex-wrap justify-center gap-x-4 mt-0.5">
                {series.map((s, i) => (
                  <Text key={s.id ?? i} className="text-sm text-ink"><Text className="font-semibold">{s.name}</Text> {fmtExact(yearTotal(i, year))}</Text>
                ))}
              </View>
            </View>
          ) : (
            <View className="items-center">
              <Text className="text-xs text-faint">{t.yearTotal} {year}</Text>
              <Text className="text-xl font-bold text-primary tabular-nums">{fmt(yearCur)}</Text>
              <Text className="text-xs text-muted">{delta(yearCur, yearPrev)} {t.vsPrevYear} ({fmt(yearPrev)})</Text>
            </View>
          )}
          <Pressable onPress={() => setYear(y => Math.min(thisYear, y + 1))} disabled={year >= thisYear} hitSlop={10}
            accessibilityRole="button" accessibilityLabel={String(year + 1)} style={{ opacity: year >= thisYear ? 0.3 : 1 }}>
            <ChevronRight size={20} color={c.muted} />
          </Pressable>
        </View>
      ) : null}

      {rows.length === 0 ? (
        <Text className="text-sm text-faint text-center py-12">{t.empty}</Text>
      ) : multi ? (
        // Side by side: a column per worker + the gap between the highest and lowest.
        // The row-label column is pinned; only the worker columns scroll sideways.
        // Fixed row heights keep the two halves aligned.
        <View>
          <View className="flex-row bg-card rounded-2xl border border-border-soft shadow-sm overflow-hidden">
            <View style={{ width: 118 }} className="border-r border-border-soft">
              <View className="justify-center px-3 border-b border-border-soft" style={{ height: HEAD_H }}>
                <Text className="text-xs font-semibold text-faint" numberOfLines={1}>{mode === 'month' ? t.monthly : mode === 'period' ? t.byPeriod : t.yearly}</Text>
              </View>
              {rows.map((r, ri) => {
                const off = amountsDiffer(series.map((_, i) => value(i, r.key).gross));
                return (
                  <View key={r.key} className={`justify-center px-3 ${ri < rows.length - 1 ? 'border-b border-border-soft' : ''}`}
                    style={[{ height: ROW_H }, off ? { backgroundColor: 'rgba(245,158,11,0.12)' } : null]}>
                    <Text className="text-sm font-semibold text-ink capitalize" numberOfLines={1}>{r.label}</Text>
                    {off ? <Text className="text-[11px] font-semibold text-amber-600">{t.mismatch}</Text> : null}
                  </View>
                );
              })}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
              <View>
                <View className="flex-row items-center pr-4 border-b border-border-soft" style={{ height: HEAD_H }}>
                  {series.map((s, i) => (
                    <Text key={s.id ?? i} className="text-xs font-semibold text-faint text-right" style={{ width: 110 }} numberOfLines={1}>{s.name}</Text>
                  ))}
                  <Text className="text-xs font-semibold text-faint text-right" style={{ width: 100 }}>{t.difference}</Text>
                </View>
                {rows.map((r, ri) => {
                  const amounts = series.map((_, i) => value(i, r.key).gross);
                  const off = amountsDiffer(amounts);
                  return (
                    <View key={r.key} className={`flex-row items-center pr-4 ${ri < rows.length - 1 ? 'border-b border-border-soft' : ''}`}
                      style={[{ height: ROW_H }, off ? { backgroundColor: 'rgba(245,158,11,0.12)' } : null]}>
                      {amounts.map((a, i) => {
                        const d = delta(a, value(i, prevKey(r.key)).gross);
                        return (
                          <View key={i} style={{ width: 110 }}>
                            <Text className="text-sm font-bold text-ink text-right tabular-nums">{fmtExact(a)}</Text>
                            {d !== '—' ? <Text className="text-[11px] text-faint text-right tabular-nums">{d}</Text> : null}
                          </View>
                        );
                      })}
                      <Text className={`text-sm font-semibold text-right tabular-nums ${off ? 'text-amber-600' : 'text-faint'}`} style={{ width: 100 }}>
                        {off ? fmtExact(Math.max(...amounts) - Math.min(...amounts)) : '—'}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>
          <Text className="text-[11px] text-faint mt-2 ml-1">▲▼ {mode === 'period' ? t.vsPrevPeriod : mode === 'year' ? t.vsPrevYear : t.vsPrevMonth} · {t.difference}: {t.diffHint}</Text>
        </View>
      ) : (
        <View className="bg-card rounded-2xl border border-border-soft shadow-sm overflow-hidden">
          {rows.map((r, i) => {
            const cur = value(0, r.key);
            const ly = lastYearKey(r.key);
            return (
              <View key={r.key} className={`px-4 py-3 ${i < rows.length - 1 ? 'border-b border-border-soft' : ''}`}>
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-ink capitalize">{r.label}</Text>
                  <Text className="text-sm font-bold text-ink tabular-nums">{fmt(cur.gross)}</Text>
                </View>
                <View className="h-1.5 rounded-full bg-surface mt-1.5 overflow-hidden">
                  <View className="h-full rounded-full bg-primary" style={{ width: `${(cur.gross / max) * 100}%` }} />
                </View>
                <Text className="text-xs text-faint mt-1.5">
                  {Math.round(cur.hours * 100) / 100} h
                  {mode !== 'year' ? ` · ${delta(cur.gross, value(0, prevKey(r.key)).gross)} ${mode === 'period' ? t.vsPrevPeriod : t.vsPrevMonth}` : ''}
                  {mode === 'year' ? ` · ${delta(cur.gross, value(0, prevKey(r.key)).gross)} ${t.vsPrevYear}` : ''}
                  {ly ? ` · ${delta(cur.gross, value(0, ly).gross)} ${t.vsPrevYear} (${fmt(value(0, ly).gross)})` : ''}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Multi-pick sheet: backdrop first, card as a plain sibling (CLAUDE.md sheet rule). */}
      <RNModal visible={pickOpen} transparent animationType="fade" onRequestClose={() => setPickOpen(false)}>
        <View className="flex-1 justify-end">
          <Pressable onPress={() => setPickOpen(false)} style={SHEET_BACKDROP} />
          <View className="bg-card rounded-t-3xl pt-3 pb-8 h-[75%]" style={sheetSides}>
            <View className="items-center mb-3"><View className="w-10 h-1 bg-border rounded-full" /></View>
            <View className="flex-row items-center justify-between px-5 mb-1">
              <Text className="text-lg font-bold text-ink">{t.workers.charAt(0).toUpperCase() + t.workers.slice(1)}</Text>
              <Pressable onPress={() => setPickOpen(false)} hitSlop={10} accessibilityRole="button">
                <Text className="text-sm font-semibold text-primary">{t.done}</Text>
              </Pressable>
            </View>
            <Text className="text-xs text-faint px-5 mb-3">{t.maxWorkers.replace('{{n}}', String(MAX_COMPARE_WORKERS))}</Text>
            <View className="mx-5 mb-2 flex-row items-center rounded-2xl border border-border bg-surface px-3.5">
              <Search size={16} color={c.faint} />
              <TextInput value={q} onChangeText={setQ} placeholder={t.searchWorker} placeholderTextColor={c.faint}
                autoCorrect={false} className="flex-1 px-2.5 py-2.5 text-ink" style={{ fontSize: 15 }} />
            </View>
            <ScrollView contentContainerClassName="px-3 pb-6" keyboardShouldPersistTaps="handled">
              <Pressable onPress={() => setSelected([])}
                className={`flex-row items-center justify-between px-3 py-3 rounded-xl ${selected.length === 0 ? 'bg-primary/10' : 'active:bg-surface'}`}>
                <Text className={`text-[15px] ${selected.length === 0 ? 'font-bold text-primary' : 'text-ink'}`}>{t.all}</Text>
                {selected.length === 0 ? <Check size={18} color={c.primary} /> : null}
              </Pressable>
              {shown.length === 0 ? <Text className="text-sm text-faint px-3 py-3">{t.noMatch}</Text> : shown.map(w => {
                const on = selected.includes(w.id);
                const full4 = !on && selected.length >= MAX_COMPARE_WORKERS;
                return (
                  <Pressable key={w.id} onPress={() => toggle(w.id)} disabled={full4} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: full4 }}
                    className="flex-row items-center gap-3 px-3 py-3 rounded-xl active:bg-surface" style={full4 ? { opacity: 0.4 } : undefined}>
                    <View className={`w-5 h-5 rounded-md border items-center justify-center ${on ? 'bg-primary border-primary' : 'border-border'}`}>
                      {on ? <Check size={13} color="#fff" /> : null}
                    </View>
                    <Text className={`text-[15px] flex-1 ${on ? 'font-semibold text-ink' : 'text-ink'}`}>{w.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </RNModal>
    </ScrollView>
  );
}
