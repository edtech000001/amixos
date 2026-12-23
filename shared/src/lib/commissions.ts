// Commission pay (migration 291). A business can pay commission to the person
// who brought it a job. Each price-sheet item carries the commission
// (per unit × quantity, or flat once per line); a job names its earner;
// commission is earned when the job's invoice is paid.
//
// The database (commission_rows / job_commission_calc) is the source of truth;
// lineCommission() mirrors its math so a job can show a live breakdown.

import { fetchAll } from './supabaseFetch';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseLike = any;

export type CommissionMode = 'per_unit' | 'flat';
export type CommissionStatus = 'waiting' | 'owed' | 'paid';

export interface CommissionRow {
  job_id: string;
  business_id: string;
  business_name: string | null;
  job_title: string | null;
  job_number: string | null;
  client_name: string | null;
  earner_id: string;
  earner_name: string | null;
  amount: number;
  status: CommissionStatus;
  client_paid_at: string | null;
  commission_paid_at: string | null;
  job_date: string | null;
}

/** Commission for one job line — same math as job_commission_calc(). */
export function lineCommission(rate: number | null | undefined, mode: CommissionMode, quantity: number | null | undefined): number {
  if (rate == null || !Number.isFinite(rate)) return 0;
  return mode === 'flat' ? rate : (Number(quantity) || 0) * rate;
}

/** "$0.25 / ft" or "$250 flat" — matches priceItemLabel's style. */
export function commissionLabel(rate: number, mode: CommissionMode, unitLabel: string | null, flatWord: string): string {
  const money = `$${rate.toLocaleString('en-US', { minimumFractionDigits: rate % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  if (mode === 'flat') return `${money} ${flatWord}`;
  return unitLabel ? `${money} / ${unitLabel}` : money;
}

/** businesses.commission_enabled, read on its own so a database without
 *  migration 291 just reads "off" instead of breaking the caller's query. */
export async function fetchCommissionEnabled(supabase: SupabaseLike, businessId: string): Promise<boolean> {
  const { data, error } = await supabase.from('businesses').select('commission_enabled').eq('id', businessId).maybeSingle();
  return !error && data?.commission_enabled === true;
}

/** Every commission row the caller may see: their own across all businesses,
 *  plus every row of businesses they own/admin. `businessId` narrows to one. */
export async function fetchCommissionRows(supabase: SupabaseLike, businessId?: string | null): Promise<CommissionRow[]> {
  const rows = await fetchAll<CommissionRow>((from, to) =>
    supabase.rpc('commission_rows', { p_business_id: businessId ?? null }).range(from, to));
  return rows.map(r => ({ ...r, amount: Number(r.amount) || 0 }));
}

/** Mark paid (on `paidOn`, YYYY-MM-DD, default today) or undo. Re-marking a
 *  paid job just moves its date (migration 292). */
export async function setCommissionPaid(supabase: SupabaseLike, jobId: string, paid: boolean, paidOn?: string | null): Promise<string | null> {
  const { error } = await supabase.rpc('set_commission_paid', { p_job_id: jobId, p_paid: paid, ...(paidOn ? { p_paid_on: paidOn } : {}) });
  return error ? error.message : null;
}

/** A paid stamp (timestamptz) as the local YYYY-MM-DD a date picker shows. */
export function paidDateISO(ts: string | null | undefined): string {
  const d = ts ? new Date(ts) : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface CommissionTotals {
  owed: number;
  waiting: number;
  paidThisYear: number;
  byCompany: Array<{ businessId: string; name: string; owed: number; waiting: number; paid: number }>;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function commissionTotals(rows: CommissionRow[], year = new Date().getFullYear()): CommissionTotals {
  const by = new Map<string, CommissionTotals['byCompany'][number]>();
  let owed = 0, waiting = 0, paidThisYear = 0;
  for (const r of rows) {
    const co = by.get(r.business_id) ?? { businessId: r.business_id, name: r.business_name ?? '', owed: 0, waiting: 0, paid: 0 };
    if (r.status === 'owed') { owed += r.amount; co.owed += r.amount; }
    else if (r.status === 'waiting') { waiting += r.amount; co.waiting += r.amount; }
    else {
      co.paid += r.amount;
      if (r.commission_paid_at && new Date(r.commission_paid_at).getFullYear() === year) paidThisYear += r.amount;
    }
    by.set(r.business_id, co);
  }
  const byCompany = Array.from(by.values())
    .map(c => ({ ...c, owed: round2(c.owed), waiting: round2(c.waiting), paid: round2(c.paid) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { owed: round2(owed), waiting: round2(waiting), paidThisYear: round2(paidThisYear), byCompany };
}

export function formatCommissionMoney(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

// ── One job's commission (the job detail card) ─────────────────────────────

export interface JobCommissionLine {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  mode: CommissionMode;
  unitLabel: string | null;
  amount: number;
}

export interface JobCommission {
  earnerId: string | null;
  override: number | null;
  paidAt: string | null;
  paidAmount: number | null;
  clientPaid: boolean;
  lines: JobCommissionLine[];
  /** What the job pays: frozen paid amount, else override, else the lines. */
  amount: number;
  status: CommissionStatus;
  /** People who can be picked (business members with an app account), named
   *  from their employee record. */
  earners: Array<{ userId: string; name: string }>;
}

/** Loads everything the job card needs. Returns null when the business has
 *  commission pay off (or the database predates migration 291). */
export async function loadJobCommission(supabase: SupabaseLike, businessId: string, jobId: string): Promise<JobCommission | null> {
  if (!(await fetchCommissionEnabled(supabase, businessId))) return null;
  const [{ data: job, error }, { data: items }, { data: roster }] = await Promise.all([
    supabase.from('jobs').select('commission_user_id, commission_override, commission_paid_at, commission_paid_amount, invoice_id').eq('id', jobId).maybeSingle(),
    supabase.from('job_items').select('id, description, quantity, price_item_id').eq('job_id', jobId).not('price_item_id', 'is', null),
    supabase.from('employees_roster').select('user_id, first_name, last_name, active').eq('business_id', businessId).not('user_id', 'is', null),
  ]);
  if (error || !job) return null;
  const itemRows = (items ?? []) as Array<{ id: string; description: string | null; quantity: number | null; price_item_id: string }>;
  const priceIds = Array.from(new Set(itemRows.map(i => i.price_item_id)));
  const [{ data: prices }, { data: inv }] = await Promise.all([
    priceIds.length
      ? supabase.from('price_sheet_items').select('id, name, unit_label, commission_rate, commission_mode').in('id', priceIds)
      : Promise.resolve({ data: [] }),
    job.invoice_id
      ? supabase.from('invoices').select('status').eq('id', job.invoice_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const byId = new Map<string, { name: string; unit_label: string | null; commission_rate: number | null; commission_mode: string | null }>(
    ((prices ?? []) as Array<{ id: string; name: string; unit_label: string | null; commission_rate: number | null; commission_mode: string | null }>).map(p => [p.id, p]));
  const lines: JobCommissionLine[] = [];
  for (const it of itemRows) {
    const p = byId.get(it.price_item_id);
    if (!p || p.commission_rate == null) continue;
    const mode: CommissionMode = p.commission_mode === 'flat' ? 'flat' : 'per_unit';
    const rate = Number(p.commission_rate);
    const quantity = Number(it.quantity) || 0;
    lines.push({ id: it.id, description: it.description || p.name, quantity, rate, mode, unitLabel: p.unit_label, amount: lineCommission(rate, mode, quantity) });
  }
  const calc = round2(lines.reduce((s, l) => s + l.amount, 0));
  const override = job.commission_override == null ? null : Number(job.commission_override);
  const paidAmount = job.commission_paid_amount == null ? null : Number(job.commission_paid_amount);
  const clientPaid = inv?.status === 'paid';
  const seen = new Set<string>();
  const earners = ((roster ?? []) as Array<{ user_id: string; first_name: string | null; last_name: string | null; active: boolean | null }>)
    .filter(r => r.user_id && (r.active !== false || r.user_id === job.commission_user_id) && !seen.has(r.user_id) && seen.add(r.user_id))
    .map(r => ({ userId: r.user_id, name: `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() }))
    .filter(r => r.name)
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    earnerId: job.commission_user_id ?? null,
    override,
    paidAt: job.commission_paid_at ?? null,
    paidAmount,
    clientPaid,
    lines,
    amount: paidAmount ?? override ?? calc,
    status: job.commission_paid_at ? 'paid' : clientPaid ? 'owed' : 'waiting',
    earners,
  };
}

/** Show the "My commissions" menu entry? Yes when the user earns commission
 *  anywhere, or owns/admins the current business with commission pay on. */
export async function hasCommissionAccess(supabase: SupabaseLike, businessId: string | null, isAdmin: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc('commission_rows', { p_business_id: null }).range(0, 0);
  if (!error && data?.length) return true;
  return !!businessId && isAdmin && (await fetchCommissionEnabled(supabase, businessId));
}

/** Commission rows for the jobs on one invoice — only what the caller may see
 *  (their own, or all of it as owner/admin). Empty when none / feature off. */
export async function fetchInvoiceCommission(supabase: SupabaseLike, businessId: string, invoiceId: string): Promise<CommissionRow[]> {
  const { data: jobs, error } = await supabase.from('jobs').select('id')
    .eq('invoice_id', invoiceId).not('commission_user_id', 'is', null);
  const ids = ((jobs ?? []) as Array<{ id: string }>).map(j => j.id);
  if (error || !ids.length) return [];
  const { data } = await supabase.rpc('commission_rows', { p_business_id: businessId }).in('job_id', ids);
  return ((data ?? []) as CommissionRow[]).map(r => ({ ...r, amount: Number(r.amount) || 0 }));
}
