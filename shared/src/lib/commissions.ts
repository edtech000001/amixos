// Commission pay (migration 291). A business can pay commission to the person
// who brought it a job. Each price-sheet item carries the commission
// (per unit × quantity, or flat once per line); a job names its earner;
// commission is earned when the job's invoice is paid.
//
// The database (commission_rows / job_commission_calc) is the source of truth;
// lineCommission() mirrors its math so a job can show a live breakdown.

import { fetchAll } from './supabaseFetch';
import { tagInvoicePriceItems } from './invoicing';
import { rowToPriceSheetItem, PRICE_SHEET_SELECT, type PriceSheetRow } from './priceSheet';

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
  invoice_id: string | null;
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
  const get = async () => (await fetchAll<CommissionRow>((from, to) =>
    supabase.rpc('commission_rows', { p_business_id: businessId ?? null }).range(from, to)))
    .map(r => ({ ...r, amount: Number(r.amount) || 0 }));
  const rows = await get();
  // $0 unpaid rows may sit on invoices priced before lines recorded their
  // price item — tag those once and re-read.
  const byBiz = new Map<string, Set<string>>();
  for (const r of rows) {
    if (r.amount || r.status === 'paid' || !r.invoice_id) continue;
    if (!byBiz.has(r.business_id)) byBiz.set(r.business_id, new Set());
    byBiz.get(r.business_id)!.add(r.invoice_id);
  }
  let tagged = 0;
  for (const [biz, invs] of Array.from(byBiz)) tagged += await tagInvoices(supabase, biz, Array.from(invs));
  return tagged ? get() : rows;
}

/** Tag older invoice lines with the price item they were priced from
 *  (tagInvoicePriceItems) using the business's active price sheet. */
async function tagInvoices(supabase: SupabaseLike, businessId: string, invoiceIds: string[]): Promise<number> {
  if (!invoiceIds.length) return 0;
  const { data } = await supabase.from('price_sheet_items').select(PRICE_SHEET_SELECT).eq('business_id', businessId).eq('active', true);
  const items = ((data ?? []) as PriceSheetRow[]).map(rowToPriceSheetItem);
  let n = 0;
  for (const id of invoiceIds) n += await tagInvoicePriceItems(supabase, id, items).catch(() => 0);
  return n;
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

/** The year a commission belongs to: when it was paid, else its job's date. */
export function commissionYear(r: CommissionRow): number | null {
  const d = r.status === 'paid' && r.commission_paid_at ? r.commission_paid_at : r.job_date;
  if (!d) return null;
  return Number(d.slice(0, 4)) || null;
}

/** Years with any commission, newest first — always includes the current year. */
export function commissionYears(rows: CommissionRow[], now = new Date().getFullYear()): number[] {
  const ys = new Set<number>([now]);
  for (const r of rows) { const y = commissionYear(r); if (y) ys.add(y); }
  return Array.from(ys).sort((a, b) => b - a);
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
  /** The price-sheet calculation alone (shown as the Set amount placeholder). */
  calculated: number;
  status: CommissionStatus;
  /** People who can be picked (business members with an app account), named
   *  from their employee record. */
  earners: Array<{ userId: string; name: string }>;
}

/** Loads everything the job card needs. Returns null when the business has
 *  commission pay off (or the database predates migration 291). */
export async function loadJobCommission(supabase: SupabaseLike, businessId: string, jobId: string): Promise<JobCommission | null> {
  if (!(await fetchCommissionEnabled(supabase, businessId))) return null;
  const [{ data: job, error }, { data: roster }] = await Promise.all([
    supabase.from('jobs').select('commission_user_id, commission_override, commission_paid_at, commission_paid_amount, invoice_id').eq('id', jobId).maybeSingle(),
    supabase.from('employees_roster').select('user_id, first_name, last_name, active').eq('business_id', businessId).not('user_id', 'is', null),
  ]);
  if (error || !job) return null;
  // Priced on the invoice? Its lines for this job are what was billed — they
  // win over job_items (same rule as job_commission_calc, migration 293).
  if (job.invoice_id) await tagInvoices(supabase, businessId, [job.invoice_id]);
  const { data: inv } = job.invoice_id
    ? await supabase.from('invoices').select('status').eq('id', job.invoice_id).maybeSingle()
    : { data: null };
  // Per-line math lives in the database (job_commission_lines, migration 294):
  // invoice lines else job items, at the rates in effect on the job's date.
  const { data: lineRows } = await supabase.rpc('job_commission_lines', { p_job_id: jobId });
  const lines: JobCommissionLine[] = ((lineRows ?? []) as Array<{ line_key: string; description: string | null; quantity: number; rate: number; mode: string; unit_label: string | null; amount: number }>)
    .map(r => ({
      id: r.line_key,
      description: r.description ?? '',
      quantity: Number(r.quantity) || 0,
      rate: Number(r.rate) || 0,
      mode: (r.mode === 'flat' ? 'flat' : 'per_unit') as CommissionMode,
      unitLabel: r.unit_label,
      amount: round2(Number(r.amount) || 0),
    }));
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
    calculated: calc,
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
  await tagInvoices(supabase, businessId, [invoiceId]);
  const { data } = await supabase.rpc('commission_rows', { p_business_id: businessId }).in('job_id', ids);
  return ((data ?? []) as CommissionRow[]).map(r => ({ ...r, amount: Number(r.amount) || 0 }));
}

// ── My commissions: by invoice ──────────────────────────────────────────────

export interface CommissionInvoiceGroup {
  /** invoice id, or `none:<business>` for jobs not invoiced yet */
  key: string;
  invoiceId: string | null;
  businessId: string;
  businessName: string | null;
  clients: string;
  rows: CommissionRow[];
  total: number;
  owed: number;
  waiting: number;
  paid: number;
  /** The newest job date in the group (list order). */
  date: string | null;
}

/** Rows grouped by invoice (jobs without one: one "not invoiced" group per
 *  company), newest first. */
export function groupCommissionsByInvoice(rows: CommissionRow[]): CommissionInvoiceGroup[] {
  const by = new Map<string, CommissionInvoiceGroup>();
  for (const r of rows) {
    const key = r.invoice_id ?? `none:${r.business_id}`;
    const g = by.get(key) ?? {
      key, invoiceId: r.invoice_id, businessId: r.business_id, businessName: r.business_name,
      clients: '', rows: [], total: 0, owed: 0, waiting: 0, paid: 0, date: null,
    };
    g.rows.push(r);
    g.total += r.amount;
    g[r.status] += r.amount;
    if (r.job_date && (!g.date || r.job_date > g.date)) g.date = r.job_date;
    by.set(key, g);
  }
  return Array.from(by.values())
    .map(g => ({
      ...g,
      clients: Array.from(new Set(g.rows.map(r => r.client_name).filter(Boolean))).join(', '),
      total: round2(g.total), owed: round2(g.owed), waiting: round2(g.waiting), paid: round2(g.paid),
    }))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

/** invoice id → invoice number (for the by-invoice view's titles). */
export async function fetchInvoiceNumbers(supabase: SupabaseLike, ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await supabase.from('invoices').select('id, invoice_number').in('id', ids.slice(i, i + 200));
    for (const r of (data ?? []) as Array<{ id: string; invoice_number: string | null }>) if (r.invoice_number) out[r.id] = r.invoice_number;
  }
  return out;
}
