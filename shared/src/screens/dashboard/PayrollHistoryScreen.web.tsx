'use client';

// Payment history — its own page (grew out of the Payroll modal): every saved
// payroll check, grouped by pay period, newest first. These are the PERMANENT
// records (immune to job edits/deletes) — the page is the audit trail and the
// landing spot for future features (filters, export, per-worker view…).

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Search, X, Check, Trash2, Calendar, Wrench, Truck, Clock, ChevronDown, RefreshCw } from 'lucide-react';
import { useLang } from '../../i18n';
import { SkeletonList, SkeletonCard } from '../../ui/Skeleton';
import { FilteredEmpty } from '../../ui/FilteredEmpty';
import { usePersistedSearch } from '../../lib/usePersistedSearch';
import { confirm } from '../../ui/confirmBus';
import { buildHistoryRangePresets, buildPayPeriodOptions, type PayPeriodOption } from '../../lib/dateRangePresets';
import type { PayrollBreakdown } from '../../lib/payroll';
import { Tooltip } from '../../ui/Tooltip';
import { PayrollCompare } from './PayrollCompare';

export interface PayrollHistoryEntry {
  id: string;
  employeeId: string | null;
  periodStart: string;
  periodEnd: string;
  name: string;
  hours: number;
  driverHours: number;
  bonus: number | null;
  grossPay: number;
  method: string;
  checkNumber: string | null;
  paidAt: string | null;
  /** Formula job-field counts this check paid for (label → number). */
  components?: Record<string, number> | null;
  /** Pay-time hours-breakdown snapshot (136). Null on old records/imports. */
  breakdown?: PayrollBreakdown | null;
  /** Taken out of / added to this check (migration 277); grossPay stays the
   *  full pay for the period. Check amount = grossPay - deducted + added. */
  deducted?: number;
  added?: number;
  adjustNote?: string | null;
  /** Voided check (migration 285): shown dimmed, never counted in totals. */
  voidedAt?: string | null;
}

export interface PayrollHistoryScreenProps {
  loading: boolean;
  entries: PayrollHistoryEntry[];
  onBack: () => void;
  /** Bulk delete (admin) — the page reloads entries afterwards. */
  onDeleteEntries?: (ids: string[]) => void | Promise<void>;
  /** Business payroll settings — enables the this/last pay-period presets. */
  payPeriod?: { frequency: unknown; anchorDate: unknown; customDays?: unknown };
  /** Loads the hours breakdown (jobs/timesheets of the record's period) for
   *  the in-place detail modal — same content as the live Payroll view. */
  onLoadBreakdown?: (entry: PayrollHistoryEntry) => Promise<PayrollBreakdown | null>;
  /** Opens a job from the breakdown's job list. */
  onJobPress?: (jobId: string) => void;
  /** Re-reads the records in place — Compare keeps its picked workers (it stays mounted). */
  onRefresh?: () => void;
  refreshing?: boolean;
}

// Built once: constructing an Intl.NumberFormat per row froze big histories.
const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
function fmt(n: number) {
  return USD.format(n);
}

export function PayrollHistoryScreen({ loading, entries, onBack, onDeleteEntries, payPeriod, onLoadBreakdown, onJobPress, onRefresh, refreshing }: PayrollHistoryScreenProps) {
  const { t: full } = useLang();
  const t = full.dashboard.reports.payroll;
  const dateLocale = full.dashboard.dateLocale;
  // One formatter + a per-date cache — the list formats the same few dates
  // hundreds of times per render.
  const fmtDay = useMemo(() => {
    const f = new Intl.DateTimeFormat(dateLocale, { month: 'short', day: 'numeric', year: 'numeric' });
    const cache = new Map<string, string>();
    return (d: string) => {
      const k = d.slice(0, 10);
      let v = cache.get(k);
      if (v === undefined) { v = f.format(new Date(`${k}T00:00:00`)); cache.set(k, v); }
      return v;
    };
  }, [dateLocale]);
  const methodLabel: Record<string, string> = {
    cash: t.methodCash,
    check: t.methodCheck,
    wire: t.methodWire,
  };
  const fullDate = full.dashboard.jobs.dateFilter; // reuse the jobs date-filter labels
  const tSel = full.dashboard.jobs.batchInvoice; // reuse the jobs selection-bar labels
  const componentsText = (c: Record<string, number> | null | undefined) =>
    c ? Object.entries(c).filter(([, v]) => v).map(([l, v]) => `${v} × ${l}`).join(' · ') : '';

  // Search + date-range filter. Range matches by PERIOD OVERLAP so a period
  // straddling the boundary still counts.
  const [search, setSearch] = usePersistedSearch('search.payrollHistory');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dateOpen, setDateOpen] = useState(false);
  // Row-hiding filters (search + a user-picked range) — drives the
  // FilteredEmpty "clear filters" prompt.
  const narrowed = search.trim() !== '' || !!dateFrom || !!dateTo;
  const clearNarrowing = () => { setSearch(''); setDateFrom(''); setDateTo(''); };
  const dateActive = !!(dateFrom || dateTo);
  // Flag a year other than this one beside From / To — a preset (e.g. Last
  // year) leaves the date on that year, so a custom day is easily picked there.
  const otherYear = (d: string) => !!d && d.slice(0, 4) !== String(new Date().getFullYear());
  // Recomputed per render so a tab left open past midnight stays correct.
  const presets = buildHistoryRangePresets(t.historyPresets, payPeriod);
  const [periodListOpen, setPeriodListOpen] = useState(false);
  // Pay-period picker inside the date filter: every period back ~13 months, by month.
  const periodGroups = buildPayPeriodOptions(payPeriod, dateLocale).reduce<{ group: string; items: PayPeriodOption[] }[]>((acc, o) => {
    if (acc[acc.length - 1]?.group === o.group) acc[acc.length - 1].items.push(o); else acc.push({ group: o.group, items: [o] });
    return acc;
  }, []);
  const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtered = useMemo(() => {
    const q = norm(search.trim());
    return entries.filter(h => {
      if (dateFrom && h.periodEnd.slice(0, 10) < dateFrom) return false;
      if (dateTo && h.periodStart.slice(0, 10) > dateTo) return false;
      if (!q) return true;
      return norm([
        h.name,
        h.checkNumber ?? '',
        methodLabel[h.method] ?? h.method,
        h.grossPay.toFixed(2),
        String(h.grossPay),
        componentsText(h.components),
      ].join(' ')).includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, search, dateFrom, dateTo]);
  // In-place record detail — the check header + that period's hours
  // breakdown, without leaving the history page.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1280px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const [detail, setDetail] = useState<{ entry: PayrollHistoryEntry; breakdown: PayrollBreakdown | null; loading: boolean } | null>(null);
  const openDetail = (entry: PayrollHistoryEntry) => {
    // Snapshot-first: what the check actually paid for, frozen at pay time.
    // Old records (pre-136) fall back to a live recomputation.
    if (entry.breakdown) {
      setDetail({ entry, breakdown: entry.breakdown, loading: false });
      return;
    }
    if (!onLoadBreakdown) return;
    setDetail({ entry, breakdown: null, loading: true });
    void onLoadBreakdown(entry)
      .then(b => setDetail(d => (d && d.entry.id === entry.id ? { entry, breakdown: b, loading: false } : d)))
      .catch(() => setDetail(d => (d && d.entry.id === entry.id ? { entry, breakdown: null, loading: false } : d)));
  };

  const groups = useMemo(() => {
    const by = new Map<string, PayrollHistoryEntry[]>();
    filtered.forEach(h => {
      const list = by.get(h.periodStart) ?? [];
      list.push(h);
      by.set(h.periodStart, list);
    });
    by.forEach(list => list.sort((a, b) => a.name.localeCompare(b.name)));
    return Array.from(by.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);
  // Wide: open the newest shown payment until one is picked (and again when a
  // filter hides the open one), so the pane is never blank — same as iPad.
  const firstShownId = groups[0]?.[1][0]?.id ?? null;
  useEffect(() => {
    if (!wide || !firstShownId) return;
    if (detail && filtered.some(h => h.id === detail.entry.id)) return;
    openDetail(groups[0][1][0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide, firstShownId, filtered]);

  // Summary of whatever is currently shown — "worker X earned $Y all time"
  // is just: search the worker, read this line. Add dates for a range.
  // Voided checks stay listed (dimmed) but never count.
  const live = filtered.filter(h => !h.voidedAt);
  const shownTotal = live.reduce((sum, h) => sum + h.grossPay, 0);
  const shownHours = live.reduce((sum, h) => sum + h.hours + h.driverHours, 0);

  // Multi-select + bulk delete.
  const [selectMode, setSelectMode] = useState(false);
  const [compare, setCompare] = useState(false);
  // Stable array (an inline filter recomputed every Compare aggregate per render).
  const liveEntries = useMemo(() => entries.filter(e => !e.voidedAt), [entries]);
  // Compare mounts on first open and then stays mounted (hidden) — like the list
  // — so switching back and forth doesn't rebuild either from scratch.
  const [compareMounted, setCompareMounted] = useState(false);
  useEffect(() => { if (compare) setCompareMounted(true); }, [compare]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Shift-click selects the whole range since the last picked row (same as
  // the jobs list). Visible order = the grouped list, top to bottom.
  const lastPickRef = useRef<string | null>(null);
  const handleSelectClick = (id: string, shiftKey: boolean) => {
    // Range + anchor math OUTSIDE the state updater: React may invoke
    // updaters more than once, and mutating lastPickRef inside made the
    // second run see anchor === id — collapsing the shift-range to one row.
    const flat = groups.flatMap(([, list]) => list.map(h => h.id));
    const anchor = lastPickRef.current;
    const useRange = shiftKey && !!anchor && anchor !== id && flat.includes(anchor) && flat.includes(id);
    setSelected(prev => {
      const next = new Set(prev);
      if (useRange) {
        const a = flat.indexOf(anchor as string);
        const b = flat.indexOf(id);
        const [lo, hi] = a < b ? [a, b] : [b, a];
        const turningOn = !prev.has(id);
        for (let i = lo; i <= hi; i++) {
          if (turningOn) next.add(flat[i]); else next.delete(flat[i]);
        }
      } else if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    lastPickRef.current = id;
  };
  const exitSelect = () => { setSelectMode(false); setSelected(new Set()); };
  const allSelected = filtered.length > 0 && filtered.every(h => selected.has(h.id));
  const toggleSelectAll = () =>
    setSelected(allSelected ? new Set() : new Set(filtered.map(h => h.id)));
  const deleteSelected = async () => {
    if (!onDeleteEntries || selected.size === 0) return;
    if (!(await confirm({ message: t.historyDeleteConfirm.replace('{{count}}', String(selected.size)), destructive: true }))) return;
    await onDeleteEntries(Array.from(selected));
    exitSelect();
  };

  // Payment detail — popup on narrower windows, the right pane on wide ones (as on iPad).
  const detailBody = (d: NonNullable<typeof detail>, inPane: boolean) => (
          <>
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-lg font-bold text-ink">{d.entry.name}</p>
                {d.entry.voidedAt ? (
                  <p className="text-xs font-bold text-red-500 mb-0.5">{t.voidedOn.replace('{{date}}', fmtDay(d.entry.voidedAt))}</p>
                ) : null}
                <p className="text-sm text-muted">
                  {fmt(d.entry.grossPay)} · {Math.round(d.entry.hours * 100) / 100} h
                  {' · '}
                  {d.entry.method === 'check' && d.entry.checkNumber ? `${t.checkPrefix}${d.entry.checkNumber}` : (methodLabel[d.entry.method] ?? d.entry.method)}
                  {d.entry.paidAt ? ` · ${fmtDay(d.entry.paidAt)}` : ''}
                  {d.entry.deducted || d.entry.added ? ` · ${[
                    d.entry.deducted ? t.adjustDeducted.replace('{{amount}}', fmt(d.entry.deducted)) : '',
                    d.entry.added ? t.adjustAdded.replace('{{amount}}', fmt(d.entry.added)) : '',
                    `${t.loanNetToPay} ${fmt(d.entry.grossPay - (d.entry.deducted ?? 0) + (d.entry.added ?? 0))}`,
                    d.entry.adjustNote ?? '',
                  ].filter(Boolean).join(' · ')}` : ''}
                </p>
                <p className="text-xs text-faint mt-0.5">
                  {fmtDay(d.entry.periodStart)} – {fmtDay(d.entry.periodEnd)}
                  {componentsText(d.entry.components) ? ` · ${componentsText(d.entry.components)}` : ''}
                </p>
              </div>
              {inPane ? null : (
                <button type="button" onClick={() => setDetail(null)} className="p-1.5 rounded-lg hover:bg-border-soft">
                  <X size={18} className="text-faint" />
                </button>
              )}
            </div>

            {d.loading ? (
              <SkeletonCard lines={4} />
            ) : d.breakdown ? (
              <>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {([[Wrench, t.hoursWorked, d.breakdown.workedHours], [Truck, t.hoursDriven, d.breakdown.drivenHours], [Clock, t.hoursLogged, d.breakdown.loggedHours]] as const).map(([Icon, label, val], i) => (
                    <div key={i} className="rounded-2xl border border-border-soft bg-surface p-3 text-center">
                      <Icon size={15} className="text-faint mx-auto mb-1" />
                      <p className="text-base font-bold text-ink">{val}</p>
                      <p className="text-[11px] text-faint">{label}</p>
                    </div>
                  ))}
                </div>
                {d.breakdown.jobs.length > 0 ? (
                  <>
                    <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">{t.projectsHeading}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {d.breakdown.jobs.map((j, i) => (
                        <div key={j.jobId ?? i} className="flex items-center gap-3 rounded-2xl border border-border-soft px-3 py-2.5">
                          <button
                            type="button"
                            disabled={!j.jobId || !onJobPress}
                            onClick={() => { if (j.jobId && onJobPress) onJobPress(j.jobId); }}
                            className="flex-1 min-w-0 text-left group disabled:cursor-default"
                          >
                            <p className={`text-sm font-semibold text-ink truncate ${j.jobId && onJobPress ? 'group-hover:text-primary' : ''}`}>{j.title || t.untitledJob}</p>
                            {(j.date || j.lead) && (
                              <p className="text-[11px] text-faint truncate">
                                {[j.date ? fmtDay(j.date) : null, j.lead].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </button>
                          <div className="text-right shrink-0">
                            {j.workedHours > 0 && (
                              <p className="text-xs text-muted"><Wrench size={11} className="inline mr-1 text-faint" />{j.workedHours} h</p>
                            )}
                            {j.drivenHours > 0 && (
                              <p className="text-xs text-muted"><Truck size={11} className="inline mr-1 text-faint" />{j.drivenHours} h</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-faint text-center py-8">{t.historyNoResults}</p>
            )}
          </>
  );

  return (
    <div className={`px-6 lg:px-8 pt-6 ${selectMode ? 'pb-28' : 'pb-12'}`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Tooltip tip="back">
          <button type="button" onClick={onBack} className="p-2 rounded-xl hover:bg-border-soft transition-colors">
            <ChevronLeft size={18} className="text-muted" />
          </button>
        </Tooltip>
        <h1 className="text-xl font-bold text-ink flex-1">{t.historyTitle}</h1>
        {onRefresh && !loading ? (
          <Tooltip tip="refresh">
            <button type="button" onClick={onRefresh} disabled={refreshing} aria-label={full.common.tips.refresh}
              className="p-2 rounded-xl border border-border bg-card shadow-sm text-muted hover:bg-surface disabled:opacity-60">
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
          </Tooltip>
        ) : null}
        {loading ? null : (
          <button type="button" onClick={() => { exitSelect(); setCompare(v => !v); }} aria-pressed={compare}
            className={`px-3.5 py-2 rounded-2xl border text-sm font-semibold shadow-sm transition-colors ${compare ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}>
            {compare ? t.compare.list : t.compare.btn}
          </button>
        )}
      </div>

      {/* Both views stay mounted once opened and are just hidden — switching
         Compare ↔ Payments used to rebuild the whole list each time. */}
      {compareMounted ? <div className={compare ? '' : 'hidden'}><PayrollCompare entries={liveEntries} /></div> : null}
      <div className={compare ? 'hidden' : ''}>

      {/* Search + date range + select */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t.historySearchPlaceholder}
            autoCapitalize="none"
            autoCorrect="off"
            className="w-full rounded-2xl border border-border bg-card pl-10 pr-10 py-2.5 text-sm text-ink shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {search ? (
            <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-muted">
              <X size={16} />
            </button>
          ) : null}
        </div>
        {/* One click clears search + date range. */}
        {narrowed ? (
          <button type="button" onClick={clearNarrowing} title={full.common.filteredEmpty.clear} aria-label={full.common.filteredEmpty.clear}
            className="shrink-0 flex items-center justify-center p-2.5 rounded-2xl border border-primary bg-primary/10 text-primary shadow-sm hover:bg-primary/20">
            <X size={16} />
          </button>
        ) : null}
        {/* Date range — same calendar popover as the invoices list. */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setDateOpen(o => !o)}
            title={fullDate.title}
            className={`flex items-center justify-center p-2.5 rounded-2xl border shadow-sm transition-colors ${
              dateActive ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'
            }`}
          >
            <Calendar size={16} />
          </button>
          {dateOpen ? (
            <>
              <div className="fixed inset-0 z-10 bg-black/30" onClick={() => setDateOpen(false)} />
              <div className="absolute right-0 top-full mt-2 z-20 w-80 max-h-[80vh] overflow-y-auto bg-card rounded-2xl border border-border-soft shadow-lg p-4">
                <p className="text-[11px] font-semibold text-faint uppercase tracking-wider mb-2">{fullDate.title}</p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {presets.map(pr => {
                    const on = dateFrom === pr.from && dateTo === pr.to;
                    return (
                      <button
                        key={pr.label}
                        type="button"
                        onClick={() => { setDateFrom(pr.from); setDateTo(pr.to); }}
                        className={`px-2.5 py-1 rounded-full border text-xs font-semibold transition-colors ${
                          on ? 'bg-primary border-primary text-white' : 'bg-card border-border text-muted hover:border-border'
                        }`}
                      >
                        {pr.label}
                      </button>
                    );
                  })}
                </div>
                {periodGroups.length ? (
                  <div className="mb-3">
                    <button type="button" onClick={() => setPeriodListOpen(o => !o)} aria-expanded={periodListOpen}
                      className="w-full flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 text-sm font-semibold text-ink hover:bg-surface">
                      <span>{t.pickPeriod}</span>
                      <ChevronDown size={14} className={`text-muted transition-transform ${periodListOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {periodListOpen ? (
                      <div className="mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-border-soft p-1">
                        {periodGroups.map(g => (
                          <div key={g.group}>
                            <p className="text-[10px] font-semibold text-faint uppercase tracking-wide px-2.5 pt-2 pb-1">{g.group}</p>
                            {g.items.map(o => {
                              const sel = dateFrom === o.from && dateTo === o.to;
                              return (
                                <button key={o.from} type="button" onClick={() => { setDateFrom(o.from); setDateTo(o.to); setPeriodListOpen(false); setDateOpen(false); }}
                                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm text-left ${sel ? 'bg-primary/10 font-bold text-primary' : 'text-ink hover:bg-surface'}`}>
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${o.current ? 'bg-emerald-500' : sel ? 'bg-primary' : 'bg-border'}`} />
                                  <span className="flex-1">{o.label}</span>
                                  {o.current ? <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">{t.currentPeriod}</span> : null}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <label className="flex items-center gap-2 text-xs font-medium text-muted mb-1">{fullDate.from}{otherYear(dateFrom) ? <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-bold text-warning">{dateFrom.slice(0, 4)}</span> : null}</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)}
                  className="w-full mb-3 rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-muted mb-1">{fullDate.to}{otherYear(dateTo) ? <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-bold text-warning">{dateTo.slice(0, 4)}</span> : null}</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={e => setDateTo(e.target.value)}
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {dateActive ? (
                  <button
                    type="button"
                    onClick={() => { setDateFrom(''); setDateTo(''); }}
                    className="mt-3 w-full py-2 rounded-xl bg-border-soft text-sm font-semibold text-ink hover:bg-border"
                  >
                    {fullDate.clear}
                  </button>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
        {onDeleteEntries ? (
          <button
            type="button"
            onClick={() => (selectMode ? exitSelect() : setSelectMode(true))}
            className={`px-3.5 py-2.5 rounded-2xl border text-sm font-semibold shadow-sm transition-colors ${
              selectMode ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'
            }`}
          >
            {selectMode ? t.historyCancelSelect : t.historySelect}
          </button>
        ) : null}
      </div>

      {/* Shown-total summary — reflects the current search + date range. */}
      <div className="flex items-center justify-between bg-card rounded-2xl border border-border-soft shadow-sm px-4 py-3 mb-4">
        <p className="text-xs text-muted">
          {t.historyTotalLabel} · {t.historyPaymentsCount.replace('{{count}}', String(live.length))} · {Math.round(shownHours * 100) / 100} h
        </p>
        <p className="text-base font-bold text-primary tabular-nums">{fmt(shownTotal)}</p>
      </div>

      {loading ? (
        <SkeletonList rows={6} />
      ) : groups.length === 0 && narrowed ? (
        <FilteredEmpty onClear={clearNarrowing} title={t.historyNoResults} />
      ) : groups.length === 0 ? (
        <p className="text-sm text-faint text-center py-16">{t.historyEmpty}</p>
      ) : (
        <div className={wide ? 'flex gap-5 items-start' : ''}>
        <div className={`flex flex-col gap-5 ${wide ? 'w-[440px] shrink-0' : ''}`}>
          {groups.map(([periodStart, list]) => (
            <div key={periodStart}>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-sm font-semibold text-muted">
                  {fmtDay(periodStart)} – {fmtDay(list[0].periodEnd)}
                </p>
                <p className="text-sm font-bold text-ink">
                  {fmt(list.reduce((sum, e) => sum + (e.voidedAt ? 0 : e.grossPay), 0))}
                </p>
              </div>
              <div className="bg-card rounded-2xl border border-border-soft shadow-sm overflow-hidden">
                {list.map((h, i) => (
                  <div
                    key={h.id}
                    onClick={selectMode
                      ? (e) => handleSelectClick(h.id, e.shiftKey)
                      : (h.breakdown || (onLoadBreakdown && h.employeeId)) ? () => openDetail(h) : undefined}
                    className={`px-5 py-3 flex items-center gap-3 ${i < list.length - 1 ? 'border-b border-border-soft' : ''} ${selectMode ? 'cursor-pointer hover:bg-surface select-none' : ''} ${!selectMode && (h.breakdown || (onLoadBreakdown && h.employeeId)) ? 'cursor-pointer hover:bg-surface' : ''} ${selectMode && selected.has(h.id) ? 'bg-primary/5' : ''} ${wide && !selectMode && detail?.entry.id === h.id ? 'bg-primary/10' : ''}`}
                  >
                    {selectMode ? (
                      <span className={`w-5 h-5 shrink-0 rounded-md border flex items-center justify-center ${selected.has(h.id) ? 'bg-primary border-primary' : 'border-border bg-card'}`}>
                        {selected.has(h.id) ? <Check size={13} className="text-white" /> : null}
                      </span>
                    ) : null}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold text-ink truncate flex items-center gap-2 ${h.voidedAt ? 'opacity-50' : ''}`}>
                        <span className="truncate">{h.name}</span>
                        {h.voidedAt ? <span className="shrink-0 px-2 py-0.5 rounded-full bg-red-500/15 text-red-500 text-[10px] font-bold">{t.voidedTag}</span> : null}
                      </p>
                      <p className="text-xs text-faint">
                        {Math.round(h.hours * 100) / 100} h
                        {h.driverHours > 0 ? ` · ${Math.round(h.driverHours * 100) / 100} h ${t.driveShort}` : ''}
                        {h.bonus ? ` · ${t.historyBonus} ${fmt(h.bonus)}` : ''}
                        {h.deducted ? ` · ${t.adjustDeducted.replace('{{amount}}', fmt(h.deducted))}` : ''}
                        {h.added ? ` · ${t.adjustAdded.replace('{{amount}}', fmt(h.added))}` : ''}
                        {' · '}
                        {h.method === 'check' && h.checkNumber ? `${t.checkPrefix}${h.checkNumber}` : (methodLabel[h.method] ?? h.method)}
                        {h.paidAt ? ` · ${fmtDay(h.paidAt)}` : ''}
                        {componentsText(h.components) ? ` · ${componentsText(h.components)}` : ''}
                      </p>
                    </div>
                    <span className={`text-sm font-bold text-ink shrink-0 tabular-nums ${h.voidedAt ? 'opacity-40 line-through' : ''}`}>{fmt(h.grossPay)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        {wide && detail ? (
          <div className="flex-1 min-w-0 sticky top-4 bg-card rounded-2xl border border-border-soft shadow-sm p-6 max-h-[calc(100vh-2rem)] overflow-y-auto">
            {detailBody(detail, true)}
          </div>
        ) : null}
        </div>
      )}

      {/* In-place record detail — mirrors the live Payroll breakdown. */}
      {detail && !wide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setDetail(null)}>
          <div className="bg-card rounded-2xl w-full max-w-2xl p-6 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {detailBody(detail, false)}
          </div>
        </div>
      )}

      {/* Sticky bulk-delete bar — same layout as the jobs list. */}
      {selectMode ? (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-white/95 backdrop-blur px-6 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">
              {tSel.selectedCount.replace('{{count}}', String(selected.size))}
            </span>
            {filtered.length > 0 ? (
              <button type="button" onClick={toggleSelectAll} className="text-xs font-semibold text-primary hover:underline">
                {allSelected ? tSel.deselectAll : tSel.selectAll}
              </button>
            ) : null}
            <div className="flex-1" />
            <button type="button" onClick={exitSelect} className="px-4 py-2 rounded-xl text-sm font-semibold text-muted hover:bg-border-soft">
              {tSel.cancel}
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              disabled={selected.size === 0}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-40"
            >
              <Trash2 size={15} /> {t.historyDeleteBtn}{selected.size > 0 ? ` · ${selected.size}` : ''}
            </button>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
