// Payment history data (web + mobile containers share these).
//
// The list deliberately leaves out `breakdown` (the pay-time jobs/timesheets
// snapshot, migration 136): it's a big jsonb per check and only the detail
// view needs it, so it's read for one record when that record is opened.

import { fetchAll } from './supabaseFetch';
import type { PayrollBreakdown } from './payroll';
import type { PayrollHistoryEntry } from '../screens/dashboard/PayrollHistoryScreen';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseLike = { from: (t: string) => any; rpc: (fn: string, args: Record<string, unknown>) => any };

type Row = {
  id: string; employee_id: string | null; period_start: string; period_end: string | null;
  hours: number | null; driver_hours: number | null; bonus: number | null; gross_pay: number | null;
  method: string; check_number: string | null; created_at: string | null;
  components: Record<string, number> | null;
  check_deducted: number | null; check_added: number | null; check_adjust_note: string | null; voided_at: string | null;
  // Typed clients infer to-one joins as arrays — accept both shapes.
  employees: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null;
};

const COLS = 'id, employee_id, period_start, period_end, hours, driver_hours, bonus, gross_pay, method, check_number, created_at, components, check_deducted, check_added, check_adjust_note, voided_at, employees(first_name, last_name)';

export async function fetchPayrollHistory(supabase: SupabaseLike, businessId: string): Promise<PayrollHistoryEntry[]> {
  const rows = await fetchAll<Row>((from, to) =>
    supabase.from('payroll_payments')
      .select(COLS)
      .eq('business_id', businessId)
      .order('period_start', { ascending: false })
      .range(from, to));
  return rows.map(r => {
    const emp = Array.isArray(r.employees) ? r.employees[0] : r.employees;
    return {
      id: r.id,
      employeeId: r.employee_id,
      periodStart: r.period_start,
      periodEnd: r.period_end ?? r.period_start,
      name: emp ? `${emp.first_name} ${emp.last_name}` : '—',
      hours: r.hours ?? 0,
      driverHours: r.driver_hours ?? 0,
      bonus: r.bonus,
      grossPay: r.gross_pay ?? 0,
      method: r.method,
      checkNumber: r.check_number,
      paidAt: r.created_at,
      components: r.components ?? null,
      deducted: Number(r.check_deducted ?? 0),
      added: Number(r.check_added ?? 0),
      adjustNote: r.check_adjust_note ?? null,
      voidedAt: r.voided_at ?? null,
    };
  });
}

/** One record's hours breakdown: the frozen pay-time snapshot when it has one,
 *  else computed server-side (employee_hours_breakdown, migration 186) and
 *  frozen onto the record so future opens survive job deletes. */
export async function loadPayrollBreakdown(
  supabase: SupabaseLike, businessId: string, h: PayrollHistoryEntry,
): Promise<PayrollBreakdown | null> {
  const { data: stored } = await supabase.from('payroll_payments').select('breakdown').eq('id', h.id).maybeSingle();
  if (stored?.breakdown) return stored.breakdown as PayrollBreakdown;
  if (!h.employeeId) return null;
  const { data, error } = await supabase.rpc('employee_hours_breakdown', {
    p_business_id: businessId,
    p_employee_id: h.employeeId,
    p_start: h.periodStart.slice(0, 10),
    p_end: h.periodEnd.slice(0, 10),
  });
  if (error || !data) return null;
  const breakdown = data as PayrollBreakdown;
  // Best-effort — read-only roles just keep recomputing.
  void supabase.from('payroll_payments').update({ breakdown }).eq('id', h.id);
  return breakdown;
}
