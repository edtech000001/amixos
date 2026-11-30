// Data for Payment history → Compare (PayrollCompare.tsx / .web.tsx share it):
// rows by month / pay period / year, one series per picked worker (or one
// "everyone" series), with previous-row and same-row-last-year lookups.

import { useMemo } from 'react';
import { payrollByMonth, periodKeys, payrollWorkers, type PayTotals } from '../../lib/payrollCompare';
import type { PayrollHistoryEntry } from './PayrollHistoryScreen';

export type CompareMode = 'month' | 'period' | 'year';
export const MAX_COMPARE_WORKERS = 4;
const ZERO: PayTotals = { gross: 0, hours: 0, count: 0 };

export function usePayrollCompare(entries: PayrollHistoryEntry[], selected: string[], mode: CompareMode, year: number, dateLocale: string) {
  const workers = useMemo(() => payrollWorkers(entries), [entries]);
  const nowKey = new Date().toISOString().slice(0, 7);

  // One series per picked worker; none picked = everyone summed.
  const series = useMemo(() => {
    const ids: (string | null)[] = selected.length ? selected : [null];
    return ids.map(id => {
      const month = payrollByMonth(entries, id, 'month');
      const period = payrollByMonth(entries, id, 'period');
      const yearMap = new Map<string, PayTotals>();
      month.forEach((t, k) => {
        const y = k.slice(0, 4);
        const s = yearMap.get(y) ?? { ...ZERO };
        s.gross += t.gross; s.hours += t.hours; s.count += t.count;
        yearMap.set(y, s);
      });
      return { id, name: workers.find(w => w.id === id)?.name ?? '', month, period, year: yearMap };
    });
  }, [entries, selected, workers]);

  const scoped = useMemo(
    () => (selected.length ? entries.filter(e => e.employeeId && selected.includes(e.employeeId)) : entries),
    [entries, selected],
  );
  // Every period start with a check (all years), newest first — for "previous period".
  const allPeriods = useMemo(
    () => Array.from(new Set(scoped.map(e => e.periodStart.slice(0, 10)))).sort((a, b) => b.localeCompare(a)),
    [scoped],
  );

  const fmtDay = (d: string, withYear = false) => new Date(`${d}T00:00:00`).toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) });
  const rows: { key: string; label: string }[] = useMemo(() => {
    if (mode === 'year') {
      const ys = new Set<string>();
      series.forEach(s => s.year.forEach((_, k) => ys.add(k)));
      return Array.from(ys).sort((a, b) => b.localeCompare(a)).map(k => ({ key: k, label: k }));
    }
    if (mode === 'period') {
      return periodKeys(scoped, year).map(p => ({ key: p.start, label: `${fmtDay(p.start)} – ${fmtDay(p.end)}` }));
    }
    return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
      .filter(k => k <= nowKey).reverse()
      .map(k => ({ key: k, label: new Date(`${k}-01T00:00:00`).toLocaleDateString(dateLocale, { month: 'long' }) }));
  }, [mode, year, series, scoped, dateLocale, nowKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const mapOf = (i: number) => (mode === 'year' ? series[i].year : mode === 'period' ? series[i].period : series[i].month);
  const value = (i: number, key: string | null) => (key ? mapOf(i).get(key) ?? ZERO : ZERO);
  /** The row before `key` (previous month / period / year), or null. */
  const prevKey = (key: string): string | null => {
    if (mode === 'year') return String(Number(key) - 1);
    if (mode === 'period') { const i = allPeriods.indexOf(key); return i >= 0 ? allPeriods[i + 1] ?? null : null; }
    const [y, m] = key.split('-').map(Number);
    return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
  };
  /** Same month last year (month mode only). */
  const lastYearKey = (key: string): string | null => (mode === 'month' ? `${Number(key.slice(0, 4)) - 1}${key.slice(4)}` : null);
  /** Year totals per series (month / period modes). */
  const yearTotal = (i: number, y: number) => series[i].year.get(String(y))?.gross ?? 0;

  return { workers, series, rows, value, prevKey, lastYearKey, yearTotal };
}
