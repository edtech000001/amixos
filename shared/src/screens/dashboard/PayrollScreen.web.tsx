'use client';

import { useRef, useEffect, useState, useMemo, type ReactNode } from 'react';
import { SkeletonList } from '../../ui/Skeleton';
import { ChevronLeft, ChevronRight, Check, Banknote, FileText, Landmark, X, ChevronRight as Chevron, Wrench, Truck, Clock, Settings, List, LayoutGrid, History, Trash2, Pencil, Search, ChevronDown, Ban, AlertTriangle } from 'lucide-react';
import { useLang } from '../../i18n';
// Import DatePicker from its file, NOT the '../../ui' barrel: the barrel also
// re-exports DateRangeSheet (react-native-safe-area-context), which isn't a web
// dependency and breaks the Next.js build. This is the only web-reachable
// screen that pulled the barrel.
import { DatePicker } from '../../ui/DatePicker';
import { confirm } from '../../ui/confirmBus';
import type { PayrollFrequency, PayrollBreakdown, PayrollConfig, DriverPayMode, PayAdjustments } from '../../lib/payroll';
import { getPayrollPeriod, parsePayrollAnchor } from '../../lib/payroll';
import { formatMoneyInput, padMoney } from '../../lib/format';
import { Tooltip } from '../../ui/Tooltip';
import {
  type FormulaFieldDef,
  type FormulaToken,
  type FormulaVar,
  FORMULA_VARS,
  OP_SYMBOLS,
  validateFormula,
} from '../../lib/payrollFormula';

export type PayMethod = 'cash' | 'check' | 'wire';

export interface PayrollPaymentEntry {
  id: string;
  method: PayMethod;
  checkNumber: string | null;
  bonus: number | null;
  grossPay: number;
  /** Hours this payment covers ("$800 for 25 h"). */
  hours: number | null;
  paidAt: string | null;
  /** Formula job-field counts this check paid for (label → number). */
  components?: Record<string, number> | null;
  /** Taken out of / added to this check (migration 277). */
  deducted?: number;
  added?: number;
  adjustNote?: string | null;
}


export interface PayrollScreenRow {
  employeeId: string;
  name: string;
  hours: number;
  payRate: number;
  payType: string;
  pay: number;
  // Pay-component detail for the row subtitle (0 = not applicable).
  overtimeHours?: number;
  driverPay?: number;
  drivenHours?: number;
  /** Payments recorded this period — a LEDGER: several partial checks can
   *  cover one period, each with the amount and the hours it covers. */
  payments?: PayrollPaymentEntry[];
  /** Formula job-field sums for the period (from computePayrollRows). */
  formulaJobFields?: Record<string, number>;
  /** Where the worker's hours came from (jobs + worked/driven split). */
  breakdown?: PayrollBreakdown;
}

/** One loan-ledger entry. amount > 0 = loan given, < 0 = repayment/deduction. */
export interface LoanLedgerEntry {
  id: string;
  amount: number;
  note: string | null;
  entryDate: string; // YYYY-MM-DD
}

export interface PayrollScreenProps {
  /** Method to preselect when a payment sheet opens — the one this
   *  business uses most (see fetchPreferredPayMethod). Omitted falls back
   *  to 'check', which is what everyone used to get. */
  defaultPayMethod?: PayMethod;
  loading: boolean;
  frequency: PayrollFrequency;
  /** Days per period when frequency='custom'. */
  customDays?: number | null;
  onCustomDaysChange?: (days: number) => void;
  onFrequencyChange: (f: PayrollFrequency) => void;
  /** Pay-period start date (YYYY-MM-DD) anchoring every period, or null for legacy defaults. */
  anchorDate: string | null;
  onAnchorChange: (date: string) => void;
  periodLabel: string;
  /** Start (YYYY-MM-DD) of the period being viewed — the manual-payment
   *  dialog defaults its period selector to it. */
  periodStartStr?: string;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  /** Jump list for the period picker (offset 0 = current). */
  periodOptions?: { offset: number; label: string; group?: string }[];
  periodOffset?: number;
  onPickPeriod?: (offset: number) => void;
  onLoadOlderPeriods?: () => void;
  rows: PayrollScreenRow[];
  /** Pay components (overtime / driver pay). Rendered under the frequency
   *  settings for managers; onConfigChange persists the whole object. */
  config: PayrollConfig;
  onConfigChange: (c: PayrollConfig) => void;
  /** Per-worker overtime (settings modal list). Changes save instantly. */
  /** paidOn: YYYY-MM-DD the money actually went out (defaults to today). */
  onMarkPaid: (employeeId: string, method: PayMethod, checkNumber: string, bonus: number, amount: number, hoursCovered: number, components: Record<string, number> | null, periodStart?: string, adjustments?: PayAdjustments, paidOn?: string) => Promise<boolean> | void;
  /** Closed periods where someone earned pay but no payment is recorded
   *  (see findUnpaidPeriods) — shown as a banner that jumps to the period. */
  unpaidPeriods?: { offset: number; label: string; count: number }[];
  onDeletePayment: (paymentId: string) => void;
  /** Opens a job from the hours-breakdown list. */
  onJobPress?: (jobId: string, employeeId: string) => void;
  /** Re-opens this worker's hours breakdown on mount (back-from-job nav). */
  initialDetailEmployeeId?: string | null;
  /** Deletes EVERY payment of the period for one worker (confirmed in UI). */
  onClearPayments: (employeeId: string) => void;
  onBack: () => void;
  canManage: boolean;
  busy?: boolean;
  /** Branch switcher (multi-location) rendered under the header so each
   *  location's manager can pay their own workers. Route supplies the element. */
  locationSwitcher?: ReactNode;
  /** Custom fields offered in the formula builder palette (number/boolean/
   *  select only — text and dates are excluded by the callers). */
  formulaFields?: { emp: FormulaFieldDef[]; job: FormulaFieldDef[] };
  /** Opens the Payment history page (its own route now). */
  onHistoryPress?: () => void;
  /** Every employee (active first) — powers the manual "Registrar pago"
   *  dialog for people not on the period's list (owner checks, ex-workers). */
  allWorkers?: { id: string; name: string }[];
  /** Outstanding loan balance per employee (employeeId → amount owed). */
  loanBalances?: Record<string, number>;
  /** Full loan ledger per employee (employeeId → entries), newest first. */
  loanEntries?: Record<string, LoanLedgerEntry[]>;
  /** Every employee incl. inactive — powers the loans directory so ex-workers'
   *  balances stay reachable after they leave. */
  loanWorkers?: { id: string; name: string }[];
  /** Give a worker a new loan/advance (increases what they owe). */
  onAddLoan?: (employeeId: string, amount: number, note: string, entryDate: string) => void;
  /** Record a repayment/deduction against a worker's loan (decreases it). */
  onLoanRepayment?: (employeeId: string, amount: number, note?: string, entryDate?: string) => void;
  /** Delete a single loan-ledger entry (mistaken loan/payment). */
  onDeleteLoan?: (id: string) => void;
  /** Edit a loan-ledger entry. `amount` is SIGNED (+ loan, − repayment). */
  onEditLoan?: (id: string, amount: number, note: string, entryDate: string) => void;
}

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

const FREQS: PayrollFrequency[] = ['weekly', 'biweekly', 'monthly', 'custom'];

export function PayrollScreen({
  defaultPayMethod = 'check',
  loading,
  frequency,
  customDays,
  onCustomDaysChange,
  onFrequencyChange,
  anchorDate,
  onAnchorChange,
  periodLabel,
  periodStartStr,
  onPrevPeriod,
  onNextPeriod,
  periodOptions,
  periodOffset,
  onPickPeriod,
  onLoadOlderPeriods,
  rows,
  config,
  onConfigChange,
  onMarkPaid,
  onDeletePayment,
  onJobPress,
  initialDetailEmployeeId,
  onClearPayments,
  onBack,
  canManage,
  busy,
  locationSwitcher,
  formulaFields,
  onHistoryPress,
  allWorkers,
  loanBalances,
  loanEntries,
  loanWorkers,
  onAddLoan,
  onLoanRepayment,
  onDeleteLoan,
  onEditLoan,
  unpaidPeriods,
}: PayrollScreenProps) {
  const { t: full } = useLang();
  const t = full.dashboard.reports.payroll;
  const tc = full.common;

  // Settings modal — edits a DRAFT; nothing persists until Save.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [periodPickOpen, setPeriodPickOpen] = useState(false);
  const [unpaidOpen, setUnpaidOpen] = useState(false);
  // Picker sections: periods grouped by the month they end in, newest first.
  const periodGroups = (periodOptions ?? []).reduce<{ group: string; items: NonNullable<typeof periodOptions> }[]>((acc, o) => {
    const g = o.group ?? '';
    if (acc[acc.length - 1]?.group === g) acc[acc.length - 1].items.push(o); else acc.push({ group: g, items: [o] });
    return acc;
  }, []);
  const [draftFreq, setDraftFreq] = useState<PayrollFrequency>(frequency);
  const [draftAnchor, setDraftAnchor] = useState<string>(anchorDate ?? '');
  const [draftCustomDays, setDraftCustomDays] = useState<string>(String(customDays ?? 7));
  const [draftConfig, setDraftConfig] = useState<PayrollConfig>(config);
  const openSettings = () => {
    setDraftFreq(frequency);
    setDraftAnchor(anchorDate ?? '');
    setDraftCustomDays(String(customDays ?? 7));
    setDraftConfig(config);
    setSettingsOpen(true);
  };
  const saveSettings = () => {
    const f = draftConfig.formula ?? null;
    if (f && f.length && validateFormula(f) !== null) return; // error shown inline
    const cleaned = { ...draftConfig, formula: f && f.length ? f : null };
    if (draftFreq !== frequency) onFrequencyChange(draftFreq);
    if (draftAnchor !== (anchorDate ?? '')) onAnchorChange(draftAnchor);
    const cd = Math.max(1, Math.min(90, parseInt(draftCustomDays, 10) || 7));
    if (draftFreq === 'custom' && cd !== (customDays ?? 7)) onCustomDaysChange?.(cd);
    if (JSON.stringify(cleaned) !== JSON.stringify(config)) onConfigChange(cleaned);
    setSettingsOpen(false);
  };
  // Guard the close gestures so a half-built pay formula isn't lost by an
  // accidental backdrop click.
  const settingsDirty = () => {
    const f = draftConfig.formula ?? null;
    const cleaned = { ...draftConfig, formula: f && f.length ? f : null };
    return (
      draftFreq !== frequency ||
      draftAnchor !== (anchorDate ?? '') ||
      draftCustomDays !== String(customDays ?? 7) ||
      JSON.stringify(cleaned) !== JSON.stringify(config)
    );
  };
  const closeSettings = async () => {
    if (settingsDirty()) {
      const u = full.common.unsavedChanges;
      const ok = await confirm({ message: u.body, confirmText: u.discard, cancelText: u.stay, destructive: true });
      if (!ok) return;
    }
    setSettingsOpen(false);
  };

  // Formula builder — edits draftConfig.formula. [] = building (empty),
  // null = standard calculation.
  const [numEntry, setNumEntry] = useState('');
  const pushTok = (tok: FormulaToken) =>
    setDraftConfig(c => ({ ...c, formula: [...(c.formula ?? []), tok] }));
  const removeTok = (i: number) =>
    setDraftConfig(c => ({ ...c, formula: (c.formula ?? []).filter((_, j) => j !== i) }));
  const tokLabel = (tok: FormulaToken): string =>
    tok.t === 'var' ? t.formulaVarNames[tok.k]
    : tok.t === 'ecf' || tok.t === 'jcf' ? tok.label
    : tok.t === 'num' ? String(tok.v)
    : tok.t === 'op' ? OP_SYMBOLS[tok.v]
    : tok.t === 'lp' ? '(' : ')';
  const addNumEntry = () => {
    const v = parseFloat(numEntry);
    if (Number.isFinite(v)) { pushTok({ t: 'num', v }); setNumEntry(''); }
  };
  const formulaError =
    draftConfig.formula && draftConfig.formula.length ? validateFormula(draftConfig.formula) : null;

  // Palette chips per field: number → one sum chip; boolean → Yes/No count
  // chips; select → one count chip per option.
  const yesNo = full.dashboard.employees.filter;
  const fieldChips = (defs: FormulaFieldDef[]): { key: string; label: string; eq?: string }[] =>
    defs.flatMap(f =>
      f.type === 'number' ? [{ key: f.key, label: f.label }]
      : f.type === 'boolean' ? [
          { key: f.key, label: `${f.label}: ${yesNo.yes}`, eq: 'true' },
          { key: f.key, label: `${f.label}: ${yesNo.no}`, eq: 'false' },
        ]
      : (f.options ?? []).map(o => ({ key: f.key, label: `${f.label}: ${o}`, eq: o })));

  const dateLocale = full.dashboard.dateLocale;
  const fmtDay = (d: string) => new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', year: 'numeric' });

  // Manual payment — record a check for ANYONE (owner's own paycheck, a
  // worker with no hours this period…). Same insert path as Mark paid.
  const [manualOpen, setManualOpen] = useState(false);
  const [manualWorker, setManualWorker] = useState('');
  // Loan deduction on a manual payment — same as Mark paid's.
  const [manualLoanDeduct, setManualLoanDeduct] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualHours, setManualHours] = useState('');
  const [manualMethod, setManualMethod] = useState<PayMethod>(defaultPayMethod);
  const [manualCheck, setManualCheck] = useState('');
  const [manualPeriod, setManualPeriod] = useState('');
  // Selectable pay periods: the viewed one + the last ~26 (a year biweekly).
  const manualPeriods = useMemo(() => {
    const anchor = parsePayrollAnchor(anchorDate);
    const list: { start: string; label: string }[] = [];
    for (let k = 0; k >= -26; k--) {
      const per = getPayrollPeriod(frequency, new Date(), k, anchor, customDays);
      list.push({ start: per.startStr, label: `${fmtDay(per.startStr)} – ${fmtDay(per.endStr)}` });
    }
    if (periodStartStr && !list.some(x => x.start === periodStartStr)) {
      const per = getPayrollPeriod(frequency, new Date(`${periodStartStr}T00:00:00`), 0, anchor, customDays);
      list.push({ start: per.startStr, label: `${fmtDay(per.startStr)} – ${fmtDay(per.endStr)}` });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frequency, anchorDate, periodStartStr]);
  const openManual = () => {
    setManualWorker('');
    setManualLoanDeduct('');
    setAdvance(''); setAdvanceReason(''); setAdvanceOpen(false);
    setAddAmount(''); setAddReason(''); setAddOpen(false);
    setManualAmount('');
    setManualHours('');
    setManualMethod(defaultPayMethod);
    setManualCheck('');
    setManualPeriod(periodStartStr ?? manualPeriods[0]?.start ?? '');
    setManualPaidOn(todayStr());
    setManualOpen(true);
  };
  // Record HOW a loan deduction was taken (check #, wire, cash) on the ledger
  // entry. Shared by Mark paid and Record payment.
  const loanNoteFor = (m: PayMethod, checkNo: string) => {
    const num = checkNo.trim();
    return m === 'check'
      ? (num ? t.loanNoteFromCheckNum.replace('{{n}}', num) : t.loanNoteFromCheck)
      : m === 'wire'
        ? t.loanNoteFromWire
        : t.loanNoteFromCash;
  };
  /** Workers for the manual-payment picker, A–Z by first name. */
  const sortedWorkers = (allWorkers ?? []).slice()
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  const manualLoanOwed = manualWorker ? (loanBalances?.[manualWorker] ?? 0) : 0;
  // Quick deduct (cash advance etc.) — shared by Mark paid and Record payment,
  // which are never open together. Reset when either opens.
  const [advance, setAdvance] = useState('');
  const [advanceReason, setAdvanceReason] = useState('');
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const advanceAmt = Math.max(parseFloat(advance) || 0, 0);
  // Quick add (e.g. owner reimbursed on his own check) — same sharing.
  const [addAmount, setAddAmount] = useState('');
  const [addReason, setAddReason] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const addAmt = Math.max(parseFloat(addAmount) || 0, 0);
  const manualNet = (parseFloat(manualAmount) || 0) - (parseFloat(manualLoanDeduct) || 0) - advanceAmt + addAmt;
  const manualDeducted = (parseFloat(manualLoanDeduct) || 0) + advanceAmt;
  const confirmManual = () => {
    const amt = parseFloat(manualAmount) || 0;
    if (!manualWorker || amt <= 0) return;
    // Never deduct more than the worker owes; only after the payment saved.
    const deduct = Math.min(parseFloat(manualLoanDeduct) || 0, Math.max(manualLoanOwed, 0));
    const worker = manualWorker;
    void onMarkPaid(worker, manualMethod, manualMethod === 'check' ? manualCheck.trim() : '', 0, amt, parseFloat(manualHours) || 0, null, manualPeriod || undefined,
      { loan: deduct, deduct: advanceAmt, deductReason: advanceReason || t.deductReasonDefault, add: addAmt, addReason, methodNote: loanNoteFor(manualMethod, manualCheck) },
      manualPaidOn || undefined);
    setManualOpen(false);
  };

  // List/grid view for the worker rows — persisted so it sticks.
  const [view, setView] = useState<'list' | 'grid'>('list');
  useEffect(() => {
    try { if (localStorage.getItem('amixos.payrollView.v1') === 'grid') setView('grid'); } catch { /* ignore */ }
  }, []);
  const changeView = (v: 'list' | 'grid') => {
    setView(v);
    try { localStorage.setItem('amixos.payrollView.v1', v); } catch { /* ignore */ }
  };

  const [payRow, setPayRow] = useState<PayrollScreenRow | null>(null);
  // Check is the default — it's how these crews get paid most of the time.
  const [method, setMethod] = useState<PayMethod>(defaultPayMethod);
  const [checkNumber, setCheckNumber] = useState('');
  // When the money actually went out — a check marked late keeps its real date.
  const [paidOn, setPaidOn] = useState('');
  const [manualPaidOn, setManualPaidOn] = useState('');
  const [bonus, setBonus] = useState('');
  // Typed amount when the computed pay is $0 (salary not set, already paid…) —
  // saves going through Record payment.
  const [payAmount, setPayAmount] = useState('');

  // Worker whose hours breakdown is open (which projects the hours came from).
  const [detailRow, setDetailRow] = useState<PayrollScreenRow | null>(null);
  // Wide screens, list view: workers left, the picked worker's breakdown right (same as iPad).
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const freqLabel: Record<PayrollFrequency, string> = {
    weekly: t.freqWeekly,
    biweekly: t.freqBiweekly,
    monthly: t.freqMonthly,
    custom: t.freqCustom,
  };

  const methodLabel: Record<PayMethod, string> = {
    cash: t.methodCash,
    check: t.methodCheck,
    wire: t.methodWire,
  };

  const totalHours = rows.reduce((s, r) => s + r.hours, 0);
  const totalPay = rows.reduce((s, r) => s + r.pay, 0);
  const paidTotal = (r: PayrollScreenRow) => (r.payments ?? []).reduce((sum, x) => sum + x.grossPay, 0);
  const paidHours = (r: PayrollScreenRow) => (r.payments ?? []).reduce((sum, x) => sum + (x.hours ?? 0), 0);
  const bonusTotal = (r: PayrollScreenRow) => (r.payments ?? []).reduce((sum, x) => sum + (x.bonus ?? 0), 0);
  const isFullyPaid = (r: PayrollScreenRow) =>
    (r.payments?.length ?? 0) > 0 && paidTotal(r) + 0.005 >= r.pay + bonusTotal(r);
  const isPartial = (r: PayrollScreenRow) => (r.payments?.length ?? 0) > 0 && !isFullyPaid(r);
  // Recorded payment exceeds the period's computed pay — e.g. a manual check
  // for a worker whose rate×hours is $0. The card must show what was actually
  // PAID, not the misleading computed number.
  const overpaid = (r: PayrollScreenRow) =>
    (r.payments?.length ?? 0) > 0 && paidTotal(r) > r.pay + bonusTotal(r) + 0.005;
  const paidCount = rows.filter(isFullyPaid).length;
  // Unpaid first, paid sink to the bottom. Stable sort preserves the pay-desc
  // order the rows already arrive in within each group.
  const sortedRows = [...rows].sort((a, b) => (isFullyPaid(a) ? 1 : 0) - (isFullyPaid(b) ? 1 : 0));

  // The pay dialog is a mini-ledger: it lists this period's payments and
  // adds one check for EVERYTHING currently owed (computed pay − already
  // paid). No custom amount: a check always covers all data entered so far,
  // so formula components (overnights, overtime) are consumed exactly once.
  // "Partial" happens naturally: pay week 1's data, enter week 2, pay the
  // remainder.
  const checkBaseOf = (r: PayrollScreenRow) =>
    Math.max(0, Math.round((r.pay + bonusTotal(r) - paidTotal(r)) * 100) / 100);
  const checkHoursOf = (r: PayrollScreenRow) =>
    Math.max(0, Math.round((r.hours - paidHours(r)) * 100) / 100);
  const needsPayAmount = !!payRow && checkBaseOf(payRow) <= 0;
  const payBase = !payRow ? 0 : needsPayAmount ? (parseFloat(payAmount) || 0) : checkBaseOf(payRow);
  /** What's still owed across ALL workers — the number that matters most. */
  const totalPending = rows.reduce((sum, r) => sum + checkBaseOf(r), 0);
  /** Formula components still unpaid: period totals − already-recorded. */
  const checkComponentsOf = (r: PayrollScreenRow): Record<string, number> | null => {
    if (!r.formulaJobFields) return null;
    const already: Record<string, number> = {};
    (r.payments ?? []).forEach(pm =>
      Object.entries(pm.components ?? {}).forEach(([l, v]) => { already[l] = (already[l] ?? 0) + v; }));
    const out: Record<string, number> = {};
    Object.entries(r.formulaJobFields).forEach(([l, v]) => {
      out[l] = Math.max(0, Math.round((v - (already[l] ?? 0)) * 100) / 100);
    });
    return out;
  };
  const componentsText = (c: Record<string, number> | null | undefined) =>
    c ? Object.entries(c).filter(([, v]) => v).map(([l, v]) => `${v} × ${l}`).join(' · ') : '';
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  // Loan tracker (pay modal): deduction toward a loan; the loans dialog adds/
  // deletes ledger entries and shows full history.
  const [loanDeduct, setLoanDeduct] = useState('');
  const [showLoans, setShowLoans] = useState(false);
  const [showAddLoan, setShowAddLoan] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [editingEntry, setEditingEntry] = useState<LoanLedgerEntry | null>(null);
  const [loanAmount, setLoanAmount] = useState('');
  const [loanNote, setLoanNote] = useState('');
  const [loanDate, setLoanDate] = useState('');
  // Header-level loans directory (reaches ex-workers not on this period).
  const [loansOpen, setLoansOpen] = useState(false);
  const [loanSearch, setLoanSearch] = useState('');
  const [loanWorkerId, setLoanWorkerId] = useState<string | null>(null);
  const [loanPickMode, setLoanPickMode] = useState(false);
  const loanBalanceOf = (employeeId: string) => loanBalances?.[employeeId] ?? 0;
  const loanEntriesOf = (employeeId: string) => loanEntries?.[employeeId] ?? [];
  const loanNameOf = (employeeId: string) => (loanWorkers ?? []).find(w => w.id === employeeId)?.name ?? '';
  // Default directory: only workers with loan activity, highest balance first.
  const loanDirectory = useMemo(() => {
    const q = loanSearch.trim().toLowerCase();
    return (loanWorkers ?? [])
      .filter(w => (((loanBalances?.[w.id] ?? 0) !== 0) || ((loanEntries?.[w.id]?.length ?? 0) > 0)) && w.name.toLowerCase().includes(q))
      .sort((a, b) => ((loanBalances?.[b.id] ?? 0) - (loanBalances?.[a.id] ?? 0)) || a.name.localeCompare(b.name));
  }, [loanWorkers, loanSearch, loanEntries, loanBalances]);
  // Pick list (from "+ Add loan"): every worker, alphabetical.
  const loanPickList = useMemo(() => {
    const q = loanSearch.trim().toLowerCase();
    return (loanWorkers ?? [])
      .filter(w => w.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [loanWorkers, loanSearch]);

  const openPay = (row: PayrollScreenRow) => {
    setPayRow(row);
    setMethod(defaultPayMethod);
    setCheckNumber('');
    setPaidOn(todayStr());
    setBonus('');
    setPayAmount('');
    setLoanDeduct('');
    setAdvance(''); setAdvanceReason(''); setAdvanceOpen(false);
    setAddAmount(''); setAddReason(''); setAddOpen(false);
    setShowLoans(false);
    setShowAddLoan(false);
    setShowAddPayment(false);
    setLoanAmount('');
    setLoanNote('');
    setLoanDate('');
  };
  const confirmPay = () => {
    if (!payRow) return;
    // Never deduct more than the worker owes; only after the payment saved.
    const deduct = Math.min(parseFloat(loanDeduct) || 0, Math.max(loanBalances?.[payRow.employeeId] ?? 0, 0));
    const empId = payRow.employeeId;
    void Promise.resolve(onMarkPaid(
      empId,
      method,
      method === 'check' ? checkNumber.trim() : '',
      parseFloat(bonus) || 0,
      payBase,
      checkHoursOf(payRow),
      checkComponentsOf(payRow),
      undefined,
      // Saved with the check (linked to it) — the payment stays at full gross.
      { loan: deduct, deduct: advanceAmt, deductReason: advanceReason || t.deductReasonDefault, add: addAmt, addReason, methodNote: loanNoteFor(method, checkNumber) },
      paidOn || undefined,
    ));
    setPayRow(null);
  };
  const resetLoanForms = () => { setShowAddLoan(false); setShowAddPayment(false); setEditingEntry(null); setLoanAmount(''); setLoanNote(''); setLoanDate(todayStr()); };
  const openLoans = () => { resetLoanForms(); setShowLoans(true); };
  const openLoansGlobal = () => {
    setLoanSearch('');
    setLoanWorkerId(null);
    setLoanPickMode(false);
    resetLoanForms();
    setLoansOpen(true);
  };
  // Directory tap → view history. Picker tap → open the new-loan form.
  const selectLoanWorker = (id: string, openLoanForm = false) => {
    setLoanWorkerId(id);
    setLoanPickMode(false);
    resetLoanForms();
    setShowAddLoan(openLoanForm);
  };
  const startAddLoanPicker = () => { setLoanSearch(''); setLoanPickMode(true); };
  const loanTargetId = loanWorkerId ?? payRow?.employeeId ?? null;
  const submitAddLoan = () => {
    if (!loanTargetId || !onAddLoan) return;
    const amt = parseFloat(loanAmount) || 0;
    if (amt <= 0) return;
    onAddLoan(loanTargetId, amt, loanNote.trim(), loanDate || todayStr());
    resetLoanForms();
  };
  // Manual cash paydown — a repayment NOT tied to a check, with its own date.
  const submitAddPayment = () => {
    if (!loanTargetId || !onLoanRepayment) return;
    const amt = parseFloat(loanAmount) || 0;
    if (amt <= 0) return;
    onLoanRepayment(loanTargetId, amt, loanNote.trim(), loanDate || todayStr());
    resetLoanForms();
  };
  // Edit an existing ledger entry — reuses the amount/note/date form, keeps the
  // original sign (loan vs repayment).
  const startEditEntry = (e: LoanLedgerEntry) => {
    setShowAddLoan(false);
    setShowAddPayment(false);
    setEditingEntry(e);
    setLoanAmount(String(Math.abs(e.amount)));
    setLoanNote(e.note ?? '');
    setLoanDate(e.entryDate || todayStr());
  };
  const submitEditLoan = () => {
    if (!editingEntry || !onEditLoan) return;
    const amt = parseFloat(loanAmount) || 0;
    if (amt <= 0) return;
    const signed = editingEntry.amount < 0 ? -Math.abs(amt) : Math.abs(amt);
    onEditLoan(editingEntry.id, signed, loanNote.trim(), loanDate || todayStr());
    resetLoanForms();
  };
  const loanFormOpen = showAddLoan || showAddPayment || !!editingEntry;
  // Live total shown big at the top of the modal: what's owed + bonus.
  const modalTotal = payBase + (parseFloat(bonus) || 0);
  const payDeducted = (parseFloat(loanDeduct) || 0) + advanceAmt;
  const netToPay = modalTotal - payDeducted + addAmt;
  // − Deduct / + Add live top-right, beside the dialog's X.
  const adjustButtons = (
    <>
      {([[t.deductBtn, '−', advanceOpen, () => setAdvanceOpen(o => !o)], [t.addBtn, '+', addOpen, () => setAddOpen(o => !o)]] as const).map(([label, sign, on, toggle]) => (
        <button key={sign} type="button" onClick={toggle}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${on ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-ink hover:bg-surface'}`}>
          {sign} {label}
        </button>
      ))}
    </>
  );
  /** "$6,000.00 −$100.00 deducted +$200.00 added" under the big check total. */
  const adjustLine = (gross: number, deducted: number, added: number) =>
    [fmt(gross),
      deducted > 0 ? t.adjustDeducted.replace('{{amount}}', fmt(deducted)) : '',
      added > 0 ? t.adjustAdded.replace('{{amount}}', fmt(added)) : '',
    ].filter(Boolean).join(' ');

  // Coming back from a job / arriving from Payment history: open that
  // worker's breakdown once their row exists (the prop may arrive after the
  // right period has been applied — only consume on an actual match).
  // Tracks WHICH id was consumed rather than a one-shot boolean, so a second
  // trip to the same worker's breakdown still opens it.
  const consumedDetailIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialDetailEmployeeId) { consumedDetailIdRef.current = null; return; }
    if (consumedDetailIdRef.current === initialDetailEmployeeId || !rows.length) return;
    const match = rows.find(x => x.employeeId === initialDetailEmployeeId);
    if (match) {
      setDetailRow(match);
      consumedDetailIdRef.current = initialDetailEmployeeId;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, initialDetailEmployeeId]);

  // Keep the open dialog in sync after a delete/reload refreshes the rows.
  useEffect(() => {
    setPayRow(prev => (prev ? rows.find(r => r.employeeId === prev.employeeId) ?? null : prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const paymentBadgeLabel = (payment: PayrollPaymentEntry) =>
    payment.method === 'check' && payment.checkNumber
      ? `${t.checkPrefix}${payment.checkNumber}`
      : methodLabel[payment.method];

  // Wide windows always split (the grid/list toggle is for narrower ones).
  const splitActive = wide;
  // Pane: the picked worker, kept fresh across reloads; the first one by default.
  const paneRow = splitActive ? (sortedRows.find(r => r.employeeId === detailRow?.employeeId) ?? sortedRows[0] ?? null) : null;

  // Worker breakdown — the popup on narrow screens / grid view, the right pane in split.
  const detailBody = (row: PayrollScreenRow, inPane: boolean) => (
          <>
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-lg font-bold text-ink">{row.name}</p>
                <p className="text-sm text-muted">
                  {fmt(row.pay)} · {Math.round(row.hours * 100) / 100} h
                </p>
                {paidTotal(row) > 0 ? (
                  <p className={`text-xs font-semibold mt-0.5 ${isFullyPaid(row) ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {t.paidSoFarLabel}: {fmt(paidTotal(row))}{paidHours(row) > 0 ? ` · ${Math.round(paidHours(row) * 100) / 100} h` : ''}
                  </p>
                ) : null}
              </div>
              {inPane ? (canManage ? (
                <button type="button" onClick={() => openPay(row)} disabled={busy}
                  className={`shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${(row.payments?.length ?? 0) > 0 ? 'bg-card border border-border text-ink hover:bg-surface' : 'bg-primary text-white hover:opacity-90'}`}>
                  {(row.payments?.length ?? 0) > 0
                    ? (row.payments!.length === 1 ? paymentBadgeLabel(row.payments![0]) : fmt(paidTotal(row)))
                    : t.markPaid}
                </button>
              ) : null) : (
                <button type="button" onClick={() => setDetailRow(null)} className="p-1.5 rounded-lg hover:bg-border-soft">
                  <X size={18} className="text-faint" />
                </button>
              )}
            </div>

            {/* Worked vs driven vs logged stat cards */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {([[Wrench, t.hoursWorked, row.breakdown?.workedHours ?? 0], [Truck, t.hoursDriven, row.breakdown?.drivenHours ?? 0], [Clock, t.hoursLogged, row.breakdown?.loggedHours ?? 0]] as const).map(([Icon, label, val], i) => (
                <div key={i} className="rounded-2xl border border-border-soft bg-surface p-3 text-center">
                  <Icon size={15} className="text-faint mx-auto mb-1" />
                  <p className="text-base font-bold text-ink">{val}</p>
                  <p className="text-[11px] text-faint">{label}</p>
                </div>
              ))}
            </div>

            <p className="text-sm font-bold text-muted uppercase tracking-wide mb-2">
              {t.projectsHeading}
              {row.breakdown?.jobs.length ? (
                <span className="text-ink"> · {row.breakdown.jobs.length}</span>
              ) : null}
            </p>
            {row.breakdown && row.breakdown.jobs.length > 0 ? (
              <div className={`grid grid-cols-1 ${inPane ? 'xl:grid-cols-2' : 'sm:grid-cols-2'} gap-2`}>
                {row.breakdown.jobs.map((j, i) => (
                  <div key={j.jobId ?? i} className="flex items-center gap-3 rounded-2xl border border-border-soft px-3 py-2.5">
                    <button
                      type="button"
                      disabled={!j.jobId || !onJobPress}
                      onClick={() => { if (j.jobId && onJobPress) { if (!inPane) setDetailRow(null); onJobPress(j.jobId, row.employeeId); } }}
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
            ) : (
              <p className="text-sm text-faint py-4 text-center">{t.noBreakdown}</p>
            )}
          </>
  );

  return (
    <div className="px-6 lg:px-8 pt-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Tooltip tip="back">
          <button type="button" onClick={onBack}
            className="p-2 rounded-xl hover:bg-border-soft transition-colors">
            <ChevronLeft size={18} className="text-muted" />
          </button>
        </Tooltip>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-ink">{t.title}</h1>
          <p className="text-xs text-faint">{t.subtitle}</p>
        </div>
        {onHistoryPress ? (
          <button
            type="button"
            onClick={onHistoryPress}
            className="flex items-center gap-1.5 bg-card border border-border px-3.5 py-2 rounded-xl text-sm font-semibold text-ink hover:bg-surface transition-colors"
          >
            <History size={15} className="text-ink" />
            {t.historyTitle}
          </button>
        ) : null}
        {canManage && (
          <Tooltip tip="settings">
            <button type="button" onClick={openSettings} className="p-2 rounded-xl hover:bg-border-soft transition-colors">
              <Settings size={18} className="text-muted" />
            </button>
          </Tooltip>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {/* Branch switcher (multi-location) — renders nothing for single-location
           businesses or roles locked to their home branch. */}
        {locationSwitcher ? <div>{locationSwitcher}</div> : null}

        {/* Unpaid closed periods — full-width banner; click → dialog listing them. */}
        {canManage && unpaidPeriods?.length ? (
          <button type="button" onClick={() => setUnpaidOpen(true)}
            className="w-full flex items-center gap-2 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-left hover:bg-warning/15">
            <AlertTriangle size={16} className="text-warning shrink-0" />
            <span className="flex-1 text-sm font-semibold text-warning">
              {(unpaidPeriods.length === 1 ? t.unpaidSummaryOne : t.unpaidSummaryMany).replace('{{count}}', String(unpaidPeriods.length))}
            </span>
            <span className="text-sm font-bold text-primary">{t.unpaidReview}</span>
          </button>
        ) : null}
        {unpaidOpen && unpaidPeriods?.length ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setUnpaidOpen(false)}>
            <div className="bg-card rounded-2xl w-full max-w-md max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
                <p className="text-lg font-bold text-ink">
                  {(unpaidPeriods.length === 1 ? t.unpaidSummaryOne : t.unpaidSummaryMany).replace('{{count}}', String(unpaidPeriods.length))}
                </p>
                <button type="button" onClick={() => setUnpaidOpen(false)} className="p-1 rounded-lg hover:bg-border-soft"><X size={18} className="text-faint" /></button>
              </div>
              {unpaidPeriods.map(u => (
                <button key={u.offset} type="button" onClick={() => { setUnpaidOpen(false); onPickPeriod?.(u.offset); }}
                  className="w-full flex items-center gap-3 px-5 py-3 text-left border-t border-border-soft hover:bg-surface">
                  <span className="flex-1 min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{u.label}</span>
                    <span className="block truncate text-xs text-muted">
                      {(u.count === 1 ? t.unpaidBannerOne : t.unpaidBannerMany).replace('{{period}}: ', '').replace('{{count}}', String(u.count))}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-primary">{t.unpaidReview}</span>
                  <ChevronRight size={14} className="text-faint" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {/* Period navigator */}
        <div className="flex items-center justify-between bg-card rounded-2xl border border-border-soft shadow-sm px-2 py-2">
          <Tooltip label={t.prevPeriod}>
            <button type="button" onClick={onPrevPeriod}
              className="p-2 rounded-xl hover:bg-border-soft">
              <ChevronLeft size={18} className="text-muted" />
            </button>
          </Tooltip>
          <div className="relative">
            <button type="button" onClick={() => setPeriodPickOpen(o => !o)} disabled={!onPickPeriod} title={t.pickPeriod} aria-expanded={periodPickOpen}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-semibold text-ink hover:bg-border-soft ${periodPickOpen ? 'relative z-20 bg-card ring-2 ring-primary' : ''}`}>
              {periodLabel}
              {onPickPeriod ? <ChevronDown size={14} className="text-muted" /> : null}
            </button>
            {periodPickOpen ? (
              <>
                <div className="fixed inset-0 z-10 bg-black/30" onClick={() => setPeriodPickOpen(false)} />
                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-20 w-80 max-h-[26rem] overflow-y-auto bg-card rounded-2xl border border-border-soft shadow-xl p-2" role="listbox">
                  {periodGroups.map(g => (
                    <div key={g.group} className="mb-1.5 last:mb-0">
                      <p className="text-[11px] font-semibold text-faint uppercase tracking-wide px-3 pt-2 pb-1">{g.group}</p>
                      {g.items.map(o => {
                        const sel = o.offset === periodOffset;
                        const cur = o.offset === 0;
                        return (
                          <button key={o.offset} type="button" role="option" aria-selected={sel}
                            onClick={() => { onPickPeriod?.(o.offset); setPeriodPickOpen(false); }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-left transition-colors ${sel ? 'bg-primary/10 font-bold text-primary' : 'text-ink hover:bg-surface'}`}>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${cur ? 'bg-emerald-500' : sel ? 'bg-primary' : 'bg-border'}`} />
                            <span className={`flex-1 ${cur && !sel ? 'font-semibold' : ''}`}>{o.label}</span>
                            {cur ? <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[11px] font-bold">{t.currentPeriod}</span> : null}
                            {sel ? <Check size={15} /> : null}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                  {onLoadOlderPeriods ? (
                    <button type="button" onClick={onLoadOlderPeriods}
                      className="w-full mt-1 px-3 py-2 rounded-xl text-sm font-semibold text-primary hover:bg-surface">
                      {t.olderPeriods}
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
          <Tooltip label={t.nextPeriod}>
            <button type="button" onClick={onNextPeriod}
              className="p-2 rounded-xl hover:bg-border-soft">
              <ChevronRight size={18} className="text-muted" />
            </button>
          </Tooltip>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex-1 bg-card rounded-2xl border border-border-soft shadow-sm p-3">
            <p className="text-[11px] text-faint">{t.totalHours}</p>
            <p className="text-lg font-bold text-ink">{Math.round(totalHours * 100) / 100}</p>
          </div>
          <div className="flex-1 bg-card rounded-2xl border border-border-soft shadow-sm p-3">
            <p className="text-[11px] text-faint">{t.totalPay}</p>
            <p className="text-lg font-bold text-primary tabular-nums">{fmt(totalPay)}</p>
          </div>
          <div className="flex-1 bg-card rounded-2xl border border-border-soft shadow-sm p-3">
            <p className="text-[11px] text-faint">{t.totalPending}</p>
            <p className={`text-lg font-bold ${totalPending > 0 ? 'text-amber-600' : 'text-emerald-600'} tabular-nums`}>{fmt(totalPending)}</p>
          </div>
        </div>
        {rows.length > 0 && (
          <div className="flex items-center justify-between -mt-1">
            <p className="text-xs text-faint">
              {t.paidSummary.replace('{{paid}}', String(paidCount)).replace('{{total}}', String(rows.length))}
            </p>
            <div className="flex items-center gap-2">
            {canManage && allWorkers && allWorkers.length > 0 ? (
              <button type="button" onClick={openManual}
                className="flex items-center gap-1.5 bg-card border border-border px-3 py-1.5 rounded-lg text-xs font-semibold text-ink hover:bg-surface transition-colors">
                <Banknote size={13} /> {t.manualPayBtn}
              </button>
            ) : null}
            {canManage && onAddLoan ? (
              <Tooltip tip="loans" labelled>
                <button type="button" onClick={openLoansGlobal}
                  className="flex items-center gap-1.5 bg-card border border-border px-3 py-1.5 rounded-lg text-xs font-semibold text-ink hover:bg-surface transition-colors">
                  <Landmark size={13} /> {t.loanViewBtn}
                </button>
              </Tooltip>
            ) : null}
            <div className={`inline-flex gap-1 bg-border-soft p-1 rounded-lg ${splitActive ? 'hidden' : ''}`}>
              {([['list', List], ['grid', LayoutGrid]] as const).map(([v, Icon]) => (
                <button key={v} type="button" onClick={() => changeView(v)}
                  className={`p-1.5 rounded-md transition-colors ${view === v ? 'bg-primary/15 text-primary shadow-sm' : 'text-faint hover:text-muted'}`}>
                  <Icon size={15} />
                </button>
              ))}
            </div>
            </div>
          </div>
        )}

        {/* Worker rows */}
        {loading ? (
          <SkeletonList rows={6} />
        ) : rows.length === 0 ? (
          <p className="text-sm text-faint text-center py-12">{t.empty}</p>
        ) : view === 'grid' && !splitActive ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
            {sortedRows.map(r => (
              // Whole card opens the hours breakdown; the payment buttons stop
              // propagation so their clicks don't also open it.
              <div key={r.employeeId} onClick={() => setDetailRow(r)}
                className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 flex flex-col gap-1.5 cursor-pointer hover:border-border">
                <button type="button" className="text-left group">
                  <p className="text-xs text-faint">
                    {fmt(r.payRate)}{r.payType === 'hourly' ? '/h' : ''} · {Math.round(r.hours * 100) / 100} h
                    {(r.overtimeHours ?? 0) > 0 ? ` · ${Math.round((r.overtimeHours ?? 0) * 100) / 100} h ${t.otShort}` : ''}
                  </p>
                  <p className="text-sm font-semibold text-ink truncate group-hover:text-primary mt-0.5">{r.name}</p>
                </button>
                {isPartial(r) ? (
                  <p className="text-2xl font-bold text-amber-600">
                    {fmt(checkBaseOf(r))}
                    <span className="text-xs font-semibold text-faint ml-1.5">{t.ofTotal.replace('{{total}}', fmt(r.pay))}</span>
                  </p>
                ) : overpaid(r) ? (
                  <p className="text-2xl font-bold text-amber-600" title={t.paidDiffersNote}>
                    {fmt(paidTotal(r))}
                    <span className="text-xs font-semibold text-faint ml-1.5">{t.paidTag}</span>
                  </p>
                ) : (
                  <p className="text-2xl font-bold text-primary tabular-nums">{fmt(r.pay)}</p>
                )}
                <div className="mt-auto pt-1">
                  {(r.payments?.length ?? 0) > 0 ? (
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); if (canManage) openPay(r); }}
                      disabled={!canManage}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${isPartial(r) ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:hover:bg-amber-100' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 disabled:hover:bg-emerald-100'}`}
                      title={t.methodHeading}
                    >
                      <Check size={11} />
                      <span className="text-[11px] font-semibold">
                        {isPartial(r)
                          ? `${t.partialLabel} ${fmt(paidTotal(r))}${paidHours(r) > 0 ? ` · ${Math.round(paidHours(r) * 100) / 100} h` : ''}`
                          : r.payments!.length === 1 ? paymentBadgeLabel(r.payments![0]) : fmt(paidTotal(r))}
                      </span>
                    </button>
                  ) : canManage ? (
                    <button type="button" onClick={e => { e.stopPropagation(); openPay(r); }} disabled={busy} className="text-xs font-semibold text-primary hover:underline">
                      {t.markPaid}
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={splitActive ? 'flex gap-5 items-start' : ''}>
          <div className={`bg-card rounded-2xl border border-border-soft shadow-sm overflow-hidden ${splitActive ? 'w-[420px] shrink-0' : ''}`}>
            {sortedRows.map((r, i) => (
              <div key={r.employeeId} onClick={() => setDetailRow(r)}
                className={`px-5 py-3.5 flex items-center gap-4 cursor-pointer hover:bg-surface ${i < sortedRows.length - 1 ? 'border-b border-border-soft' : ''} ${splitActive && r.employeeId === paneRow?.employeeId ? 'bg-primary/10 hover:bg-primary/10' : ''}`}>
                <button type="button" className="flex-1 min-w-0 flex items-center gap-2 text-left group">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate group-hover:text-primary">{r.name}</p>
                    <p className="text-xs text-faint">
                      {Math.round(r.hours * 100) / 100} h · {fmt(r.payRate)}{r.payType === 'hourly' ? '/h' : ''}
                      {(r.overtimeHours ?? 0) > 0 ? ` · ${Math.round((r.overtimeHours ?? 0) * 100) / 100} h ${t.otShort}` : ''}
                      {(r.driverPay ?? 0) > 0 ? ` · ${fmt(r.driverPay ?? 0)} ${t.driveShort}` : ''}
                    </p>
                  </div>
                  <Chevron size={14} className="text-faint group-hover:text-primary shrink-0" />
                </button>
                <div className="flex items-center gap-3 shrink-0">
                  {isPartial(r) ? (
                    <span className="text-right">
                      <span className="text-sm font-bold text-amber-600 tabular-nums">{fmt(checkBaseOf(r))}</span>
                      <span className="block text-[11px] text-faint">{t.ofTotal.replace('{{total}}', fmt(r.pay))}</span>
                    </span>
                  ) : overpaid(r) ? (
                    <span className="text-right" title={t.paidDiffersNote}>
                      <span className="text-sm font-bold text-amber-600 tabular-nums">{fmt(paidTotal(r))}</span>
                      <span className="block text-[11px] text-faint">{t.paidTag}</span>
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-ink tabular-nums">{fmt(r.pay)}</span>
                  )}
                  {(r.payments?.length ?? 0) > 0 ? (
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); if (canManage) openPay(r); }}
                      disabled={!canManage}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${isPartial(r) ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:hover:bg-amber-100' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 disabled:hover:bg-emerald-100'}`}
                      title={t.methodHeading}
                    >
                      <Check size={11} />
                      <span className="text-[11px] font-semibold">
                        {isPartial(r)
                          ? `${t.partialLabel} ${fmt(paidTotal(r))}${paidHours(r) > 0 ? ` · ${Math.round(paidHours(r) * 100) / 100} h` : ''}`
                          : r.payments!.length === 1 ? paymentBadgeLabel(r.payments![0]) : fmt(paidTotal(r))}
                      </span>
                    </button>
                  ) : canManage ? (
                    <button type="button" onClick={e => { e.stopPropagation(); openPay(r); }} disabled={busy} className="text-xs font-semibold text-primary hover:underline">
                      {t.markPaid}
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
          {splitActive && paneRow ? (
            <div className="flex-1 min-w-0 sticky top-4 bg-card rounded-2xl border border-border-soft shadow-sm p-6 max-h-[calc(100vh-2rem)] overflow-y-auto">
              {detailBody(paneRow, true)}
            </div>
          ) : null}
          </div>
        )}
      </div>

      {/* Manual payment dialog */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-card rounded-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto overscroll-contain" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <p className="text-lg font-bold text-ink">{t.manualPayBtn}</p>
              <div className="flex items-center gap-2">
                {adjustButtons}
                <button type="button" onClick={() => setManualOpen(false)} className="p-1.5 rounded-lg hover:bg-border-soft">
                  <X size={18} className="text-faint" />
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-4">
            <div>
            <label className="block text-sm font-semibold text-ink mb-2">{t.manualPeriodLabel}</label>
            <select
              value={manualPeriod}
              onChange={e => setManualPeriod(e.target.value)}
              className="w-full rounded-2xl border border-border bg-card px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {manualPeriods.map(pr => <option key={pr.start} value={pr.start}>{pr.label}</option>)}
            </select>
            </div>
            <div>

            <label className="block text-sm font-semibold text-ink mb-2">{t.manualWorkerLabel}</label>
            <select
              value={manualWorker}
              onChange={e => { setManualWorker(e.target.value); setManualLoanDeduct(''); }}
              className="w-full rounded-2xl border border-border bg-card px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">{t.manualSelectWorker}</option>
              {sortedWorkers.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
            </div>
            </div>

            <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">{t.methodHeading}</p>
            <div className="flex gap-2 mb-4">
              {([['cash', Banknote, t.methodCash], ['check', FileText, t.methodCheck], ['wire', Landmark, t.methodWire]] as const).map(([m, Icon, label]) => {
                const on = manualMethod === m;
                return (
                  <button key={m} type="button" onClick={() => setManualMethod(m)}
                    className={`flex-1 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 border transition-colors ${on ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}>
                    <Icon size={16} />
                    <span className="text-xs font-semibold">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mb-4 max-w-xs">
              <DatePicker label={t.paidOnLabel} value={manualPaidOn} onChange={v => setManualPaidOn(v || todayStr())} max={todayStr()} />
            </div>

            <div className={`grid gap-3 mb-4 ${manualMethod === 'check' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            {manualMethod === 'check' && (
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">{t.checkNumberLabel}</label>
                <input value={manualCheck} onChange={e => setManualCheck(e.target.value)} placeholder={t.checkNumberPlaceholder} inputMode="numeric"
                  className="w-full rounded-2xl border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">{t.amountLabel}</label>
              <input value={formatMoneyInput(manualAmount)} onBlur={() => setManualAmount(v => padMoney(v))} onChange={e => setManualAmount(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal"
                className="w-full rounded-2xl border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-2">{t.hoursCoveredLabel}</label>
              <input value={manualHours} onChange={e => setManualHours(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0" inputMode="decimal"
                className="w-full rounded-2xl border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            </div>

            {/* Loan — only when the selected worker owes something. */}
            <div className="grid sm:grid-cols-2 gap-3 mb-4 items-start">
            {manualWorker && onAddLoan && manualLoanOwed > 0 ? (
              <div className="rounded-2xl border border-border-soft bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">{t.loanTitle}</span>
                  <span className="text-sm font-bold text-amber-600 tabular-nums">{fmt(manualLoanOwed)} {t.loanOwed}</span>
                </div>
                <label className="block text-xs text-muted mt-2 mb-1">{t.loanDeductLabel}</label>
                <input value={formatMoneyInput(manualLoanDeduct)} onBlur={() => setManualLoanDeduct(v => padMoney(v))} onChange={e => setManualLoanDeduct(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                {(parseFloat(manualLoanDeduct) || 0) > 0 ? (
                  <p className="text-xs text-muted mt-1.5">{t.loanNetToPay}: <span className="font-bold text-ink tabular-nums">{fmt(manualNet)}</span></p>
                ) : null}
              </div>
            ) : null}

            {/* Quick deduct — e.g. a cash advance never logged as a loan. The
               check shrinks; the payment is still recorded at full gross. */}
            {advanceOpen ? (
              <div className="rounded-2xl border border-border-soft bg-surface p-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-muted">{t.deductAmountLabel}</label>
                  <button type="button" onClick={() => { setAdvance(''); setAdvanceReason(''); setAdvanceOpen(false); }} className="text-faint hover:text-muted" aria-label={t.deductBtn}>
                    <X size={14} />
                  </button>
                </div>
                <input value={formatMoneyInput(advance)} onBlur={() => setAdvance(v => padMoney(v))} onChange={e => setAdvance(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal" autoFocus
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
                <input value={advanceReason} onChange={e => setAdvanceReason(e.target.value)} placeholder={t.deductReasonPlaceholder}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            ) : null}
            {addOpen ? (
              <div className="rounded-2xl border border-border-soft bg-surface p-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-muted">{t.addAmountLabel}</label>
                  <button type="button" onClick={() => { setAddAmount(''); setAddReason(''); setAddOpen(false); }} className="text-faint hover:text-muted" aria-label={t.addBtn}>
                    <X size={14} />
                  </button>
                </div>
                <input value={formatMoneyInput(addAmount)} onBlur={() => setAddAmount(v => padMoney(v))} onChange={e => setAddAmount(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal" autoFocus
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
                <input value={addReason} onChange={e => setAddReason(e.target.value)} placeholder={t.addReasonPlaceholder}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            ) : null}
            </div>

            {advanceAmt > 0 || addAmt > 0 ? (
              <p className="text-sm text-muted mb-3">{t.loanNetToPay}: <span className="font-bold text-ink tabular-nums">{fmt(manualNet)}</span></p>
            ) : null}
            <button type="button" onClick={confirmManual} disabled={busy || !manualWorker || !(parseFloat(manualAmount) > 0) || manualNet < 0}
              className="w-full py-3 rounded-2xl bg-primary text-white font-semibold hover:opacity-90 disabled:opacity-50">
              {t.confirmBtn}
            </button>
          </div>
        </div>
      )}

      {/* Payroll settings modal — frequency / anchor / pay components. */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => void closeSettings()}>
          <div className="bg-card rounded-2xl w-full max-w-2xl p-6 max-h-[85vh] overflow-y-auto overscroll-contain" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <p className="text-lg font-bold text-ink">{t.settingsTitle}</p>
              <button type="button" onClick={() => void closeSettings()} className="p-1.5 rounded-lg hover:bg-border-soft">
                <X size={18} className="text-faint" />
              </button>
            </div>

            <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">{t.freqLabel}</p>
            <div className="flex gap-2 mb-4">
              {FREQS.map(f => {
                const on = f === draftFreq;
                return (
                  <button key={f} type="button" onClick={() => setDraftFreq(f)}
                    className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-colors ${on ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}>
                    {freqLabel[f]}
                  </button>
                );
              })}
            </div>

            {draftFreq === 'custom' ? (
              <label className="block text-xs text-muted mb-4">
                {t.customDaysLabel}
                <input
                  type="number" min="1" max="90"
                  value={draftCustomDays}
                  onChange={e => setDraftCustomDays(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            ) : null}

            <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">{t.anchorLabel}</p>
            <DatePicker value={draftAnchor} onChange={setDraftAnchor} />
            <p className="text-[11px] text-faint mt-1.5 mb-4">{t.anchorHint}</p>

            <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">{t.componentsHeading}</p>
            <div className="rounded-2xl border border-border-soft p-4 flex flex-col gap-3 mb-5">
              <p className="text-sm font-medium text-ink">{t.driverHeading}</p>
              <div className="flex gap-2">
                {([['same', t.driverSame], ['rate', t.driverRate], ['flat', t.driverFlat]] as [DriverPayMode, string][]).map(([m, label]) => (
                  <button key={m} type="button"
                    onClick={() => setDraftConfig({ ...draftConfig, driver: { ...draftConfig.driver, mode: m } })}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      draftConfig.driver.mode === m ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
              {draftConfig.driver.mode !== 'same' ? (
                <label className="text-xs text-muted">
                  {draftConfig.driver.mode === 'rate' ? t.driverRateLabel : t.driverFlatLabel}
                  <input
                    type="number" min="0" step="0.01"
                    value={draftConfig.driver.mode === 'rate' ? draftConfig.driver.rate : draftConfig.driver.flat}
                    onChange={e => {
                      const v = parseFloat(e.target.value) || 0;
                      setDraftConfig({
                        ...draftConfig,
                        driver: { ...draftConfig.driver, ...(draftConfig.driver.mode === 'rate' ? { rate: v } : { flat: v }) },
                      });
                    }}
                    className="mt-1 w-full rounded-xl border border-border px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </label>
              ) : null}
            </div>

            <div className="rounded-2xl border border-border-soft p-4 flex flex-col gap-3 mb-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink">{t.formulaHeading}</p>
                {draftConfig.formula ? (
                  <button
                    type="button"
                    onClick={() => setDraftConfig(c => ({ ...c, formula: null }))}
                    className="px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-muted hover:bg-surface hover:border-border transition-colors"
                  >
                    {t.formulaRemove}
                  </button>
                ) : null}
              </div>
              {!draftConfig.formula ? (
                <>
                  <p className="text-xs text-faint">{t.formulaStandardHint}</p>
                  <button
                    type="button"
                    onClick={() => setDraftConfig(c => ({ ...c, formula: [] }))}
                    className="w-full py-2 rounded-xl border border-dashed border-border text-sm font-semibold text-muted hover:border-primary hover:text-primary transition-colors"
                  >
                    {t.formulaCreate}
                  </button>
                </>
              ) : (
                <>
                  <div className="min-h-[52px] rounded-xl bg-surface border border-border-soft p-2 flex flex-wrap items-center gap-1.5">
                    {draftConfig.formula.length === 0 ? (
                      <p className="text-xs text-faint px-1">{t.formulaEmpty}</p>
                    ) : (
                      draftConfig.formula.map((tok, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => removeTok(i)}
                          title={t.formulaBuildHint}
                          className={`px-2 py-1 rounded-lg text-xs font-semibold border transition-colors hover:border-red-300 hover:text-red-500 ${
                            tok.t === 'op' || tok.t === 'lp' || tok.t === 'rp'
                              ? 'bg-card border-border text-ink'
                              : tok.t === 'num'
                                ? 'bg-card border-border text-ink'
                                : 'bg-primary/10 border-primary/30 text-primary'
                          }`}
                        >
                          {tokLabel(tok)}
                        </button>
                      ))
                    )}
                  </div>
                  {formulaError ? <p className="text-xs text-red-500">{t.formulaInvalid}</p> : (
                    <p className="text-[11px] text-faint">{t.formulaBuildHint}</p>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {(['+', '-', '*', '/'] as const).map(op => (
                      <button key={op} type="button" onClick={() => pushTok({ t: 'op', v: op })}
                        className="w-9 h-8 rounded-lg border border-border text-sm font-bold text-ink hover:bg-surface">
                        {OP_SYMBOLS[op]}
                      </button>
                    ))}
                    <button type="button" onClick={() => pushTok({ t: 'lp' })} className="w-9 h-8 rounded-lg border border-border text-sm font-bold text-ink hover:bg-surface">(</button>
                    <button type="button" onClick={() => pushTok({ t: 'rp' })} className="w-9 h-8 rounded-lg border border-border text-sm font-bold text-ink hover:bg-surface">)</button>
                    <input
                      type="number"
                      value={numEntry}
                      onChange={e => setNumEntry(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addNumEntry(); } }}
                      placeholder={t.formulaNumberPlaceholder}
                      className="w-24 h-8 rounded-lg border border-border px-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <button type="button" onClick={addNumEntry} disabled={!numEntry}
                      className="h-8 px-3 rounded-lg border border-border text-xs font-semibold text-ink hover:bg-surface disabled:opacity-40">
                      {t.formulaAddNumber}
                    </button>
                  </div>

                  <p className="text-[11px] font-semibold text-faint uppercase tracking-wide">{t.formulaVarsHeading}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {FORMULA_VARS.map(k => (
                      <button key={k} type="button" onClick={() => pushTok({ t: 'var', k: k as FormulaVar })}
                        title={t.formulaVarDescs[k]}
                        className="px-2 py-1 rounded-lg bg-primary/5 border border-primary/20 text-xs font-semibold text-primary hover:bg-primary/10">
                        {t.formulaVarNames[k]}
                      </button>
                    ))}
                  </div>
                  {formulaFields && formulaFields.emp.length > 0 ? (
                    <>
                      <p className="text-[11px] font-semibold text-faint uppercase tracking-wide">{t.formulaEmpFieldsHeading}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {fieldChips(formulaFields.emp).map(c => (
                          <button key={`${c.key}=${c.eq ?? ''}`} type="button"
                            onClick={() => pushTok({ t: 'ecf', k: c.key, label: c.label, ...(c.eq !== undefined ? { eq: c.eq } : {}) })}
                            title={c.eq !== undefined ? t.formulaEcfMatchDesc : t.formulaEcfDesc}
                            className="px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-200 text-xs font-semibold text-amber-700 hover:bg-amber-100">
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : null}
                  {formulaFields && formulaFields.job.length > 0 ? (
                    <>
                      <p className="text-[11px] font-semibold text-faint uppercase tracking-wide">{t.formulaJobFieldsHeading}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {fieldChips(formulaFields.job).map(c => (
                          <button key={`${c.key}=${c.eq ?? ''}`} type="button"
                            onClick={() => pushTok({ t: 'jcf', k: c.key, label: c.label, ...(c.eq !== undefined ? { eq: c.eq } : {}) })}
                            title={c.eq !== undefined ? t.formulaJcfCountDesc : t.formulaJcfDesc}
                            className="px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100">
                            {c.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-faint">{t.formulaJobFieldHint}</p>
                    </>
                  ) : null}
                  {draftConfig.formula.length > 0 ? (
                    <button type="button" onClick={() => setDraftConfig(c => ({ ...c, formula: [] }))}
                      className="self-start text-xs font-semibold text-faint hover:text-red-500">
                      {t.formulaClear}
                    </button>
                  ) : null}
                </>
              )}
            </div>

            <button type="button" onClick={saveSettings} className="w-full py-3 rounded-2xl bg-primary text-white font-semibold hover:opacity-90">
              {t.saveBtn}
            </button>
          </div>
        </div>
      )}

      {/* Mark-paid modal */}
      {payRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-card rounded-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto overscroll-contain" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-end gap-2 mb-1">
              {adjustButtons}
              <button type="button" onClick={() => setPayRow(null)} className="p-1.5 rounded-lg hover:bg-border-soft">
                <X size={18} className="text-faint" />
              </button>
            </div>
            <div className="mb-4">
              <div className="text-center">
                <p className="text-base font-semibold text-ink">{payRow.name}</p>
                <p className="text-3xl font-bold text-primary mt-1 tabular-nums">{fmt(netToPay)}</p>
                {payDeducted > 0 || addAmt > 0 ? (
                  <p className="text-xs text-muted mt-0.5 tabular-nums">{adjustLine(modalTotal, payDeducted, addAmt)}</p>
                ) : null}
                <p className="text-sm text-faint mt-0.5">{checkHoursOf(payRow)} h</p>
                {componentsText(checkComponentsOf(payRow)) ? (
                  <p className="text-xs text-faint mt-0.5">{componentsText(checkComponentsOf(payRow))}</p>
                ) : null}
              </div>
            </div>

            {needsPayAmount ? (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-ink mb-2">{t.amountLabel}</label>
                <input value={formatMoneyInput(payAmount)} onBlur={() => setPayAmount(v => padMoney(v))} onChange={e => setPayAmount(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal" autoFocus
                  className="w-full rounded-2xl border border-primary bg-card px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            ) : null}

            {(payRow.payments ?? []).length > 0 && (
              <div className="mb-4">
                <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">{t.alreadyPaidLabel}</p>
                <div className="rounded-xl border border-border-soft overflow-hidden">
                  {(payRow.payments ?? []).map((pmt, i) => (
                    <div key={pmt.id} className={`px-3 py-2 flex items-center gap-2 ${i < (payRow.payments?.length ?? 0) - 1 ? 'border-b border-border-soft' : ''}`}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-ink tabular-nums">{fmt(pmt.grossPay)}</p>
                        <p className="text-[11px] text-faint">
                          {pmt.hours ? `${Math.round(pmt.hours * 100) / 100} h · ` : ''}
                          {paymentBadgeLabel(pmt)}
                          {pmt.paidAt ? ` · ${fmtDay(pmt.paidAt)}` : ''}
                          {componentsText(pmt.components) ? ` · ${componentsText(pmt.components)}` : ''}
                        </p>
                        {pmt.deducted || pmt.added ? (
                          <p className="text-[11px] font-semibold text-amber-600">
                            {[
                              pmt.deducted ? t.adjustDeducted.replace('{{amount}}', fmt(pmt.deducted)) : '',
                              pmt.added ? t.adjustAdded.replace('{{amount}}', fmt(pmt.added)) : '',
                              `${t.loanNetToPay} ${fmt(pmt.grossPay - (pmt.deducted ?? 0) + (pmt.added ?? 0))}`,
                              pmt.adjustNote ?? '',
                            ].filter(Boolean).join(' · ')}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void confirm({
                            message: t.voidConfirm.replace('{{name}}', payRow.name).replace('{{amount}}', fmt(pmt.grossPay)).replace('{{check}}', pmt.checkNumber ? ` · ${t.checkPrefix}${pmt.checkNumber}` : ''),
                            title: t.voidPayment,
                            confirmText: t.voidPayment,
                            destructive: true,
                          }).then(ok => { if (ok) onDeletePayment(pmt.id); });
                        }}
                        disabled={busy}
                        title={t.voidPayment}
                        aria-label={t.voidPayment}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-500/10"
                      >
                        <Ban size={15} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void confirm({ message: t.clearPaymentsConfirm.replace('{{name}}', payRow.name), destructive: true }).then(ok => { if (ok) onClearPayments(payRow.employeeId); });
                  }}
                  disabled={busy}
                  className="mt-2 text-xs font-semibold text-red-500 hover:text-red-700 hover:underline"
                >
                  {t.clearPaymentsLabel}
                </button>
              </div>
            )}

            <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">{t.methodHeading}</p>
            <div className="flex gap-2 mb-4">
              {([['cash', Banknote, t.methodCash], ['check', FileText, t.methodCheck], ['wire', Landmark, t.methodWire]] as const).map(([m, Icon, label]) => {
                const on = method === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`flex-1 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 border transition-colors ${on ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}
                  >
                    <Icon size={16} />
                    <span className="text-xs font-semibold">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mb-4 max-w-xs">
              <DatePicker label={t.paidOnLabel} value={paidOn} onChange={v => setPaidOn(v || todayStr())} max={todayStr()} />
            </div>

            <div className="grid sm:grid-cols-2 gap-3 mb-4">
            {method === 'check' && (
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">{t.checkNumberLabel}</label>
                <input
                  value={checkNumber}
                  onChange={e => setCheckNumber(e.target.value)}
                  placeholder={t.checkNumberPlaceholder}
                  inputMode="numeric"
                  className="w-full rounded-2xl border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}


            <div>
              <label className="block text-sm font-semibold text-ink mb-2">{t.bonusLabel}</label>
              <input
                value={formatMoneyInput(bonus)} onBlur={() => setBonus(v => padMoney(v))}
                onChange={e => setBonus(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))}
                placeholder="0.00"
                inputMode="decimal"
                className="w-full rounded-2xl border border-border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            </div>

            {/* Loan tracker — balance + deduct from this check. Full history /
               add / delete lives in the loans dialog. */}
            <div className="grid sm:grid-cols-2 gap-3 mb-4 items-start">
            {payRow && onAddLoan ? (
              <div className="rounded-2xl border border-border-soft bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">{t.loanTitle}</span>
                  <span className={`text-sm font-bold ${loanBalanceOf(payRow.employeeId) > 0 ? 'text-amber-600' : 'text-faint'}`}>
                    {fmt(loanBalanceOf(payRow.employeeId))} {t.loanOwed}
                  </span>
                </div>
                {loanBalanceOf(payRow.employeeId) > 0 ? (
                  <div className="mt-2">
                    <label className="block text-xs text-muted mb-1">{t.loanDeductLabel}</label>
                    <input value={formatMoneyInput(loanDeduct)} onBlur={() => setLoanDeduct(v => padMoney(v))} onChange={e => setLoanDeduct(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal"
                      className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                    {(parseFloat(loanDeduct) || 0) > 0 ? (
                      <p className="text-xs text-muted mt-1.5">{t.loanNetToPay}: <span className="font-bold text-ink tabular-nums">{fmt(netToPay)}</span></p>
                    ) : null}
                  </div>
                ) : null}
                <button type="button" onClick={openLoans} className="mt-2 text-xs font-semibold text-primary hover:underline">{t.loanViewBtn}</button>
              </div>
            ) : null}

            {/* Quick deduct — e.g. a cash advance never logged as a loan. The
               check shrinks; the payment is still recorded at full gross. */}
            {advanceOpen ? (
              <div className="rounded-2xl border border-border-soft bg-surface p-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-muted">{t.deductAmountLabel}</label>
                  <button type="button" onClick={() => { setAdvance(''); setAdvanceReason(''); setAdvanceOpen(false); }} className="text-faint hover:text-muted" aria-label={t.deductBtn}>
                    <X size={14} />
                  </button>
                </div>
                <input value={formatMoneyInput(advance)} onBlur={() => setAdvance(v => padMoney(v))} onChange={e => setAdvance(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal" autoFocus
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
                <input value={advanceReason} onChange={e => setAdvanceReason(e.target.value)} placeholder={t.deductReasonPlaceholder}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            ) : null}
            {addOpen ? (
              <div className="rounded-2xl border border-border-soft bg-surface p-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-muted">{t.addAmountLabel}</label>
                  <button type="button" onClick={() => { setAddAmount(''); setAddReason(''); setAddOpen(false); }} className="text-faint hover:text-muted" aria-label={t.addBtn}>
                    <X size={14} />
                  </button>
                </div>
                <input value={formatMoneyInput(addAmount)} onBlur={() => setAddAmount(v => padMoney(v))} onChange={e => setAddAmount(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder="0.00" inputMode="decimal" autoFocus
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
                <input value={addReason} onChange={e => setAddReason(e.target.value)} placeholder={t.addReasonPlaceholder}
                  className="mt-2 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            ) : null}
            </div>

            <button type="button" onClick={confirmPay} disabled={busy || modalTotal <= 0 || netToPay < 0} className="w-full py-3 rounded-2xl bg-primary text-white font-semibold hover:opacity-90 disabled:opacity-50">
              {t.confirmBtn}
            </button>
          </div>

          {/* Loans dialog — history, back-dated add, per-entry delete. */}
          {payRow && showLoans ? (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4" onClick={e => { e.stopPropagation(); setShowLoans(false); }}>
              <div className="bg-card rounded-2xl w-full max-w-md p-6 max-h-[85vh] overflow-y-auto overscroll-contain" onClick={e => e.stopPropagation()}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-lg font-bold text-ink">{t.loanHistoryTitle}</p>
                    <p className={`text-sm font-semibold ${loanBalanceOf(payRow.employeeId) > 0 ? 'text-amber-600' : 'text-faint'}`}>
                      {fmt(loanBalanceOf(payRow.employeeId))} {t.loanOwed}
                    </p>
                  </div>
                  <button type="button" onClick={() => setShowLoans(false)} className="p-1 rounded-lg hover:bg-border-soft"><X size={20} /></button>
                </div>

                {showAddLoan || editingEntry ? (
                  <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-border-soft bg-surface p-3">
                    <p className="text-sm font-semibold text-ink">{editingEntry ? t.loanEditTitle : t.loanNewTitle}</p>
                    <input value={formatMoneyInput(loanAmount)} onBlur={() => setLoanAmount(v => padMoney(v))} onChange={e => setLoanAmount(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder={t.loanAmountPlaceholder} inputMode="decimal"
                      className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                    <input value={loanNote} onChange={e => setLoanNote(e.target.value)} placeholder={t.loanNotePlaceholder}
                      className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                    <DatePicker label={t.loanDateLabel} value={loanDate} onChange={setLoanDate} />
                    <div className="flex gap-2 mt-1">
                      <button type="button" onClick={resetLoanForms} className="flex-1 py-2 rounded-xl bg-border-soft text-sm font-semibold text-muted hover:bg-border">{full.common.buttons.cancel}</button>
                      <button type="button" onClick={editingEntry ? submitEditLoan : submitAddLoan} disabled={(parseFloat(loanAmount) || 0) <= 0} className="flex-1 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50">{t.loanSaveBtn}</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => { setLoanAmount(''); setLoanNote(''); setLoanDate(todayStr()); setShowAddLoan(true); }}
                    className="mb-4 w-full py-2.5 rounded-xl bg-primary/10 text-sm font-semibold text-primary hover:bg-primary/20">+ {t.addLoanBtn}</button>
                )}

                {loanEntriesOf(payRow.employeeId).length === 0 ? (
                  <p className="text-sm text-faint text-center py-6">{t.loanEmpty}</p>
                ) : (
                  <div className="divide-y divide-border-soft">
                    {loanEntriesOf(payRow.employeeId).map(e => {
                      const isLoan = e.amount >= 0;
                      return (
                        <div key={e.id} className="flex items-center gap-3 py-2.5">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-ink">
                              <span className={isLoan ? 'text-amber-600' : 'text-emerald-600'}>{isLoan ? t.loanGivenLabel : t.loanPaymentLabel}</span>
                              {'  '}{isLoan ? '+' : '−'}{fmt(Math.abs(e.amount))}
                            </p>
                            <p className="text-xs text-faint truncate">
                              {new Date(`${e.entryDate}T00:00:00`).toLocaleDateString(full.dashboard.dateLocale, { month: 'short', day: 'numeric', year: 'numeric' })}
                              {e.note ? ` · ${e.note}` : ''}
                            </p>
                          </div>
                          {onEditLoan ? (
                            <button type="button" onClick={() => startEditEntry(e)} className="p-1.5 rounded-lg hover:bg-border-soft text-muted"><Pencil size={15} /></button>
                          ) : null}
                          {onDeleteLoan ? (
                            <button type="button" onClick={() => onDeleteLoan(e.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-400"><Trash2 size={16} /></button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Worker hours breakdown */}
      {detailRow && !splitActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setDetailRow(null)}>
          <div className="bg-card rounded-2xl w-full max-w-2xl p-6 max-h-[85vh] overflow-y-auto overscroll-contain" onClick={e => e.stopPropagation()}>
            {detailBody(detailRow, false)}
          </div>
        </div>
      )}

      {/* Loans directory — header entry point; reaches every worker incl.
         ex-workers. Search to find anyone, click to view/add/delete their loans. */}
      {loansOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setLoansOpen(false)}>
          <div className="bg-card rounded-2xl w-full max-w-md p-6 h-[75vh] flex flex-col" onClick={e => e.stopPropagation()}>
            {loanWorkerId ? (
              <>
                <div className="flex items-center gap-2 mb-4">
                  <button type="button" onClick={() => setLoanWorkerId(null)} className="p-1 rounded-lg hover:bg-border-soft"><ChevronLeft size={20} /></button>
                  <div className="flex-1 min-w-0">
                    <p className="text-lg font-bold text-ink truncate">{loanNameOf(loanWorkerId)}</p>
                    <p className={`text-sm font-semibold ${loanBalanceOf(loanWorkerId) > 0 ? 'text-amber-600' : 'text-faint'}`}>
                      {fmt(loanBalanceOf(loanWorkerId))} {t.loanOwed}
                    </p>
                  </div>
                  <button type="button" onClick={() => setLoansOpen(false)} className="p-1 rounded-lg hover:bg-border-soft"><X size={20} /></button>
                </div>

                {loanFormOpen ? (
                  <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-border-soft bg-surface p-3">
                    <p className="text-sm font-semibold text-ink">{editingEntry ? t.loanEditTitle : showAddPayment ? t.loanPaymentNewTitle : t.loanNewTitle}</p>
                    <input value={formatMoneyInput(loanAmount)} onBlur={() => setLoanAmount(v => padMoney(v))} onChange={e => setLoanAmount(e.target.value.replace(/,/g, '').replace(/[^0-9.]/g, ''))} placeholder={t.loanAmountPlaceholder} inputMode="decimal"
                      className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                    <input value={loanNote} onChange={e => setLoanNote(e.target.value)} placeholder={t.loanNotePlaceholder}
                      className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                    <DatePicker label={t.loanDateLabel} value={loanDate} onChange={setLoanDate} />
                    <div className="flex gap-2 mt-1">
                      <button type="button" onClick={resetLoanForms} className="flex-1 py-2 rounded-xl bg-border-soft text-sm font-semibold text-muted hover:bg-border">{full.common.buttons.cancel}</button>
                      <button type="button" onClick={editingEntry ? submitEditLoan : showAddPayment ? submitAddPayment : submitAddLoan} disabled={(parseFloat(loanAmount) || 0) <= 0}
                        className={`flex-1 py-2 rounded-xl text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 ${showAddPayment ? 'bg-emerald-600' : 'bg-primary'}`}>{t.loanSaveBtn}</button>
                    </div>
                  </div>
                ) : (
                  <div className="mb-4 flex gap-2">
                    <button type="button" onClick={() => { resetLoanForms(); setShowAddLoan(true); }}
                      className="flex-1 py-2.5 rounded-xl bg-primary/10 text-sm font-semibold text-primary hover:bg-primary/20">+ {t.addLoanBtn}</button>
                    {onLoanRepayment ? (
                      <button type="button" onClick={() => { resetLoanForms(); setShowAddPayment(true); }}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500/10 text-sm font-semibold text-emerald-700 hover:bg-emerald-100">{t.recordPaymentBtn}</button>
                    ) : null}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto -mx-1 px-1">
                {loanEntriesOf(loanWorkerId).length === 0 ? (
                  <p className="text-sm text-faint text-center py-6">{t.loanEmpty}</p>
                ) : (
                  <div className="divide-y divide-border-soft">
                    {loanEntriesOf(loanWorkerId).map(e => {
                      const isLoan = e.amount >= 0;
                      return (
                        <div key={e.id} className="flex items-center gap-3 py-2.5">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-ink">
                              <span className={isLoan ? 'text-amber-600' : 'text-emerald-600'}>{isLoan ? t.loanGivenLabel : t.loanPaymentLabel}</span>
                              {'  '}{isLoan ? '+' : '−'}{fmt(Math.abs(e.amount))}
                            </p>
                            <p className="text-xs text-faint truncate">
                              {new Date(`${e.entryDate}T00:00:00`).toLocaleDateString(full.dashboard.dateLocale, { month: 'short', day: 'numeric', year: 'numeric' })}
                              {e.note ? ` · ${e.note}` : ''}
                            </p>
                          </div>
                          {onEditLoan ? (
                            <button type="button" onClick={() => startEditEntry(e)} className="p-1.5 rounded-lg hover:bg-border-soft text-muted"><Pencil size={15} /></button>
                          ) : null}
                          {onDeleteLoan ? (
                            <button type="button" onClick={() => onDeleteLoan(e.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-400"><Trash2 size={16} /></button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
                </div>
              </>
            ) : loanPickMode ? (
              <>
                <div className="flex items-center gap-2 mb-4">
                  <button type="button" onClick={() => setLoanPickMode(false)} className="p-1 rounded-lg hover:bg-border-soft"><ChevronLeft size={20} /></button>
                  <p className="flex-1 text-lg font-bold text-ink">{t.loanPickTitle}</p>
                  <button type="button" onClick={() => setLoansOpen(false)} className="p-1 rounded-lg hover:bg-border-soft"><X size={20} /></button>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 mb-3">
                  <Search size={16} className="text-faint" />
                  <input value={loanSearch} onChange={e => setLoanSearch(e.target.value)} placeholder={t.loanSearchPlaceholder}
                    className="flex-1 text-sm focus:outline-none" />
                </div>
                <div className="flex-1 overflow-y-auto -mx-1 px-1">
                {loanPickList.length === 0 ? (
                  <p className="text-sm text-faint text-center py-6">{t.loanNoWorkerFound}</p>
                ) : (
                  <div className="divide-y divide-border-soft">
                    {loanPickList.map(w => (
                      <button key={w.id} type="button" onClick={() => selectLoanWorker(w.id, true)}
                        className="w-full flex items-center gap-3 py-3 text-left hover:bg-surface rounded-lg px-1">
                        <span className="flex-1 min-w-0 text-sm font-semibold text-ink truncate">{w.name}</span>
                        {loanBalanceOf(w.id) > 0 ? <span className="text-xs font-semibold text-amber-600 tabular-nums">{fmt(loanBalanceOf(w.id))}</span> : null}
                        <Chevron size={16} className="text-faint" />
                      </button>
                    ))}
                  </div>
                )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-lg font-bold text-ink">{t.loanHistoryTitle}</p>
                  <button type="button" onClick={() => setLoansOpen(false)} className="p-1 rounded-lg hover:bg-border-soft"><X size={20} /></button>
                </div>
                <button type="button" onClick={startAddLoanPicker}
                  className="mb-3 w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:opacity-90">+ {t.addLoanBtn}</button>
                {(loanDirectory.length > 0 || loanSearch.trim()) ? (
                  <div className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 mb-3">
                    <Search size={16} className="text-faint" />
                    <input value={loanSearch} onChange={e => setLoanSearch(e.target.value)} placeholder={t.loanSearchPlaceholder}
                      className="flex-1 text-sm focus:outline-none" />
                  </div>
                ) : null}
                <div className="flex-1 overflow-y-auto -mx-1 px-1">
                {loanDirectory.length === 0 ? (
                  <p className="text-sm text-faint text-center py-6">{loanSearch.trim() ? t.loanNoWorkerFound : t.loanEmpty}</p>
                ) : (
                  <div className="divide-y divide-border-soft">
                    {loanDirectory.map(w => (
                      <button key={w.id} type="button" onClick={() => selectLoanWorker(w.id)}
                        className="w-full flex items-center gap-3 py-3 text-left hover:bg-surface rounded-lg px-1">
                        <span className="flex-1 min-w-0 text-sm font-semibold text-ink truncate">{w.name}</span>
                        <span className={`text-sm font-bold ${loanBalanceOf(w.id) > 0 ? 'text-amber-600' : 'text-faint'} tabular-nums`}>{fmt(loanBalanceOf(w.id))}</span>
                        <Chevron size={16} className="text-faint" />
                      </button>
                    ))}
                  </div>
                )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
