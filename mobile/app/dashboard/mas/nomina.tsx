import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePullRefresh } from '@amixos/shared/ui/usePullRefresh';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { markSectionVisitor } from '@/lib/sectionEntry';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/lib/i18n/LangProvider';
import { localizeTemplates } from '@amixos/shared/lib/fieldTemplates';
import { Alert } from 'react-native';
import { haptics } from '@amixos/shared/lib/haptics';
import {
  PayrollScreen,
  type PayrollScreenRow,
  type LoanLedgerEntry,
} from '@amixos/shared/screens/dashboard/PayrollScreen';
import { fetchPreferredPayMethod, type PreferredPayMethod } from '@amixos/shared/lib/payMethod';
import {
  checkAdjustmentFields,
  loanRepaymentRow,
  type PayAdjustments,
  getPayrollPeriod,
  computePayrollRowsFromAggregates,
  normalizePayrollConfig,
  type PayrollConfig,
  type PayrollAggregate,
  type PayrollBreakdown,
  normalizeFrequency,
  parsePayrollAnchor,
  type PayrollFrequency,
} from '@amixos/shared/lib/payroll';
import { formulaJobFieldRefs, type FormulaFieldDef } from '@amixos/shared/lib/payrollFormula';
import { logAudit } from '@amixos/shared/lib/audit';
import { todayLocalISO } from '@amixos/shared/lib/format';
import { findUnpaidPeriods, type UnpaidPeriod } from '@amixos/shared/lib/payrollUnpaid';
import { fetchEmployeeLocations, employeeIdsAtLocation, type EmployeeLocation } from '@amixos/shared/lib/locations';
import { LocationSwitcher } from '@/components/LocationSwitcher';

interface PaymentRow {
  id: string;
  employee_id: string | null;
  method: string;
  check_number: string | null;
  bonus?: number | null;
  gross_pay?: number | null;
  hours?: number | null;
  created_at?: string | null;
  components?: Record<string, number> | null;
  check_deducted?: number | null;
  check_added?: number | null;
  check_adjust_note?: string | null;
  voided_at?: string | null;
}

export default function NominaRoute() {
  const router = useRouter();
  const supabase = createSupabaseClient();
  const { business, user, currentRole, activeLocationId, refetchBusiness } = useApp();
  const { t, locale } = useLang();
  const dateLocale = t.dashboard.dateLocale;
  const canManage = currentRole === 'owner' || currentRole === 'admin';

  const [frequency, setFrequency] = useState<PayrollFrequency>(normalizeFrequency(business?.payroll_frequency));
  const [anchorDate, setAnchorDate] = useState<string | null>(business?.payroll_anchor_date ?? null);
  const [customDays, setCustomDays] = useState<number | null>((business as { payroll_custom_days?: number | null } | null)?.payroll_custom_days ?? null);
  const [offset, setOffset] = useState(0);
  // Arriving from Payment history: ?worker= opens that breakdown, ?period=
  // jumps to that pay period first.
  const { worker: workerParam, period: periodParam } = useLocalSearchParams<{ worker?: string; period?: string }>();
  const [periodApplied, setPeriodApplied] = useState(!periodParam);
  useEffect(() => {
    if (!periodParam || periodApplied || !business) return;
    const anchor = parsePayrollAnchor(anchorDate);
    for (let k = 0; k >= -1040; k--) {
      if (getPayrollPeriod(frequency, new Date(), k, anchor, customDays).startStr === periodParam) {
        setOffset(k);
        break;
      }
    }
    setPeriodApplied(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodParam, periodApplied, business?.id, frequency, anchorDate]);
  // Per-employee aggregated inputs from the payroll_period_inputs RPC
  // (migration 186) — the pay phase runs client-side on top of these.
  type AggInput = PayrollAggregate & { active: boolean; breakdown: PayrollBreakdown };
  const [inputs, setInputs] = useState<AggInput[]>([]);
  const employees = useMemo(
    () => inputs.map(i => ({ ...i.employee, active: i.active })),
    [inputs],
  );
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loanBalances, setLoanBalances] = useState<Record<string, number>>({});
  const [loanEntries, setLoanEntries] = useState<Record<string, LoanLedgerEntry[]>>({});
  // Preselect the method this business actually uses, instead of making
  // everyone re-pick away from 'check' on every single payment.
  const [payMethodDefault, setPayMethodDefault] = useState<PreferredPayMethod>('check');
  useEffect(() => {
    if (!business?.id) return;
    let active = true;
    void fetchPreferredPayMethod(supabase, business.id)
      .then(m => { if (active) setPayMethodDefault(m); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [empLocations, setEmpLocations] = useState<EmployeeLocation[]>([]);

  useEffect(() => { setFrequency(normalizeFrequency(business?.payroll_frequency)); }, [business?.payroll_frequency]);
  useEffect(() => { setAnchorDate(business?.payroll_anchor_date ?? null); }, [business?.payroll_anchor_date]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setCustomDays((business as { payroll_custom_days?: number | null } | null)?.payroll_custom_days ?? null); }, [business]);

  const period = useMemo(
    () => getPayrollPeriod(frequency, new Date(), offset, parsePayrollAnchor(anchorDate), customDays),
    [frequency, offset, anchorDate, customDays],
  );

  const labelFor = (p: { start: Date; end: Date }) => {
    // Calendar-month label only when monthly with no anchor; otherwise show the range.
    if (frequency === 'monthly' && !anchorDate) {
      return p.start.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' });
    }
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    return `${p.start.toLocaleDateString(dateLocale, opts)} – ${p.end.toLocaleDateString(dateLocale, { ...opts, year: 'numeric' })}`;
  };
  const periodLabel = useMemo(() => labelFor(period), [frequency, anchorDate, period, dateLocale]); // eslint-disable-line react-hooks/exhaustive-deps
  // Period picker: the current period back ~13 months (jump instead of tapping ‹ repeatedly).
  // The picker lists back to Jan 1 of (this year − pickerYears); "Show older periods" adds a year — no fixed limit.
  const [pickerYears, setPickerYears] = useState(2);
  const periodOptions = useMemo(() => {
    const stop = new Date(new Date().getFullYear() - pickerYears, 0, 1);
    const out: { offset: number; label: string; group: string }[] = [];
    for (let o = 0; o > -5000; o--) { // cap = runaway guard only
      const p = getPayrollPeriod(frequency, new Date(), o, parsePayrollAnchor(anchorDate), customDays);
      if (p.end < stop) break;
      out.push({ offset: o, label: labelFor(p), group: p.end.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' }) });
    }
    return out;
  }, [frequency, anchorDate, customDays, dateLocale, pickerYears]); // eslint-disable-line react-hooks/exhaustive-deps

  // Job custom-field keys the active pay formula reads — the inputs RPC only
  // collects raw values for these; a formula edit that references NEW keys
  // triggers a refetch (the key list is a load dependency below).
  const jcfKeys = useMemo(() => {
    const cfg = normalizePayrollConfig(business?.payroll_config);
    const refs = cfg.formula ? formulaJobFieldRefs(cfg.formula) : [];
    return Array.from(new Set(refs.map(r => r.k))).sort();
  }, [business?.payroll_config]);
  const jcfKeysStr = jcfKeys.join(',');

  // Closed periods where someone earned pay but nothing is recorded (banner).
  // Re-checked whenever this screen's payments reload (e.g. after Mark paid).
  const [unpaid, setUnpaid] = useState<UnpaidPeriod[]>([]);

  const load = useCallback(async () => {
    if (!business) return;
    setLoading(true);
    const bid = business.id;
    // 2 RPCs (migration 186) replace 5 whole/period-table downloads: the
    // server aggregates hours per employee; pay math runs client-side.
    const [inputsRes, ledgerRes, adjRes] = await Promise.all([
      supabase.rpc('payroll_period_inputs', {
        p_business_id: bid, p_start: period.startStr, p_end: period.endStr,
        p_jcf_keys: jcfKeys.length ? jcfKeys : null,
      }),
      supabase.rpc('payroll_period_ledger', {
        p_business_id: bid, p_start: period.startStr, p_end: period.endStr,
      }),
      // shortcut: the ledger RPC (186) predates check adjustments (277); fetched beside it until the RPC is updated.
      // '*': voided_at (285) / check_* (277) may not exist yet — never break the load on a missing column.
      supabase.from('payroll_payments').select('*')
        .eq('business_id', bid).lte('period_start', period.endStr).gte('period_end', period.startStr).limit(1000),
    ]);
    if (!inputsRes.error) {
      type Raw = {
        employee_id: string; first_name: string; last_name: string;
        pay_rate: number | string; pay_type: string; active: boolean | null;
        overtime_eligible: boolean | null; overtime_threshold: number | string | null;
        overtime_multiplier: number | string | null; custom_fields: Record<string, unknown> | null;
        worked_hours: number | string; driven_hours: number | string; jobs_driven: number | string; worked_dates?: string[] | null; driven_dates?: string[] | null;
        jcf_raw: Record<string, unknown[]> | null; breakdown: PayrollBreakdown;
      };
      setInputs(((inputsRes.data ?? []) as Raw[]).map(r => ({
        employee: {
          id: r.employee_id,
          first_name: r.first_name,
          last_name: r.last_name,
          pay_rate: Number(r.pay_rate) || 0,
          pay_type: r.pay_type,
          overtime_eligible: r.overtime_eligible,
          overtime_threshold: r.overtime_threshold == null ? null : Number(r.overtime_threshold),
          overtime_multiplier: r.overtime_multiplier == null ? null : Number(r.overtime_multiplier),
          custom_fields: r.custom_fields,
        },
        active: r.active !== false,
        worked: Number(r.worked_hours) || 0,
        driven: Number(r.driven_hours) || 0,
        jobsDriven: Number(r.jobs_driven) || 0, workedDates: r.worked_dates ?? null, drivenDates: r.driven_dates ?? null,
        jcfRaw: r.jcf_raw,
        breakdown: r.breakdown,
      })));
    }
    if (!ledgerRes.error && ledgerRes.data) {
      const led = ledgerRes.data as {
        payments?: PaymentRow[] | null;
        loan_balances?: Record<string, number> | null;
        loan_entries?: Record<string, { id: string; amount: number; note: string | null; entryDate: string }[]> | null;
      };
      const adj = new Map(((adjRes.error ? [] : adjRes.data) ?? []).map(a => [a.id as string, a]));
      // Voided checks (285) stay in history but don't count as paid here.
      setPayments((led.payments ?? []).map(p => ({ ...p, ...adj.get(p.id) } as PaymentRow)).filter(p => !p.voided_at));
      const balances: Record<string, number> = {};
      for (const [k, v] of Object.entries(led.loan_balances ?? {})) balances[k] = Number(v) || 0;
      setLoanBalances(balances);
      const entries: Record<string, LoanLedgerEntry[]> = {};
      for (const [k, list] of Object.entries(led.loan_entries ?? {})) {
        entries[k] = (list ?? []).map(l => ({ id: l.id, amount: Number(l.amount) || 0, note: l.note, entryDate: l.entryDate ?? '' }));
      }
      setLoanEntries(entries);
    }
    // Branch memberships for the location filter (best-effort).
    void fetchEmployeeLocations(supabase, bid).then(setEmpLocations).catch(() => {});
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business, supabase, period.startStr, period.endStr, jcfKeysStr]);

  useEffect(() => { void load(); }, [load]);
  // Payroll settings are business-wide (stored on the businesses row). Pull the
  // latest business on focus so this device shows what another one saved,
  // instead of the copy it cached at login.
  //
  // `load` is read through a ref so this focus effect stays STABLE. Depending on
  // `load` directly looped: refetchBusiness() swaps in a fresh `business` object
  // → `load` (a useCallback of `business`) gets a new identity → the focus
  // callback changes → react-navigation re-runs it → refetchBusiness() again …
  // reloading the whole screen every few seconds. refetchBusiness is a stable
  // store action.
  const loadRef = useRef(load);
  const pull = usePullRefresh(() => load());
  loadRef.current = load;
  // Which worker's breakdown to reopen when this screen comes back into focus.
  // The sheet must be CLOSED before pushing a job (an open RNModal covers the
  // incoming screen on iOS), and the ?worker= param only survives the in-app
  // back arrow — a swipe-back or hardware back pops straight here and lost it,
  // dropping the user on the payroll list instead of the breakdown they were
  // reading. Remembering it here covers every way back.
  const pendingWorkerRef = useRef<string | null>(null);
  const [reopenWorker, setReopenWorker] = useState<string | null>(null);
  // ?worker= is consumed ONCE into that state rather than read on every render.
  // The back arrow does router.replace('...?worker=X'), which stamps the param
  // on this route permanently — so reading it directly meant the FIRST worker
  // won forever: opening a second worker's job and coming back re-requested
  // the first one, which was already consumed, and the sheet stayed shut.
  const lastUrlWorkerRef = useRef<string | null>(null);
  useEffect(() => {
    const w = workerParam ?? null;
    if (w && w !== lastUrlWorkerRef.current) {
      lastUrlWorkerRef.current = w;
      setReopenWorker(w);
    }
  }, [workerParam]);
  useFocusEffect(useCallback(() => {
    if (pendingWorkerRef.current) {
      setReopenWorker(pendingWorkerRef.current);
      pendingWorkerRef.current = null;
    }
    void refetchBusiness();
    void loadRef.current();
  }, [refetchBusiness]));

  // Pay components — hydrated from the business, saved on change.
  // Formula builder palette — numeric/boolean custom fields only, so a text
  // field can never end up multiplied into a paycheck.
  const [formulaFields, setFormulaFields] = useState<{ emp: FormulaFieldDef[]; job: FormulaFieldDef[] }>({ emp: [], job: [] });
  useEffect(() => {
    if (!business) return;
    const bid = business.id;
    (async () => {
      const [empT, jobT] = await Promise.all([
        supabase.from('employee_field_templates').select('field_key, field_label, field_label_es, field_label_en, field_type, field_options').eq('business_id', bid).in('field_type', ['number', 'boolean', 'select']).order('sort_order'),
        supabase.from('job_field_templates').select('field_key, field_label, field_label_es, field_label_en, field_type, field_options').eq('business_id', bid).in('field_type', ['number', 'boolean', 'select']).order('sort_order'),
      ]);
      const map = (rows: { field_key: string; field_label: string; field_type: string; field_options: string[] | null }[] | null): FormulaFieldDef[] =>
        localizeTemplates(rows ?? [], locale).map(r => ({
          key: r.field_key,
          label: r.field_label,
          type: r.field_type as FormulaFieldDef['type'],
          options: r.field_options ?? undefined,
        }));
      setFormulaFields({ emp: map(empT.data), job: map(jobT.data) });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id, locale]);

  const [config, setConfig] = useState<PayrollConfig>(() => normalizePayrollConfig(business?.payroll_config));
  useEffect(() => { setConfig(normalizePayrollConfig(business?.payroll_config)); }, [business?.payroll_config]);
  const onConfigChange = async (c: PayrollConfig) => {
    setConfig(c);
    if (business) {
      await supabase.from('businesses').update({ payroll_config: c }).eq('id', business.id);
      await refetchBusiness();
    }
  };




  // Scope the paid workers to the active branch: only employees assigned to it.
  // "All locations" (null) pays everyone. Workers with no branch assignment are
  // excluded from a branch view (mirrors the Team list's branch filter).
  useEffect(() => {
    if (!business || !canManage) return;
    let live = true;
    void findUnpaidPeriods(supabase, {
      businessId: business.id, frequency, anchor: parsePayrollAnchor(anchorDate), customDays,
      config, jcfKeys,
      employeeIds: activeLocationId ? employeeIdsAtLocation(empLocations, activeLocationId) : null,
    }).then(r => { if (live) setUnpaid(r); }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id, canManage, frequency, anchorDate, customDays, config, jcfKeysStr, activeLocationId, empLocations, payments]);

  const scopedInputs = useMemo(() => {
    if (!activeLocationId) return inputs;
    const ids = employeeIdsAtLocation(empLocations, activeLocationId);
    return inputs.filter(i => ids.has(i.employee.id));
  }, [inputs, empLocations, activeLocationId]);

  const rows: PayrollScreenRow[] = useMemo(() => {
    // includeZero + post-filter: a 0-hour worker WITH a payment this period
    // (manual check — owner pay, ex-worker correction) must stay visible.
    const base = computePayrollRowsFromAggregates({ aggregates: scopedInputs, period, includeZero: true, config });
    const breakdownByEmp = new Map(scopedInputs.map(i => [i.employee.id, i.breakdown]));
    // Several payments can cover one period (partial checks) — group them.
    const payByEmp = new Map<string, PaymentRow[]>();
    payments.forEach(p => {
      if (!p.employee_id) return;
      const list = payByEmp.get(p.employee_id) ?? [];
      list.push(p);
      payByEmp.set(p.employee_id, list);
    });
    return base.map(r => {
      return {
        ...r,
        payments: (payByEmp.get(r.employeeId) ?? []).map(p => ({
          id: p.id,
          method: (p.method === 'check' ? 'check' : p.method === 'wire' ? 'wire' : 'cash') as 'cash' | 'check' | 'wire',
          checkNumber: p.check_number,
          bonus: p.bonus ?? null,
          grossPay: p.gross_pay ?? 0,
          hours: p.hours ?? null,
          paidAt: p.created_at ?? null,
          components: p.components ?? null,
          deducted: Number(p.check_deducted ?? 0),
          added: Number(p.check_added ?? 0),
          adjustNote: p.check_adjust_note ?? null,
        })),
        breakdown: breakdownByEmp.get(r.employeeId) ?? { jobs: [], loggedHours: 0, workedHours: 0, drivenHours: 0, totalHours: 0 },
      };
    }).filter(r => r.hours > 0 || r.payType === 'salary' || (r.payments?.length ?? 0) > 0);
  }, [scopedInputs, payments, period, config]);

  const onFrequencyChange = async (f: PayrollFrequency) => {
    setFrequency(f);
    setOffset(0);
    if (business) {
      await supabase.from('businesses').update({ payroll_frequency: f }).eq('id', business.id);
      await refetchBusiness();
    }
  };

  const onCustomDaysChange = async (days: number) => {
    setCustomDays(days);
    setOffset(0);
    if (business) {
      await supabase.from('businesses').update({ payroll_custom_days: days }).eq('id', business.id);
      await refetchBusiness();
    }
  };

  const onAnchorChange = async (date: string) => {
    const next = date || null;
    setAnchorDate(next);
    setOffset(0);
    if (business) {
      await supabase.from('businesses').update({ payroll_anchor_date: next }).eq('id', business.id);
      await refetchBusiness();
    }
  };

  // Each confirm ADDS a payment record (ledger) — partial checks stack up
  // within the period. Requires migration 126 (drops the one-per-period key).
  const onMarkPaid = async (employeeId: string, method: 'cash' | 'check', checkNumber: string, bonus: number, amount: number, hoursCovered: number, components: Record<string, number> | null, periodStart?: string, adjustments?: PayAdjustments, paidOn?: string): Promise<boolean> => {
    if (!business) return false;
    // A past "Paid on" date is stored at local noon (created_at = paid date in
    // Payment history); today keeps the real timestamp.
    const paidPast = paidOn && paidOn !== todayLocalISO() ? new Date(`${paidOn}T12:00:00`).toISOString() : null;
    const row = rows.find(r => r.employeeId === employeeId);
    setBusy(true);
    // Manual payments may target a PAST period — resolve its exact bounds.
    const target = periodStart && periodStart !== period.startStr
      ? getPayrollPeriod(frequency, new Date(`${periodStart}T00:00:00`), 0, parsePayrollAnchor(anchorDate), customDays)
      : period;
    const { data: paid, error } = await supabase.from('payroll_payments').insert({
      business_id: business.id,
      employee_id: employeeId,
      period_start: target.startStr,
      period_end: target.endStr,
      hours: hoursCovered || 0,
      driver_hours: row?.drivenHours ?? 0,
      bonus: bonus || null,
      gross_pay: amount + (bonus || 0),
      method,
      check_number: method === 'check' && checkNumber ? checkNumber : null,
      components: components && Object.values(components).some(v => v) ? components : null,
      // Pay-time snapshot: how these hours were earned (survives job deletes).
      // Current period comes from the inputs RPC; a manual PAST-period payment
      // resolves its own bounds server-side.
      breakdown: target.startStr === period.startStr
        ? (inputs.find(i => i.employee.id === employeeId)?.breakdown ?? null)
        : (await supabase.rpc('employee_hours_breakdown', {
            p_business_id: business.id, p_employee_id: employeeId,
            p_start: target.startStr, p_end: target.endStr,
          })).data ?? null,
      created_by: user?.id ?? null,
      ...(paidPast ? { paid_at: paidPast, created_at: paidPast } : {}),
      // Quick deduct / add + loan repayment — why the check differs from gross.
      ...(adjustments ? checkAdjustmentFields(adjustments) : {}),
    }).select('id').single();
    // A failed insert must not look paid (or trigger the loan deduction).
    if (error) { setBusy(false); Alert.alert('Error', error.message); return false; }
    // A loan repayment also goes in the loan ledger, linked to this check.
    const loanRow = adjustments && paid
      ? loanRepaymentRow({ businessId: business.id, employeeId, paymentId: paid.id, entryDate: paidOn || todayLocalISO(), createdBy: user?.id ?? null, adjustments })
      : null;
    if (loanRow) {
      const { error: loanErr } = await supabase.from('employee_loans').insert(loanRow);
      if (loanErr) Alert.alert('Error', loanErr.message);
    }
    const emp = employees.find(e => e.id === employeeId);
    haptics.success();
    void logAudit(supabase, business.id, 'payroll.paid', 'payroll', employeeId, {
      name: emp ? `${emp.first_name} ${emp.last_name}` : undefined,
      amount: Math.round((amount + (bonus || 0)) * 100) / 100,
      method,
      period_start: target.startStr,
      ...(adjustments ? checkAdjustmentFields(adjustments) : {}),
    });
    await load();
    setBusy(false);
    return true;
  };

  const onDeletePayment = async (paymentId: string) => {
    if (!business) return;
    setBusy(true);
    const pmt = payments.find(x => x.id === paymentId);
    const pmtEmp = pmt?.employee_id ? employees.find(e => e.id === pmt.employee_id) : null;
    // Its deductions (loan repayment / advance) go with it — before the check,
    // whose delete would only null their link (FK on delete set null).
    // Void, don't delete (285): the check stays in Payment history, dimmed.
    const { error } = await supabase.from('payroll_payments')
      .update({ voided_at: new Date().toISOString(), voided_by: user?.id ?? null })
      .eq('id', paymentId).eq('business_id', business.id);
    if (error) { setBusy(false); Alert.alert('Error', error.message); return; }
    await supabase.from('employee_loans').delete().eq('payroll_payment_id', paymentId).eq('business_id', business.id);
    void logAudit(supabase, business.id, 'payroll.payment_voided', 'payroll', pmt?.employee_id ?? null, {
      name: pmtEmp ? `${pmtEmp.first_name} ${pmtEmp.last_name}` : undefined,
      amount: pmt?.gross_pay ?? undefined,
      period_start: period.startStr,
    });
    await load();
    setBusy(false);
  };

  const onClearPayments = async (employeeId: string) => {
    if (!business) return;
    setBusy(true);
    // Clear whatever payment the current-period view counts as "paid" (overlap
    // match, so it still targets the right snapshot after an anchor change).
    const clearedIds = payments.filter(x => x.employee_id === employeeId).map(x => x.id);
    if (clearedIds.length) {
      // Void, don't delete (285) — same as a single check.
      const { error } = await supabase.from('payroll_payments')
        .update({ voided_at: new Date().toISOString(), voided_by: user?.id ?? null })
        .in('id', clearedIds).eq('business_id', business.id);
      if (error) { setBusy(false); Alert.alert('Error', error.message); return; }
      await supabase.from('employee_loans').delete().in('payroll_payment_id', clearedIds).eq('business_id', business.id);
    }
    const clearedEmp = employees.find(e => e.id === employeeId);
    void logAudit(supabase, business.id, 'payroll.payments_voided', 'payroll', employeeId, {
      name: clearedEmp ? `${clearedEmp.first_name} ${clearedEmp.last_name}` : undefined,
      period_start: period.startStr,
    });
    await load();
    setBusy(false);
  };

  // Loan ledger writes: positive = loan given, negative = repayment/deduction.
  const onAddLoan = async (employeeId: string, amount: number, note: string, entryDate: string) => {
    if (!business || !(amount > 0)) return;
    setBusy(true);
    const { error } = await supabase.from('employee_loans').insert({
      business_id: business.id,
      employee_id: employeeId,
      amount,
      note: note || null,
      entry_date: entryDate || undefined,
      created_by: user?.id ?? null,
    });
    if (error) { setBusy(false); Alert.alert('Error', error.message); return; }
    const emp = employees.find(e => e.id === employeeId);
    void logAudit(supabase, business.id, 'loan.given', 'employee', employeeId, {
      name: emp ? `${emp.first_name} ${emp.last_name}` : undefined,
      amount,
    });
    await load();
    setBusy(false);
  };

  const onDeleteLoan = async (id: string) => {
    if (!business) return;
    const p = t.dashboard.reports.payroll;
    Alert.alert(p.loanHistoryTitle, p.loanDeleteConfirm, [
      { text: t.common.buttons.cancel, style: 'cancel' },
      {
        text: t.common.buttons.delete, style: 'destructive', onPress: async () => {
          setBusy(true);
          await supabase.from('employee_loans').delete().eq('id', id).eq('business_id', business.id);
          await load();
          setBusy(false);
        },
      },
    ]);
  };

  // amount is SIGNED (+ loan, − repayment); the screen preserves the sign.
  const onEditLoan = async (id: string, amount: number, note: string, entryDate: string) => {
    if (!business) return;
    setBusy(true);
    const { error } = await supabase.from('employee_loans')
      .update({ amount, note: note?.trim() || null, entry_date: entryDate || undefined })
      .eq('id', id).eq('business_id', business.id);
    if (error) { setBusy(false); Alert.alert('Error', error.message); return; }
    await load();
    setBusy(false);
  };

  const onLoanRepayment = async (employeeId: string, amount: number, note?: string, entryDate?: string) => {
    if (!business || !(amount > 0)) return;
    setBusy(true);
    const { error } = await supabase.from('employee_loans').insert({
      business_id: business.id,
      employee_id: employeeId,
      amount: -Math.abs(amount),
      note: note?.trim() || null,
      entry_date: entryDate || undefined,
      created_by: user?.id ?? null,
    });
    if (error) { setBusy(false); Alert.alert('Error', error.message); return; }
    const emp = employees.find(e => e.id === employeeId);
    void logAudit(supabase, business.id, 'loan.repaid', 'employee', employeeId, {
      name: emp ? `${emp.first_name} ${emp.last_name}` : undefined,
      amount,
    });
    await load();
    setBusy(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <PayrollScreen
        refreshControl={pull.control}
        defaultPayMethod={payMethodDefault}
        loading={loading}
        frequency={frequency}
        onFrequencyChange={onFrequencyChange}
        anchorDate={anchorDate}
        onAnchorChange={onAnchorChange}
        periodLabel={periodLabel}
        periodStartStr={period.startStr}
        customDays={customDays}
        onCustomDaysChange={onCustomDaysChange}
        onPrevPeriod={() => setOffset(o => o - 1)}
        onNextPeriod={() => setOffset(o => o + 1)}
        periodOptions={periodOptions}
        periodOffset={offset}
        onPickPeriod={setOffset}
        onLoadOlderPeriods={() => setPickerYears(y => y + 1)}
        unpaidPeriods={unpaid.map(u => ({ offset: u.offset, count: u.workers.length, label: labelFor(getPayrollPeriod(frequency, new Date(), u.offset, parsePayrollAnchor(anchorDate), customDays)) }))}
        rows={rows}
        locationSwitcher={<LocationSwitcher />}
        config={config}
        formulaFields={formulaFields}
        allWorkers={employees.filter(e => (e as { active?: boolean | null }).active !== false).map(e => ({ id: e.id, name: `${e.first_name} ${e.last_name}` }))}
        loanBalances={loanBalances}
        loanEntries={loanEntries}
        loanWorkers={employees.map(e => ({ id: e.id, name: `${e.first_name} ${e.last_name}` }))}
        onAddLoan={onAddLoan}
        onLoanRepayment={onLoanRepayment}
        onDeleteLoan={onDeleteLoan}
        onEditLoan={onEditLoan}
        onHistoryPress={() => router.push('/dashboard/mas/nomina-historial')}
        initialDetailEmployeeId={periodApplied ? reopenWorker : null}
        onConfigChange={onConfigChange}
        onMarkPaid={onMarkPaid}
        onDeletePayment={onDeletePayment}
        onJobPress={(id, employeeId) => {
          // Null first, so returning to the SAME worker still reads as a new
          // request rather than the one already served.
          pendingWorkerRef.current = employeeId;
          setReopenWorker(null);
          markSectionVisitor('trabajos');
          router.push(`/dashboard/trabajos/${id}?from=nomina&worker=${employeeId}` as never);
        }}
        onClearPayments={onClearPayments}
        onBack={() => router.back()}
        canManage={canManage}
        busy={busy}
      />
    </SafeAreaView>
  );
}
