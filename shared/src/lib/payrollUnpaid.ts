// "Unpaid period" check for Payroll (web + mobile containers).
//
// A closed pay period where someone EARNED pay (hours > 0 and pay > 0) but has
// no payment recorded is a hole in Payment history — usually a check written
// but never marked paid in the app. Workers with no hours / $0 are never
// flagged: they simply weren't paid.
//
// Read-only: nothing is recorded automatically. The banner sends the user to
// that period to mark each worker paid (with the real "Paid on" date).

import {
  computePayrollRowsFromAggregates,
  getPayrollPeriod,
  type PayrollAggregate,
  type PayrollConfig,
  type PayrollFrequency,
} from './payroll';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseLike = { from: (t: string) => any; rpc: (fn: string, args: Record<string, unknown>) => any };

export interface UnpaidPeriod {
  /** Offset from the current period (negative = past) — what the period picker takes. */
  offset: number;
  startStr: string;
  endStr: string;
  /** Workers who earned pay this period but have no (non-voided) payment. */
  workers: { id: string; name: string; pay: number }[];
}

/** How many closed periods back to check, and the days after a period ends
 *  before it counts as overdue (payday usually lands a few days later). */
export const UNPAID_LOOKBACK = 6;
export const UNPAID_GRACE_DAYS = 3;

export async function findUnpaidPeriods(
  supabase: SupabaseLike,
  opts: {
    businessId: string;
    frequency: PayrollFrequency;
    anchor: Date | null;
    customDays: number | null;
    config: PayrollConfig;
    jcfKeys: string[];
    /** Limit to these employees (branch view); null = everyone. */
    employeeIds?: Set<string> | null;
  },
): Promise<UnpaidPeriod[]> {
  const now = new Date();
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - UNPAID_GRACE_DAYS);
  const periods = [];
  for (let k = -1; k >= -UNPAID_LOOKBACK; k--) {
    const p = getPayrollPeriod(opts.frequency, now, k, opts.anchor, opts.customDays);
    if (p.end <= cutoff) periods.push({ k, p });
  }
  // shortcut: one inputs RPC + one payments read per period (≤ 12 requests, run
  // in parallel after the screen loads); a server-side RPC if this gets slow.
  const results = await Promise.all(periods.map(async ({ k, p }) => {
    const [inputsRes, paidRes] = await Promise.all([
      supabase.rpc('payroll_period_inputs', {
        p_business_id: opts.businessId, p_start: p.startStr, p_end: p.endStr,
        p_jcf_keys: opts.jcfKeys.length ? opts.jcfKeys : null,
      }),
      // '*' so a database without migration 285 (voided_at) still answers.
      supabase.from('payroll_payments').select('*')
        .eq('business_id', opts.businessId).lte('period_start', p.endStr).gte('period_end', p.startStr).limit(1000),
    ]);
    // A failed read must never show a false "unpaid" warning.
    if (inputsRes.error || paidRes.error) return null;
    const paid = new Set(
      ((paidRes.data ?? []) as { employee_id: string | null; voided_at?: string | null }[])
        .filter(r => r.employee_id && !r.voided_at).map(r => r.employee_id as string),
    );
    type Raw = {
      employee_id: string; first_name: string; last_name: string;
      pay_rate: number | string; pay_type: string;
      overtime_eligible: boolean | null; overtime_threshold: number | string | null;
      overtime_multiplier: number | string | null; custom_fields: Record<string, unknown> | null;
      worked_hours: number | string; driven_hours: number | string; jobs_driven: number | string;
      worked_dates?: string[] | null; driven_dates?: string[] | null;
      jcf_raw: Record<string, unknown[]> | null;
    };
    const aggregates: PayrollAggregate[] = ((inputsRes.data ?? []) as Raw[])
      .filter(r => !opts.employeeIds || opts.employeeIds.has(r.employee_id))
      .map(r => ({
        employee: {
          id: r.employee_id, first_name: r.first_name, last_name: r.last_name,
          pay_rate: Number(r.pay_rate) || 0, pay_type: r.pay_type,
          overtime_eligible: r.overtime_eligible,
          overtime_threshold: r.overtime_threshold == null ? null : Number(r.overtime_threshold),
          overtime_multiplier: r.overtime_multiplier == null ? null : Number(r.overtime_multiplier),
          custom_fields: r.custom_fields,
        },
        worked: Number(r.worked_hours) || 0,
        driven: Number(r.driven_hours) || 0,
        jobsDriven: Number(r.jobs_driven) || 0,
        workedDates: r.worked_dates ?? null, drivenDates: r.driven_dates ?? null,
        jcfRaw: r.jcf_raw,
      }));
    const rows = computePayrollRowsFromAggregates({ aggregates, period: p, includeZero: false, config: opts.config });
    // Worked AND earned something — a salaried person with no hours, or $0, isn't flagged.
    const workers = rows
      .filter(r => r.hours > 0 && r.pay > 0 && !paid.has(r.employeeId))
      .map(r => ({ id: r.employeeId, name: r.name, pay: r.pay }));
    return workers.length ? { offset: k, startStr: p.startStr, endStr: p.endStr, workers } : null;
  }));
  return results.filter((r): r is UnpaidPeriod => !!r);
}
