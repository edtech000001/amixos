'use client';

// Payroll history → Compare (web twin of PayrollCompare.tsx — same data hook,
// keep both in sync): one worker by month / pay period / year, or up to 4
// side by side with mismatched rows highlighted.

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, Search, Check } from 'lucide-react';
import { useLang } from '../../i18n';
import { pctChange, amountsDiffer } from '../../lib/payrollCompare';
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
const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function PayrollCompare({ entries }: { entries: PayrollHistoryEntry[] }) {
  const { t: full } = useLang();
  const t = full.dashboard.reports.payroll.compare;
  const p = full.dashboard.reports.payroll;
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
  const close = () => { setPickOpen(false); setQ(''); };
  const pickLabel = selected.length === 0 ? t.all : selected.map(id => workers.find(w => w.id === id)?.name ?? '').join(', ');

  const max = Math.max(1, ...rows.map(r => value(0, r.key).gross));
  const yearCur = yearTotal(0, year);
  const yearPrev = yearTotal(0, year - 1);
  const modes: [CompareMode, string][] = [['month', t.monthly], ['period', t.byPeriod], ['year', t.yearly]];
  const rowHead = mode === 'month' ? t.monthly : mode === 'period' ? t.byPeriod : t.yearly;

  return (
    <div>
      <div className="relative mb-3 w-full max-w-md">
        <button type="button" onClick={() => setPickOpen(o => !o)} aria-expanded={pickOpen}
          className={`w-full flex items-center justify-between rounded-2xl border bg-card px-4 py-2.5 text-sm font-semibold text-ink shadow-sm hover:bg-surface ${pickOpen ? 'relative z-20 border-primary ring-2 ring-primary' : 'border-border'}`}>
          <span className="truncate">{pickLabel}</span>
          <ChevronDown size={16} className="text-muted shrink-0" />
        </button>
        {pickOpen ? (
          <>
            <div className="fixed inset-0 z-10 bg-black/30" onClick={close} />
            <div className="absolute left-0 right-0 top-full mt-2 z-20 bg-card rounded-2xl border border-border-soft shadow-lg p-2">
              <div className="relative mb-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
                <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={t.searchWorker}
                  onKeyDown={e => { if (e.key === 'Enter' && shown[0]) toggle(shown[0].id); if (e.key === 'Escape') close(); }}
                  className="w-full rounded-xl border border-border bg-surface pl-9 pr-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <p className="text-[11px] text-faint px-3 py-1">{t.maxWorkers.replace('{{n}}', String(MAX_COMPARE_WORKERS))}</p>
              <div className="max-h-72 overflow-y-auto" role="listbox" aria-multiselectable>
                <button type="button" role="option" aria-selected={selected.length === 0} onClick={() => setSelected([])}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-left hover:bg-surface ${selected.length === 0 ? 'text-primary font-semibold' : 'text-ink'}`}>
                  <span>{t.all}</span>
                  {selected.length === 0 ? <Check size={15} /> : null}
                </button>
                {shown.length === 0 ? <p className="text-sm text-faint px-3 py-3">{t.noMatch}</p> : shown.map(w => {
                  const on = selected.includes(w.id);
                  const full4 = !on && selected.length >= MAX_COMPARE_WORKERS;
                  return (
                    <button key={w.id} type="button" role="option" aria-selected={on} disabled={full4} onClick={() => toggle(w.id)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left text-ink hover:bg-surface disabled:opacity-40 disabled:hover:bg-transparent">
                      <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${on ? 'bg-primary border-primary' : 'border-border'}`}>
                        {on ? <Check size={11} className="text-white" /> : null}
                      </span>
                      <span className={`truncate ${on ? 'font-semibold' : ''}`}>{w.name}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-end pt-1">
                <button type="button" onClick={close} className="px-3 py-1.5 rounded-lg text-sm font-semibold text-primary hover:bg-primary/10">{t.done}</button>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="inline-flex rounded-xl border border-border bg-card p-0.5">
          {modes.map(([m, label]) => (
            <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold ${mode === m ? 'bg-primary text-white' : 'text-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>
        {mode !== 'year' ? (
          <>
            {/* Year stepper — same height as the mode tabs. */}
            <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5">
              <button type="button" onClick={() => setYear(y => y - 1)} aria-label={String(year - 1)} className="p-1.5 rounded-lg hover:bg-surface text-muted">
                <ChevronLeft size={16} />
              </button>
              <span className="px-2 text-sm font-semibold text-ink tabular-nums">{year}</span>
              <button type="button" onClick={() => setYear(y => Math.min(thisYear, y + 1))} disabled={year >= thisYear} aria-label={String(year + 1)}
                className="p-1.5 rounded-lg hover:bg-surface text-muted disabled:opacity-30">
                <ChevronRight size={16} />
              </button>
            </div>
            {/* Year total — one line, pushed right. */}
            <div className="ml-auto flex items-baseline gap-x-3 gap-y-1 flex-wrap justify-end text-right">
              <span className="text-xs text-faint">{t.yearTotal} {year}</span>
              {multi ? series.map((s, i) => (
                <span key={s.id ?? i} className="text-sm text-ink"><span className="font-semibold">{s.name}</span> <span className="tabular-nums">{fmtExact(yearTotal(i, year))}</span></span>
              )) : (
                <>
                  <span className="text-lg font-bold text-primary tabular-nums">{fmt(yearCur)}</span>
                  <span className="text-xs text-muted">{delta(yearCur, yearPrev)} {t.vsPrevYear} ({fmt(yearPrev)})</span>
                </>
              )}
            </div>
          </>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-faint text-center py-12">{t.empty}</p>
      ) : multi ? (
        <div className="bg-card rounded-2xl border border-border-soft shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-faint border-b border-border-soft">
                <th className="px-4 py-2.5 font-semibold sticky left-0 z-[1] bg-card">{rowHead}</th>
                {series.map((s, i) => <th key={s.id ?? i} className="px-4 py-2.5 font-semibold text-right whitespace-nowrap">{s.name}</th>)}
                <th className="px-4 py-2.5 font-semibold text-right">{t.difference}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const amounts = series.map((_, i) => value(i, r.key).gross);
                const off = amountsDiffer(amounts);
                return (
                  <tr key={r.key} className={`border-b border-border-soft last:border-0 ${off ? 'bg-amber-500/10' : ''}`}>
                    {/* Pinned while the worker columns scroll; the tint is a gradient layer so the opaque cell keeps it. */}
                    <td className="px-4 py-2.5 min-w-[150px] sticky left-0 z-[1] bg-card"
                      style={off ? { backgroundImage: 'linear-gradient(rgba(245,158,11,0.1), rgba(245,158,11,0.1))' } : undefined}>
                      <p className="font-semibold text-ink capitalize">{r.label}</p>
                      {off ? <p className="text-[11px] font-semibold text-amber-600">{t.mismatch}</p> : null}
                    </td>
                    {amounts.map((a, i) => {
                      const d = delta(a, value(i, prevKey(r.key)).gross);
                      return (
                        <td key={i} className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">
                          <p className="font-bold text-ink">{fmtExact(a)}</p>
                          {d !== '—' ? <p className="text-[11px] text-faint">{d}</p> : null}
                        </td>
                      );
                    })}
                    <td className={`px-4 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap ${off ? 'text-amber-600' : 'text-faint'}`}>
                      {off ? fmtExact(Math.max(...amounts) - Math.min(...amounts)) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[11px] text-faint px-4 py-2 border-t border-border-soft sticky left-0">▲▼ {mode === 'period' ? t.vsPrevPeriod : mode === 'year' ? t.vsPrevYear : t.vsPrevMonth} · {t.difference}: {t.diffHint}</p>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border-soft shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-faint border-b border-border-soft">
                <th className="px-4 py-2.5 font-semibold">{rowHead}</th>
                <th className="px-4 py-2.5 font-semibold text-right">{p.historyTotalLabel}</th>
                <th className="px-4 py-2.5 font-semibold text-right">{p.totalHours}</th>
                <th className="px-4 py-2.5 font-semibold text-right">{mode === 'period' ? t.vsPrevPeriod : mode === 'year' ? t.vsPrevYear : t.vsPrevMonth}</th>
                {mode === 'month' ? <th className="px-4 py-2.5 font-semibold text-right">{t.vsPrevYear}</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const cur = value(0, r.key);
                const ly = lastYearKey(r.key);
                return (
                  <tr key={r.key} className="border-b border-border-soft last:border-0">
                    <td className="px-4 py-2.5 min-w-[160px]">
                      <p className="font-semibold text-ink capitalize">{r.label}</p>
                      <div className="h-1.5 rounded-full bg-surface mt-1 overflow-hidden">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(cur.gross / max) * 100}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-ink tabular-nums">{fmt(cur.gross)}</td>
                    <td className="px-4 py-2.5 text-right text-muted tabular-nums">{Math.round(cur.hours * 100) / 100}</td>
                    <td className="px-4 py-2.5 text-right text-muted tabular-nums">{delta(cur.gross, value(0, prevKey(r.key)).gross)}</td>
                    {ly ? (
                      <td className="px-4 py-2.5 text-right text-muted tabular-nums">
                        {delta(cur.gross, value(0, ly).gross)} <span className="text-faint">({fmt(value(0, ly).gross)})</span>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
