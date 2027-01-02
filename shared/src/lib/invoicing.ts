// Shared invoicing operations used by web + mobile.
//
// Model:
//  - `jobs.invoice_id` is the source of truth for which invoice a job is on.
//    Many jobs can point at one invoice (one invoice : many jobs).
//  - Invoice line items live in the `invoices.line_items` JSONB. Each item we
//    create here is TAGGED with `job_id` so a job's lines can be located,
//    moved, or removed later, and totals recomputed.
//  - An invoice is restricted to a single client (validated here).
//
// These functions take a Supabase client instance (web or mobile) — both expose
// the same PostgREST query builder, so one implementation serves both.

import { invoiceDefaultLanguage, nextInvoiceNumber, resolveLineDescriptions } from './invoiceTemplate';
import type { InvoiceLang } from '../i18n/invoice';
import { type PriceSheetItem, suggestPriceItemDetailed, extractQuantity, autopriceLine, matchingAddons, diagnosePriceMatches } from './priceSheet';
import { US_STATE_NAME_TO_ABBR } from './usStates';

import { todayLocalISO } from './format';
/** Normalize a state to its 2-letter code ("Kansas" → "KS", "ks" → "KS") so it
 *  matches how per-state price overrides are keyed. Null/blank → null. */
export function normStateCode(s: string | null | undefined): string | null {
  if (!s) return null;
  const t = s.trim();
  if (!t) return null;
  if (t.length === 2) return t.toUpperCase();
  return US_STATE_NAME_TO_ABBR[t.toLowerCase()] ?? t.toUpperCase();
}

// Minimal shape of the Supabase client we rely on (web + mobile both satisfy it).
type Supa = { from: (table: string) => any };

export interface JobItemRow {
  id: string;
  job_id: string;
  item_type: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface InvoiceLineItem {
  description: string;
  // The invoice document + PDF read `qty` / `rate` (NOT quantity/unit_price) —
  // match that canonical shape or amounts render as $0.
  qty: number;
  rate: number;
  /** Source job, so the line can be moved/removed with its job. Legacy lines
   *  (created before this feature) may be undefined. */
  job_id?: string | null;
  /** Hand-edited on the invoice: the draft rebuild keeps this job's lines
   *  as-is instead of re-deriving them from job_items. */
  edited?: boolean;
  /** Date the work was performed (manual lines — linked jobs carry their own
   *  dates). Shown inline + appended to the printed description. */
  service_date?: string | null;
  /** Temporarily excluded: kept on the invoice (dimmed in-app) but omitted
   *  from totals AND the printed document until re-enabled. */
  excluded?: boolean;
  /** This line is a flat add-on/surcharge (e.g. a $600 loading fee) that
   *  autoprice split off its base job line. It carries the base line's job_id
   *  so it moves/removes with the job, but the UI shows its own description
   *  instead of substituting the job title. */
  addon?: boolean;
  /** Summary of per-unit add-ons folded into this line's rate, shown as a small
   *  indicator under the line (e.g. "+Polly/Aluminum $0.50/ft"). */
  addonNote?: string | null;
  /** The price-sheet item autoprice matched (commission pay reads its
   *  commission rate, migration 293). Absent on hand-priced lines. */
  price_item_id?: string | null;
  /** Quantity × rate before a bundled flat add-on (line billed 1 × total),
   *  shown above the add-on note: "1,275 × $3.25 = $4,143.75". */
  priceBasis?: { qty: number; rate: number } | null;
  /** Billed on behalf of ANOTHER business (migration 240): a real,
   *  client-facing line that counts in this invoice's total, but the money
   *  belongs to the source business — revenue reports leave it out
   *  (invoices.passthrough_amount). Never printed; app-only tag. */
  passthrough?: PassthroughTag | null;
}

/** Lines that would print at $0 (forgot the price) — checked before sending. */
export function unpricedLineCount(items: InvoiceLineItem[]): number {
  return items.filter(l => !l.excluded && (l.description ?? '').trim() && !Number(l.rate)).length;
}

/** Lines for a duplicated invoice: same descriptions/prices, but not tied to
 *  the original's jobs or billed-through source (the copy is for another client). */
export async function copyInvoiceLines<T extends InvoiceLineItem>(supabase: Supa, items: T[]): Promise<T[]> {
  // A job's only line displays the job's live title, not its stored text — copy what the invoice shows.
  const jobIds = Array.from(new Set(items.map(l => l.job_id).filter((x): x is string => !!x)));
  const titles: Record<string, string> = {};
  if (jobIds.length) {
    const { data } = await supabase.from('jobs').select('id, title').in('id', jobIds);
    for (const j of (data ?? []) as { id: string; title: string | null }[]) if (j.title) titles[j.id] = j.title;
  }
  const names = resolveLineDescriptions(items, titles);
  return items.map(({ job_id: _j, passthrough: _p, edited: _e, ...l }, i) => ({ ...l, description: names[i] }) as T);
}

/** Where a billed-through line came from. */
export interface PassthroughTag {
  business_id: string;
  business_name: string;
  invoice_id: string;
  invoice_number: string;
}

/** Build the line items for one job from its job_items, tagged with the job id
 *  and prefixed with the localized item-type label (e.g. "Mano de obra: ...").
 *  An item with no description falls back to the JOB TITLE as its name, so you
 *  can log a bare amount + cost and it still reads sensibly on the invoice
 *  (e.g. "Material: Reparación de cerca"). */
export function lineItemsForJob(
  jobId: string,
  jobTitle: string,
  jobItems: JobItemRow[],
  itemTypeLabels: Record<string, string>,
  /** When the business has item-type categories turned off
   *  (businesses.job_item_types_enabled = false), drop the "Tipo:" prefix so
   *  lines read as plain "descripción" instead of "Mano de obra: descripción". */
  opts?: { hideTypes?: boolean; placeholderQty?: number },
): InvoiceLineItem[] {
  const own = jobItems.filter(i => i.job_id === jobId);
  const placeholderQ = Number.isFinite(opts?.placeholderQty) && (opts!.placeholderQty as number) > 0 ? (opts!.placeholderQty as number) : 1;
  // A job with no logged items — OR, with Materials & Labor disabled, only
  // "bare" items (no description, $0) — bills as ONE placeholder line: its
  // title at the mapped qty (invoice_qty_field, e.g. "Total ft") × $0. This is
  // the common case with M&L off; the amount fills in once Autoprice runs.
  const allBare = own.length > 0 && own.every(i => !(i.description ?? '').trim() && !(Number(i.unit_price) > 0));
  if (own.length === 0 || (opts?.hideTypes && allBare)) {
    return [{ description: jobTitle, qty: placeholderQ, rate: 0, job_id: jobId }];
  }
  return own.map(i => {
    const desc = (i.description ?? '').trim();
    // With a description → "Tipo: descripción" (or just "descripción" when types
    // are off); without one → just the job title (so a bare amount + cost reads
    // as the job name on the invoice).
    const name = opts?.hideTypes
      ? (desc || jobTitle)
      : (desc ? `${itemTypeLabels[i.item_type] ?? i.item_type}: ${desc}` : jobTitle);
    return {
      description: name,
      qty: i.quantity,
      rate: i.unit_price,
      job_id: jobId,
    };
  });
}

/** Recompute money fields from line items + a tax rate (%) and discount.
 *  Each line's amount is qty × rate (the canonical invoice shape). */
export function computeTotals(
  lineItems: InvoiceLineItem[],
  taxRate: number,
  discount: number,
): { subtotal: number; tax: number; total: number } {
  // Stored amounts keep FULL DECIMAL precision (mirror of the source data);
  // rounding to cents happens ONCE, at display time. dec() strips float
  // binary noise (….125 computes as .124999… in floats) without altering
  // the decimal value — source data has ≤4 decimals, 6 is lossless.
  const dec = (n: number) => Number(n.toFixed(6));
  // Excluded lines contribute nothing until re-enabled.
  const subtotal = dec(lineItems.reduce((s, i) => (i.excluded ? s : s + dec((Number(i.qty) || 0) * (Number(i.rate) || 0))), 0));
  const tax = dec(subtotal * ((taxRate ?? 0) / 100));
  const total = dec(subtotal + tax - (discount ?? 0));
  return { subtotal, tax, total };
}

const today = () => todayLocalISO();
const plusDays = (n: number) => todayLocalISO(n);

export type CreateInvoiceResult =
  | { ok: true; invoice: any }
  | { ok: false; error: 'no_jobs' | 'multiple_clients' | 'insert_failed' };

export type CreateInvoicesResult =
  | { ok: true; invoices: any[] }
  | { ok: false; error: 'no_jobs' | 'insert_failed' };

/** Create ONE draft invoice from one or more completed jobs of the SAME client,
 *  attaching each job (status → invoiced, invoice_id, invoiced_at). */
/** The placeholder line quantity for a job with no items — a mapped custom
 *  field (businesses.invoice_qty_field, e.g. "Total ft") when set + numeric,
 *  else undefined (falls back to 1). */
export function placeholderQtyFor(job: { custom_fields?: Record<string, unknown> | null }, qtyField?: string | null): number | undefined {
  if (!qtyField) return undefined;
  const raw = (job.custom_fields ?? {})[qtyField];
  if (raw == null || raw === '') return undefined;
  const n = parseFloat(String(raw).replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export async function createInvoiceFromJobs(
  supabase: Supa,
  opts: {
    businessId: string;
    jobIds: string[];
    invoiceTemplate: unknown;
    itemTypeLabels: Record<string, string>;
    /** "Trabajos" / "Jobs" — used to seed the invoice notes. */
    notesLabel: string;
    /** Business's configured starting invoice number (businesses.invoice_start_number). */
    startNumber?: number;
    /** Ajustes → Facturas default due window (business.invoice_due_days). */
    dueDays?: number | null;
    /** Drop the item-type prefix on lines (businesses.job_item_types_enabled = false). */
    hideItemTypes?: boolean;
    /** Tax percentage for the new invoice (businesses.invoice_tax_rate). */
    taxRate?: number;
    /** Job custom-field key to use as the qty for no-items lines (invoice_qty_field). */
    qtyField?: string | null;
  },
): Promise<CreateInvoiceResult> {
  if (!opts.jobIds.length) return { ok: false, error: 'no_jobs' };

  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, title, client_id, custom_fields, location_id, scheduled_date')
    .in('id', opts.jobIds);
  if (!jobs?.length) return { ok: false, error: 'no_jobs' };

  const clientIds = Array.from(new Set(jobs.map((j: any) => j.client_id ?? null)));
  if (clientIds.length > 1) return { ok: false, error: 'multiple_clients' };
  const clientId = clientIds[0] ?? null;

  const { data: jobItems } = await supabase
    .from('job_items')
    .select('*')
    .in('job_id', opts.jobIds);

  // Newest job first (undated last); ties keep the caller's order.
  const byId = new Map<string, any>(jobs.map((j: any) => [j.id, j]));
  const orderedJobs: any[] = opts.jobIds.map(id => byId.get(id)).filter(Boolean)
    .sort((a: any, b: any) => (b.scheduled_date ?? '0000').localeCompare(a.scheduled_date ?? '0000'));
  const lineItems: InvoiceLineItem[] = [];
  for (const j of orderedJobs) {
    lineItems.push(...lineItemsForJob(j.id, j.title ?? '', (jobItems ?? []) as JobItemRow[], opts.itemTypeLabels, { hideTypes: opts.hideItemTypes, placeholderQty: placeholderQtyFor(j, opts.qtyField) }));
  }

  const taxRate = opts.taxRate ?? 0;
  const discount = 0;
  const { subtotal, tax, total } = computeTotals(lineItems, taxRate, discount);

  const lang = invoiceDefaultLanguage(opts.invoiceTemplate);
  const { count } = await supabase
    .from('invoices')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', opts.businessId);
  const invoiceNumber = nextInvoiceNumber(lang, opts.startNumber, count ?? 0);

  const { data: invoice, error } = await insertInvoiceUnique(supabase, {
    business_id: opts.businessId,
    client_id: clientId,
    invoice_number: invoiceNumber,
    status: 'draft',
    language: lang,
    issue_date: today(),
    due_date: plusDays(opts.dueDays ?? 30),
    line_items: lineItems,
    subtotal_amount: subtotal,
    tax_rate: taxRate,
    tax_amount: tax,
    discount,
    total_amount: total,
    // Notes are the user's to write — don't auto-fill with job titles.
    notes: null,
    // Branch: inherit from the covered jobs (all one client, ~one branch).
    location_id: (jobs[0] as any)?.location_id ?? null,
  });

  if (error || !invoice) return { ok: false, error: 'insert_failed' };

  const nowIso = new Date().toISOString();
  await supabase
    .from('jobs')
    .update({ status: 'invoiced', invoice_id: invoice.id, invoiced_at: nowIso })
    .in('id', opts.jobIds);

  return { ok: true, invoice };
}

/**
 * Create draft invoices from completed jobs that may span MULTIPLE clients —
 * one invoice per distinct client. Jobs with no client are grouped together.
 * Efficient: one jobs fetch, one job_items fetch, one invoice-count read, then
 * a sequential insert per client group so invoice numbers stay unique. Each
 * group's jobs are attached (status → invoiced) to that group's invoice.
 */
export async function createInvoicesFromJobs(
  supabase: Supa,
  opts: {
    businessId: string;
    jobIds: string[];
    invoiceTemplate: unknown;
    itemTypeLabels: Record<string, string>;
    notesLabel: string;
    startNumber?: number;
    /** Ajustes → Facturas default due window (business.invoice_due_days). */
    dueDays?: number | null;
    hideItemTypes?: boolean;
    taxRate?: number;
    /** Job custom-field key to use as the qty for no-items lines (invoice_qty_field). */
    qtyField?: string | null;
  },
): Promise<CreateInvoicesResult> {
  if (!opts.jobIds.length) return { ok: false, error: 'no_jobs' };

  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, title, client_id, custom_fields, location_id, scheduled_date')
    .in('id', opts.jobIds);
  if (!jobs?.length) return { ok: false, error: 'no_jobs' };

  const { data: jobItems } = await supabase
    .from('job_items')
    .select('*')
    .in('job_id', opts.jobIds);
  const allItems = (jobItems ?? []) as JobItemRow[];

  // Group jobs by client (clients keep first-appearance order); within each
  // group jobs go newest-first by date, undated last.
  const byId = new Map<string, any>((jobs as any[]).map(j => [j.id, j]));
  const groups = new Map<string, any[]>();
  for (const id of opts.jobIds) {
    const j = byId.get(id);
    if (!j) continue;
    const key = j.client_id ?? '\u0000'; // null client → shared "no client" bucket
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(j);
  }
  Array.from(groups.values()).forEach(g => {
    g.sort((a, b) => (b.scheduled_date ?? '0000').localeCompare(a.scheduled_date ?? '0000'));
  });

  const lang = invoiceDefaultLanguage(opts.invoiceTemplate);
  const { count } = await supabase
    .from('invoices')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', opts.businessId);
  let seq = count ?? 0;

  const taxRate = opts.taxRate ?? 0;
  const discount = 0;
  const nowIso = new Date().toISOString();
  const created: any[] = [];

  for (const [key, groupJobs] of Array.from(groups.entries())) {
    const clientId = key === '\u0000' ? null : key;
    const lineItems: InvoiceLineItem[] = [];
    for (const j of groupJobs) {
      lineItems.push(...lineItemsForJob(j.id, j.title ?? '', allItems, opts.itemTypeLabels, { hideTypes: opts.hideItemTypes, placeholderQty: placeholderQtyFor(j, opts.qtyField) }));
    }
    const { subtotal, tax, total } = computeTotals(lineItems, taxRate, discount);
    const invoiceNumber = nextInvoiceNumber(lang, opts.startNumber, seq);
    seq += 1;

    const { data: invoice, error } = await insertInvoiceUnique(supabase, {
      business_id: opts.businessId,
      client_id: clientId,
      invoice_number: invoiceNumber,
      status: 'draft',
      language: lang,
      issue_date: today(),
      due_date: plusDays(opts.dueDays ?? 30),
      line_items: lineItems,
      subtotal_amount: subtotal,
      tax_rate: taxRate,
      tax_amount: tax,
      discount,
      total_amount: total,
      notes: null,
      location_id: (groupJobs[0] as any)?.location_id ?? null,
    });

    // Partial failure: keep the invoices already created (visible in the list),
    // surface the error so the caller can tell the user.
    if (error || !invoice) return created.length ? { ok: true, invoices: created } : { ok: false, error: 'insert_failed' };

    await supabase
      .from('jobs')
      .update({ status: 'invoiced', invoice_id: invoice.id, invoiced_at: nowIso })
      .in('id', groupJobs.map(j => j.id));

    created.push(invoice);
  }

  return { ok: true, invoices: created };
}

/** Identity of a line for de-dup / re-match purposes. */
const lineKey = (l: InvoiceLineItem) => `${l.description}|${l.qty}|${l.rate}`;

/**
 * Reorder `next` (the freshly derived set of lines) to follow the order the
 * invoice's lines are ALREADY stored in.
 *
 * The rebuild computes the right *set* of lines but assembles them in a
 * canonical order (manual first, then jobs by created_at). Storing that order
 * clobbers any order the user chose — "sort by date" reverted on every reload.
 * So: walk the existing lines, emit each job's lines as a unit the first time
 * that job appears, match manual lines by content, and append anything new
 * (a newly attached job) at the end.
 */
function preserveLineOrder(next: InvoiceLineItem[], existing: InvoiceLineItem[]): InvoiceLineItem[] {
  const remaining = [...next];
  const out: InvoiceLineItem[] = [];
  const takeJob = (jobId: string) => {
    for (let i = 0; i < remaining.length; ) {
      if (remaining[i].job_id === jobId) out.push(remaining.splice(i, 1)[0]);
      else i++;
    }
  };
  const takeManual = (li: InvoiceLineItem) => {
    const i = remaining.findIndex(r => !r.job_id && lineKey(r) === lineKey(li));
    if (i >= 0) out.push(remaining.splice(i, 1)[0]);
  };
  const seenJobs = new Set<string>();
  for (const li of existing) {
    if (li.job_id) {
      if (seenJobs.has(li.job_id)) continue; // its lines already moved as a unit
      seenJobs.add(li.job_id);
      takeJob(li.job_id);
    } else {
      takeManual(li);
    }
  }
  out.push(...remaining); // newly attached jobs / lines with no prior position
  return out;
}

/** Sentinel date for lines with no date — sorts to one end. */
const UNDATED = '9999-12-31';

/** Group lines the way the date sort treats them: a job's main line + its
 *  add-ons move as ONE unit dated by the job's scheduled_date; a manual line
 *  is its own group dated by its service_date. */
function groupLinesByDate(
  items: InvoiceLineItem[],
  jobDates: Map<string, string>,
): { date: string; items: InvoiceLineItem[] }[] {
  const groups: { date: string; items: InvoiceLineItem[] }[] = [];
  const byJob = new Map<string, { date: string; items: InvoiceLineItem[] }>();
  for (const li of items) {
    if (li.job_id) {
      let g = byJob.get(li.job_id);
      if (!g) {
        g = { date: jobDates.get(li.job_id) ?? UNDATED, items: [] };
        byJob.set(li.job_id, g);
        groups.push(g);
      }
      g.items.push(li);
    } else {
      groups.push({ date: li.service_date ?? UNDATED, items: [li] });
    }
  }
  return groups;
}

/**
 * Which way the STORED lines are currently sorted, or null when the order is
 * custom / too short to tell. Lets the "Sort by date" button show the right
 * arrow after a reload and flip direction correctly, without persisting a
 * separate preference — the stored order IS the state.
 */
export function detectLineSortDirection(
  items: InvoiceLineItem[],
  jobDates: Map<string, string>,
): 'asc' | 'desc' | null {
  const dates = groupLinesByDate(items, jobDates).map(g => g.date);
  if (dates.length < 2) return null;
  let asc = true;
  let desc = true;
  for (let i = 1; i < dates.length; i++) {
    const cmp = dates[i - 1].localeCompare(dates[i]);
    if (cmp > 0) asc = false;
    if (cmp < 0) desc = false;
  }
  // Both true = every date identical (ambiguous); both false = custom order.
  if (asc === desc) return null;
  return asc ? 'asc' : 'desc';
}

/** Re-derive a DRAFT invoice's line items from its currently-attached jobs'
 *  job_items, so items added/edited on a job AFTER it was invoiced flow through.
 *  Manual (non job-tagged) line items are preserved; job lines are rebuilt.
 *  The stored ORDER is preserved (see preserveLineOrder). No-ops for sent/paid
 *  invoices (frozen) and writes only when something actually changed. */
/**
 * Read-modify-write of an invoice's line_items with an optimistic check on
 * updated_at (bumped by the update_invoices_updated_at trigger on every save).
 * If someone else saved between our read and our write, the write matches no
 * row — re-read and re-apply `change` to THEIR version instead of silently
 * overwriting it (two people editing lines used to drop each other's changes).
 * `change` returns null to skip the write. Totals are recomputed unless
 * `keepTotals` (a pure reorder).
 */
export async function saveInvoiceLines(
  supabase: Supa,
  invoiceId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  change: (items: InvoiceLineItem[], inv: any) => InvoiceLineItem[] | null,
  opts?: { keepTotals?: boolean },
): Promise<{ saved: boolean; before: InvoiceLineItem[]; after: InvoiceLineItem[] } | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: inv, error } = await supabase
      .from('invoices')
      .select('id, status, line_items, tax_rate, discount, client_id, updated_at')
      .eq('id', invoiceId)
      .maybeSingle();
    if (error) throw error;
    if (!inv) return null;
    const before = (inv.line_items ?? []) as InvoiceLineItem[];
    const after = change(before, inv);
    if (!after) return { saved: false, before, after: before };
    const patch: Record<string, unknown> = { line_items: after };
    if (!opts?.keepTotals) {
      const { subtotal, tax, total } = computeTotals(after, inv.tax_rate ?? 0, inv.discount ?? 0);
      Object.assign(patch, { subtotal_amount: subtotal, tax_amount: tax, total_amount: total });
    }
    const { data: hit, error: upErr } = await supabase
      .from('invoices').update(patch).eq('id', invoiceId).eq('updated_at', inv.updated_at).select('id');
    if (upErr) throw upErr;
    if (hit?.length) return { saved: true, before, after };
    // 0 rows: either a newer save (retry on it) or RLS refused the update.
    const { data: now } = await supabase.from('invoices').select('updated_at').eq('id', invoiceId).maybeSingle();
    if (now?.updated_at === inv.updated_at) throw new Error('invoice_update_not_allowed');
  }
  throw new Error('invoice_changed_concurrently');
}

/** For index-based edits: pin the line seen on the FIRST read, so a retry on a
 *  newer version edits that same line even if others were added/removed. */
function pinLine(index: number): (items: InvoiceLineItem[]) => number {
  let key: string | null = null;
  return (items) => {
    if (key === null) {
      if (index < 0 || index >= items.length) return -1;
      key = JSON.stringify(items[index]);
      return index;
    }
    return items.findIndex(li => JSON.stringify(li) === key);
  };
}

export async function rebuildInvoiceLineItems(
  supabase: Supa,
  // `force` re-derives EVERY job line fresh (ignoring hand-edits/auto-prices) —
  // used by "Clear prices" to reset the invoice to unpriced ($0) so Autoprice
  // can run clean. Normal calls preserve edited/priced lines.
  opts: { invoiceId: string; itemTypeLabels: Record<string, string>; hideItemTypes?: boolean; qtyField?: string | null; force?: boolean },
): Promise<{ changed: boolean }> {
  const { data: inv } = await supabase
    .from('invoices')
    .select('id, status, line_items, tax_rate, discount')
    .eq('id', opts.invoiceId)
    .single();
  if (!inv || inv.status !== 'draft') return { changed: false };

  const { data: jobs } = await supabase
    .from('jobs')
    .select('id, title, custom_fields')
    .eq('invoice_id', opts.invoiceId)
    .order('created_at');
  const jobIds = (jobs ?? []).map((j: any) => j.id);
  // No attached jobs → a manual invoice; leave its line items alone entirely.
  if (jobIds.length === 0) return { changed: false };

  const { data: jobItems } = await supabase.from('job_items').select('*').in('job_id', jobIds);

  // Job lines are rebuilt fresh (exactly one set per job — no pile-up). Manual,
  // hand-entered lines (no job_id, e.g. a travel charge) are PRESERVED, except
  // any stale untagged line that exactly duplicates a rebuilt job line (those
  // are leftovers from before line items were tagged).
  const jobLines: InvoiceLineItem[] = [];
  for (const j of (jobs ?? []) as any[]) {
    jobLines.push(...lineItemsForJob(j.id, j.title ?? '', (jobItems ?? []) as JobItemRow[], opts.itemTypeLabels, { hideTypes: opts.hideItemTypes, placeholderQty: placeholderQtyFor(j, opts.qtyField) }));
  }
  // A job whose lines were hand-edited OR already carry a price on the invoice
  // keeps them verbatim — re-deriving from the (often unpriced) job_items would
  // silently zero the user's price. This matters for imported invoices whose
  // lines were priced at import time but never flagged `edited`: unsending them
  // (sent → draft) used to wipe every unit price on the next rebuild.
  // force → treat NO job as overridden, so every job line is re-derived fresh
  // at $0 (clears auto-prices, edits, and add-on lines).
  const res = await saveInvoiceLines(supabase, opts.invoiceId, (existing, cur) => {
  if (cur.status !== 'draft') return null;
  const overriddenJobs = new Set(
    opts.force ? [] : existing.filter(li => li.job_id && (li.edited || Number(li.rate) > 0)).map(li => li.job_id as string),
  );
  const keptJobLines = jobLines.filter(l => !overriddenJobs.has(l.job_id as string));
  // A job that bills as a SINGLE line: its name IS the job name, so keep the
  // stored description in sync with the current job title (a rename from the
  // job side then shows on print/send too). Multi-line/itemized jobs and add-on
  // lines keep their own descriptions.
  //
  // Migration 219 also does this in a trigger on jobs.title, so a rename lands
  // immediately instead of waiting for the next invoice open. This stays as the
  // backstop: it repairs rows written before that trigger existed, and covers a
  // title changed by any path that somehow bypasses it. The two rules must match
  // — change both together.
  const jobTitleById = new Map<string, string>((jobs ?? []).map((j: any) => [j.id as string, (j.title ?? '') as string]));
  const rawOverridden = existing.filter(li => li.job_id && overriddenJobs.has(li.job_id));
  const singleLineJobs = new Set(
    Array.from(overriddenJobs).filter(jid => rawOverridden.filter(li => li.job_id === jid && !li.addon).length === 1),
  );
  const overriddenLines = rawOverridden.map(li => {
    if (li.job_id && !li.addon && singleLineJobs.has(li.job_id)) {
      const title = jobTitleById.get(li.job_id);
      if (title && title !== li.description) return { ...li, description: title };
    }
    return li;
  });
  const finalJobLines = [...overriddenLines, ...keptJobLines];
  const jobLineKeys = new Set(finalJobLines.map(lineKey));
  // Repair for invoices made by the old mobile job screen, which wrote
  // {quantity, unit_price, total} instead of {qty, rate} and left the line
  // untagged. Those lines render "0 × $0.00" (nothing to read qty/rate from)
  // and, being untagged, survive as "manual" beside the real job line the
  // rebuild derives — so the job appeared twice. Nothing else has ever written
  // those keys into line_items (both new-invoice forms and the CSV importer
  // use qty/rate), and such a line contributes 0 to every total, so dropping
  // it can't change an invoice's money.
  const isLegacyUntaggedDupe = (li: InvoiceLineItem) => {
    if (li.job_id) return false;
    const raw = li as unknown as Record<string, unknown>;
    if (!('quantity' in raw) && !('unit_price' in raw)) return false;
    return !Number.isFinite(Number(raw.qty)) || !Number.isFinite(Number(raw.rate));
  };
  const manual = existing.filter(
    li => !li.job_id && !jobLineKeys.has(lineKey(li)) && !isLegacyUntaggedDupe(li),
  );
  // Keep the invoice's CURRENT line order. The rebuild syncs CONTENT (prices,
  // descriptions, added/removed job items) — it must never re-shuffle, or a
  // "sort by date" is silently undone on the next page load, and a manual
  // travel charge added at the bottom jumps to the top.
  const next = preserveLineOrder([...manual, ...finalJobLines], existing);
  return JSON.stringify(next) === JSON.stringify(existing) ? null : next;
  });
  return { changed: !!res?.saved };
}

/** Append a hand-entered (non-job) line item to an invoice — e.g. a travel
 *  charge — and recompute totals. The line has no job_id so it survives the
 *  job-driven rebuild. */
export async function addManualLineItem(
  supabase: Supa,
  opts: { invoiceId: string; description: string; qty: number; rate: number; serviceDate?: string | null },
): Promise<{ ok: boolean }> {
  const res = await saveInvoiceLines(supabase, opts.invoiceId, items => [
    ...items,
    { description: opts.description, qty: opts.qty, rate: opts.rate, ...(opts.serviceDate ? { service_date: opts.serviceDate } : {}) },
  ]);
  return { ok: !!res?.saved };
}

/** Reorder the STORED line items chronologically: job-backed groups (main
 *  line + its add-ons stay together) by the job's scheduled date, manual
 *  lines by their service_date; undated lines sink last. Ties keep their
 *  current relative order. Totals are unchanged; the printed/shared document
 *  follows since it renders the stored order. */
export async function sortInvoiceLinesByDate(
  supabase: Supa,
  opts: { invoiceId: string; direction?: 'asc' | 'desc' },
): Promise<void> {
  const { data: inv } = await supabase
    .from('invoices')
    .select('id, line_items')
    .eq('id', opts.invoiceId)
    .single();
  if (!inv) return;
  const first = (inv.line_items ?? []) as InvoiceLineItem[];
  if (first.length < 2) return;

  const jobIds = Array.from(new Set(first.map(i => i.job_id).filter((x): x is string => !!x)));
  const dates = new Map<string, string>();
  if (jobIds.length) {
    const { data: jobs } = await supabase
      .from('jobs')
      .select('id, scheduled_date')
      .in('id', jobIds);
    for (const j of (jobs ?? []) as { id: string; scheduled_date: string | null }[]) {
      if (j.scheduled_date) dates.set(j.id, j.scheduled_date);
    }
  }

  // Group: a job's main line + its add-on lines move as one unit.
  const dir = opts.direction === 'asc' ? 1 : -1; // default: newest first
  await saveInvoiceLines(supabase, opts.invoiceId, items => groupLinesByDate(items, dates)
    .map((g, i) => ({ g, i }))
    .sort((a, b) => dir * a.g.date.localeCompare(b.g.date) || a.i - b.i)
    .flatMap(({ g }) => g.items), { keepTotals: true });
}

/** Toggle a line's temporary exclusion and recompute totals. The line stays
 *  attached (and dimmed in the app) so it can be re-enabled later; while
 *  excluded it is absent from totals and the printed/shared document. */
export async function setLineItemExcluded(
  supabase: Supa,
  opts: { invoiceId: string; index: number; excluded: boolean },
): Promise<void> {
  const at = pinLine(opts.index);
  await saveInvoiceLines(supabase, opts.invoiceId, items => {
    const idx = at(items);
    return idx < 0 ? null : items.map((li, i) => (i === idx ? { ...li, excluded: opts.excluded } : li));
  });
}

/** Update a single hand-entered (manual) line item by index and recompute
 *  totals. Spreads the existing row so any extra fields (e.g. job_id) survive,
 *  though this is only used for manual lines. */
export async function updateLineItemAt(
  supabase: Supa,
  opts: {
    invoiceId: string; index: number; description: string; qty: number; rate: number; serviceDate?: string | null;
    /** Per-unit add-ons now folded into `rate` ("+VRI $0.5/ft"); omitted → cleared. */
    addonNote?: string | null;
    /** "1,299 × $3.25" kept on a line billed 1 × total (inline flat add-on); omitted → cleared. */
    priceBasis?: { qty: number; rate: number } | null;
    /** Flat add-on lines toggled in Edit item (job lines only): every add-on
     *  line of this job named in `managed` is replaced by `chosen`. */
    flatAddons?: { managed: string[]; chosen: { description: string; rate: number }[] };
  },
): Promise<void> {
  const at = pinLine(opts.index);
  let target: InvoiceLineItem | undefined;
  let items: InvoiceLineItem[] = [];
  const res = await saveInvoiceLines(supabase, opts.invoiceId, cur => {
    const idx = at(cur);
    if (idx < 0) return null;
    items = cur;
    target = cur[idx];
    const mapped = cur.map((li, i) =>
    i === idx
      // A hand-set rate no longer matches the auto-priced add-on breakdown, so
      // drop the stale "+add-on" note (unless the caller rebuilt it).
      // Price untouched + no rebuilt note (price sheet not loaded yet) → keep it,
      // or the fee bundled into "1 × total" loses its add-on and can't be toggled.
      ? { ...li, description: opts.description, qty: opts.qty, rate: opts.rate, addonNote: opts.addonNote !== undefined ? opts.addonNote : (Number(li.qty) === opts.qty && Number(li.rate) === opts.rate ? li.addonNote ?? null : null), priceBasis: opts.priceBasis ?? null, ...(opts.serviceDate !== undefined ? { service_date: opts.serviceDate } : {}), ...(li.job_id ? { edited: true } : {}) }
      : li,
    );
    const jid = mapped[idx].job_id;
    if (!opts.flatAddons || !jid) return mapped;
    return replaceJobAddonLines(mapped, idx, opts.flatAddons.managed, opts.flatAddons.chosen);
  });
  if (!res?.saved) return;

  // When a job bills as a SINGLE line, that line's name IS the job's name — keep
  // them in sync by renaming the job too, so the change shows everywhere
  // (dashboard, print, send). Skip add-on lines (their own label) and multi-line
  // / itemized jobs (one item shouldn't rename the whole job).
  const jobLineCount = target?.job_id
    ? items.filter(li => li.job_id === target.job_id && !li.addon).length
    : 0;
  if (target?.job_id && !target.addon && jobLineCount === 1) {
    const newTitle = opts.description.trim();
    if (newTitle && newTitle !== (target.description ?? '').trim()) {
      await supabase.from('jobs').update({ title: newTitle }).eq('id', target.job_id);
    }
  }
}

/** Swap a job's toggleable flat add-on lines: drops this job's add-on lines
 *  named in `managed`, then inserts `chosen` right after the base line's
 *  remaining add-on lines — the same shape autoprice produces. Pure. */
export function replaceJobAddonLines(
  lines: InvoiceLineItem[],
  baseIndex: number,
  managed: string[],
  chosen: { description: string; rate: number }[],
): InvoiceLineItem[] {
  const base = lines[baseIndex];
  const jid = base?.job_id;
  if (!jid) return lines;
  const names = new Set(managed.map(n => n.trim().toLowerCase()));
  const kept = lines.filter(li => !(li.addon && li.job_id === jid && names.has((li.description ?? '').trim().toLowerCase())));
  let at = kept.indexOf(base) + 1;
  while (at < kept.length && kept[at].addon && kept[at].job_id === jid) at++;
  const added: InvoiceLineItem[] = chosen.map(c => ({ description: c.description, qty: 1, rate: c.rate, addon: true, job_id: jid, edited: true }));
  return [...kept.slice(0, at), ...added, ...kept.slice(at)];
}

/** Remove a single line item by index (used for hand-entered/manual lines) and
 *  recompute totals. */
export async function removeLineItemAt(
  supabase: Supa,
  opts: { invoiceId: string; index: number },
): Promise<void> {
  const at = pinLine(opts.index);
  await saveInvoiceLines(supabase, opts.invoiceId, items => {
    const idx = at(items);
    return idx < 0 ? null : items.filter((_, i) => i !== idx);
  });
}

/** Detach a job from its invoice: revert the job to `completed`, strip its
 *  tagged line items from the invoice, and recompute the invoice totals.
 *  Returns the invoice's remaining line-item count (so the caller can offer to
 *  delete a now-empty invoice). Legacy line items without a job_id tag are left
 *  untouched. */
export async function removeJobFromInvoice(
  supabase: Supa,
  opts: {
    jobId: string;
    invoice: { id: string; line_items: InvoiceLineItem[] | null; tax_rate?: number; discount?: number };
  },
): Promise<{ remaining: number }> {
  // Only rewrite line items + totals when this job actually had tagged lines.
  // Legacy invoices (line items with no job_id) are left untouched so we never
  // corrupt totals computed under a different line-item shape. Reads the
  // invoice fresh (the caller's copy may be stale).
  const res = await saveInvoiceLines(supabase, opts.invoice.id, all => {
    const remaining = all.filter(li => li.job_id !== opts.jobId);
    return remaining.length !== all.length ? remaining : null;
  });
  const { error } = await supabase
    .from('jobs')
    .update({ status: 'completed', invoice_id: null, invoiced_at: null })
    .eq('id', opts.jobId);
  if (error) throw error;
  return { remaining: res?.after.length ?? 0 };
}

/** Move a job (and its tagged line items) from one invoice to another invoice of
 *  the same client. Recomputes both invoices. */
export async function moveJobToInvoice(
  supabase: Supa,
  opts: {
    jobId: string;
    from: { id: string; line_items: InvoiceLineItem[] | null; tax_rate?: number; discount?: number };
    to: { id: string; line_items: InvoiceLineItem[] | null; tax_rate?: number; discount?: number };
  },
): Promise<{ fromRemaining: number }> {
  // Fresh reads of both invoices (the caller's copies may be stale). Only
  // shuffle line items when this job has tagged lines on the source invoice;
  // otherwise just repoint the job (legacy invoices keep their lines intact).
  // Destination first: a failure part-way leaves the lines on both (visible,
  // fixable) instead of on neither (lost).
  const { data: src, error: srcErr } = await supabase.from('invoices').select('line_items').eq('id', opts.from.id).maybeSingle();
  if (srcErr) throw srcErr;
  const moved = ((src?.line_items ?? []) as InvoiceLineItem[]).filter(li => li.job_id === opts.jobId);
  let fromRemaining = ((src?.line_items ?? []) as InvoiceLineItem[]).length;
  if (moved.length > 0) {
    await saveInvoiceLines(supabase, opts.to.id, items => [...items.filter(li => li.job_id !== opts.jobId), ...moved]);
    const res = await saveInvoiceLines(supabase, opts.from.id, items => items.filter(li => li.job_id !== opts.jobId));
    fromRemaining = res?.after.length ?? 0;
  }

  const { error } = await supabase.from('jobs').update({ invoice_id: opts.to.id }).eq('id', opts.jobId);
  if (error) throw error;

  return { fromRemaining };
}

/** A client's open draft invoice — what "Generate invoice" on a job offers to
 *  add the job to instead of starting another invoice. */
export interface ClientDraftInvoice {
  id: string;
  client_id: string | null;
  invoice_number: string;
  issue_date: string | null;
  total_amount: number;
  line_items: InvoiceLineItem[] | null;
  tax_rate: number;
  discount: number;
  /** Distinct jobs already billed on this draft (from line job_id tags). */
  jobCount: number;
}

/**
 * Draft invoices for one client, newest first. Scoped to the job's branch when
 * it has one (an invoice files under a single location — adding a Branch-A job
 * to a Branch-B draft would hide it from Branch A's invoice list). Bounded:
 * a client with more than a handful of open drafts is not the case this serves.
 */
export async function fetchClientDraftInvoices(
  supabase: Supa,
  opts: { businessId: string; clientId: string | null; locationId?: string | null },
): Promise<ClientDraftInvoice[]> {
  if (!opts.clientId) return [];
  let q = supabase
    .from('invoices')
    .select('id, client_id, invoice_number, issue_date, total_amount, line_items, tax_rate, discount')
    .eq('business_id', opts.businessId)
    .eq('client_id', opts.clientId)
    .eq('status', 'draft');
  if (opts.locationId) q = q.eq('location_id', opts.locationId);
  const { data, error } = await q.order('created_at', { ascending: false }).limit(10);
  if (error || !data) return [];
  return (data as any[]).map((r) => {
    const items = (r.line_items ?? []) as InvoiceLineItem[];
    return {
      id: r.id,
      client_id: r.client_id,
      invoice_number: r.invoice_number ?? '',
      issue_date: r.issue_date ?? null,
      total_amount: Number(r.total_amount) || 0,
      line_items: items,
      tax_rate: Number(r.tax_rate) || 0,
      discount: Number(r.discount) || 0,
      jobCount: new Set(items.map((li) => li.job_id).filter(Boolean)).size,
    };
  });
}

/** Attach already-completed jobs (same client) to an EXISTING invoice: append
 *  their line items, recompute, and mark the jobs invoiced. Returns false if a
 *  job belongs to a different client than the invoice. */
export async function addJobsToInvoice(
  supabase: Supa,
  opts: {
    invoice: { id: string; client_id: string | null; line_items: InvoiceLineItem[] | null; tax_rate?: number; discount?: number };
    jobIds: string[];
    itemTypeLabels: Record<string, string>;
    hideItemTypes?: boolean;
    /** Job custom-field key to use as the qty for no-items lines (invoice_qty_field). */
    qtyField?: string | null;
  },
): Promise<{ ok: boolean }> {
  if (!opts.jobIds.length) return { ok: true };

  const { data: jobs } = await supabase.from('jobs').select('id, client_id, title, custom_fields').in('id', opts.jobIds);
  if (!jobs?.length) return { ok: false };
  // NOTE: jobs from a DIFFERENT client are allowed — the add-job picker lets you
  // consolidate another client's completed job onto this invoice on purpose (it
  // flags the other client's name). The invoice's own Bill-To is unchanged.
  const titleById = new Map<string, string>(jobs.map((j: any) => [j.id, j.title ?? '']));
  const jobById = new Map<string, any>(jobs.map((j: any) => [j.id, j]));

  const { data: jobItems } = await supabase.from('job_items').select('*').in('job_id', opts.jobIds);
  const added: InvoiceLineItem[] = [];
  for (const jid of opts.jobIds) {
    added.push(...lineItemsForJob(jid, titleById.get(jid) ?? '', (jobItems ?? []) as JobItemRow[], opts.itemTypeLabels, { hideTypes: opts.hideItemTypes, placeholderQty: placeholderQtyFor(jobById.get(jid) ?? {}, opts.qtyField) }));
  }
  // Appended to the invoice's CURRENT lines (fresh read, retried on a
  // concurrent save) — skipping jobs already on it so a double add can't bill twice.
  const adding = new Set(opts.jobIds);
  const res = await saveInvoiceLines(supabase, opts.invoice.id, items => {
    const already = new Set(items.map(li => li.job_id).filter(id => id && adding.has(id)));
    const fresh = added.filter(li => !already.has(li.job_id));
    return fresh.length ? [...items, ...fresh] : null;
  });
  if (!res) return { ok: false };

  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from('jobs')
    .update({ status: 'invoiced', invoice_id: opts.invoice.id, invoiced_at: nowIso })
    .in('id', opts.jobIds);
  if (error) throw error;

  return { ok: true };
}

/**
 * Link an existing (imported/manual) invoice line — one with no job_id — to a
 * job, WITHOUT changing its imported description/qty/rate. Sets the line's
 * job_id + edited (so the draft rebuild keeps it verbatim and never re-derives
 * the job into duplicate lines), and marks the job invoiced on this invoice so
 * it's tied together and not re-offered in the add-job picker.
 */
export async function linkLineToJob(
  supabase: Supa,
  opts: { invoiceId: string; index: number; jobId: string },
): Promise<{ ok: boolean }> {
  const at = pinLine(opts.index);
  const res = await saveInvoiceLines(supabase, opts.invoiceId, items => {
    const idx = at(items);
    return idx < 0 ? null : items.map((li, i) => (i === idx ? { ...li, job_id: opts.jobId, edited: true } : li));
  }, { keepTotals: true });
  if (!res?.saved) return { ok: false };
  await supabase
    .from('jobs')
    .update({ status: 'invoiced', invoice_id: opts.invoiceId, invoiced_at: new Date().toISOString() })
    .eq('id', opts.jobId);
  return { ok: true };
}

/**
 * Autoprice an invoice's UNPRICED lines from the price sheet. For each line whose
 * rate is 0, match its description to a price item and apply the client/state-aware
 * rate; lines that ALREADY have a price are left untouched (never overridden).
 * Works regardless of whether Materials & Labor is enabled — it prices whatever
 * line descriptions exist (job titles, imported names, manual items). Returns
 * how many lines were priced. Best-effort — the UI warns the user to verify.
 */
export interface AutopriceAmbiguous {
  /** Index into the invoice's line_items — stable, used to apply the user's pick. */
  index: number;
  description: string;
  /** The tied price items — the user picks one. */
  options: { id: string; name: string }[];
}

type LineJobContext = Map<string, { job_state: string | null; custom_fields: Record<string, unknown> | null; context: string; cfText: string }>;

/** Per-line state pricing + qty-from-custom-field + matcher text: each linked
 *  job's state, custom fields and notes, in one query. */
async function loadLineJobContext(supabase: Supa, lines: InvoiceLineItem[]): Promise<LineJobContext> {
  const jobIds = Array.from(new Set(lines.map(l => l.job_id).filter(Boolean))) as string[];
  const jobById: LineJobContext = new Map();
  if (jobIds.length) {
    const { data: jobs } = await supabase.from('jobs').select('id, job_state, custom_fields, title, description, worker_notes, internal_notes').in('id', jobIds);
    for (const j of (jobs ?? []) as { id: string; job_state: string | null; custom_fields: Record<string, unknown> | null; title: string | null; description: string | null; worker_notes: string | null; internal_notes: string | null }[]) {
      const cf = Object.values((j.custom_fields ?? {}) as Record<string, unknown>).map(String).join(' ');
      jobById.set(j.id, {
        job_state: j.job_state ?? null,
        custom_fields: j.custom_fields ?? null,
        // Extra text the matcher can use: title + description + BOTH note fields
        // + custom field values — so a note like "Zimmatic" disambiguates two
        // "Corner" items even when the line title is just the job name.
        context: `${j.title ?? ''} ${j.description ?? ''} ${j.worker_notes ?? ''} ${j.internal_notes ?? ''} ${cf}`,
        // Custom-field VALUES (Project Type etc.) — the higher-signal text that
        // wins ties, so "Nuevo" beats an incidental "pivot"/"tower" in the title.
        cfText: cf,
      });
    }
  }
  return jobById;
}

/** Sentinel `picks` value meaning "leave this line unpriced and price the rest".
 *  Without it a single undecidable tie blocked the whole run: the only way out
 *  of the picker was Cancel, which threw away every other line's price too. */
export const AUTOPRICE_SKIP = '__skip__';
export async function autopriceInvoice(
  supabase: Supa,
  opts: {
    invoiceId: string;
    items: PriceSheetItem[];
    clientId?: string | null;
    qtyField?: string | null;
    /** Resolve an ambiguous line (line index → chosen price-item id) — from the
     *  tie picker. Lines with a pick are priced with that item; the value
     *  AUTOPRICE_SKIP leaves that line unpriced WITHOUT blocking the rest. */
    picks?: Record<number, string>;
  },
  /** Internal: set on the single retry after a concurrent save. */
  _retried = false,
): Promise<{ matched: number; alreadyPriced: number; skipped: number; unmatched: string[]; ambiguous: AutopriceAmbiguous[] }> {
  if (!opts.items.length) return { matched: 0, alreadyPriced: 0, skipped: 0, unmatched: [], ambiguous: [] };
  const { data: inv } = await supabase
    .from('invoices')
    .select('id, line_items, tax_rate, discount, client_id, updated_at')
    .eq('id', opts.invoiceId)
    .single();
  if (!inv) return { matched: 0, alreadyPriced: 0, skipped: 0, unmatched: [], ambiguous: [] };
  const lines = (inv.line_items ?? []) as InvoiceLineItem[];

  // Client's state is the fallback for per-state pricing when a job has no
  // location state of its own (billed-to client sits in that state).
  let clientState: string | null = null;
  if (inv.client_id) {
    const { data: cl } = await supabase.from('clients').select('state').eq('id', inv.client_id).single();
    clientState = (cl as { state: string | null } | null)?.state ?? null;
  }

  const jobById = await loadLineJobContext(supabase, lines);

  let matched = 0;
  let alreadyPriced = 0;
  // Ties the user chose to leave unpriced — counted so the caller can stay
  // quiet instead of claiming "nothing matched" after a deliberate skip.
  let skipped = 0;
  // Text we searched for lines that didn't match — surfaced in the "no match"
  // message so the user can see exactly what to add a match term for.
  const unmatched: string[] = [];
  // Lines that tied between 2+ price items — the caller shows a picker.
  const ambiguous: AutopriceAmbiguous[] = [];
  const picks = opts.picks ?? {};

  // Price one line with a chosen item (shared by auto-match + user pick).
  // Returns the base line PLUS any flat add-on lines split off it (e.g. a $600
  // loading fee), so the base rate stays clean ($3.75/ft) instead of smearing
  // the flat fee into a nonsensical $4.21/ft.
  const priceWith = (
    li: InvoiceLineItem,
    item: PriceSheetItem,
    jctx: { job_state: string | null; custom_fields: Record<string, unknown> | null } | undefined,
    matchText: string,
  ): InvoiceLineItem[] => {
    const addons = matchingAddons(matchText, opts.items);
    const qty = Number(li.qty) || 0;
    // Prefer the mapped qty custom field (e.g. "Total ft"), then the line's own
    // qty, then a number pulled from the description.
    const fromField = placeholderQtyFor({ custom_fields: jctx?.custom_fields ?? null }, opts.qtyField);
    // When the business maps a qty custom field (e.g. "Total ft / lbs"), that
    // field is the source of truth: if the crew left it blank/0 we default to 1
    // so the user sees an obviously-unset qty, rather than scraping a number
    // out of the job title (a "Grain Bin 36x7R" title priced 36 lbs).
    const scraped = opts.qtyField && jctx ? null : extractQuantity(li.description ?? '');
    const measured = fromField ?? (qty > 1 ? qty : (scraped ?? 1));
    // Job's own state (normalized), else the client's state.
    const state = normStateCode(jctx?.job_state) ?? normStateCode(clientState);
    const priced = autopriceLine(item, measured, { state, clientId: opts.clientId }, addons, { splitFlatAddons: true });
    const base: InvoiceLineItem = {
      ...li,
      qty: priced.quantity,
      rate: priced.unitPrice,
      addonNote: priced.addonNote ?? null,
      priceBasis: priced.basis,
      price_item_id: item.id,
      ...(li.job_id ? { edited: true } : {}),
    };
    // Flat add-ons → their own line(s), tagged with the base line's job_id so
    // they move/remove with the job but display their own name (addon: true).
    const flatLines: InvoiceLineItem[] = priced.flatAddons.map(a => ({
      description: a.name,
      qty: 1,
      rate: a.rate,
      addon: true,
      price_item_id: a.id,
      ...(li.job_id ? { job_id: li.job_id, edited: true } : {}),
    }));
    return [base, ...flatLines];
  };

  const next: InvoiceLineItem[] = [];
  lines.forEach((li, index) => {
    // A split-off add-on line (loading fee, etc.) is autoprice's own output —
    // never re-match it (it would match its own add-on and cascade/duplicate).
    if (li.addon) { next.push(li); return; }
    // Don't override a line that already has a price.
    if ((Number(li.rate) || 0) > 0) { alreadyPriced++; next.push(li); return; }
    const jctx = li.job_id ? jobById.get(li.job_id) : undefined;
    const ctx = jctx?.context ?? '';
    const matchText = `${li.description ?? ''} ${ctx}`;
    const sug = suggestPriceItemDetailed(matchText, opts.items, jctx?.cfText, li.description ?? '');
    // Unique match → price it.
    if (sug.pick) { matched++; next.push(...priceWith(li, sug.pick.item, jctx, matchText)); return; }
    // Ambiguous tie → use the user's pick if we have one, else offer the options.
    if (sug.tied.length > 1) {
      // Explicitly skipped in the picker: leave it unpriced and, crucially, do
      // NOT report it as ambiguous — that's what lets the rest of the invoice
      // get priced instead of the whole run being blocked.
      if (picks[index] === AUTOPRICE_SKIP) { skipped++; next.push(li); return; }
      const chosen = picks[index] ? sug.tied.find(t => t.id === picks[index]) : undefined;
      if (chosen) { matched++; next.push(...priceWith(li, chosen, jctx, matchText)); return; }
      ambiguous.push({
        index,
        description: (li.description ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
        options: sug.tied.map(t => ({ id: t.id, name: t.name })),
      });
      next.push(li);
      return;
    }
    // No match at all → diagnostic text so the user can see what to add a term for.
    if (unmatched.length < 3) {
      const cands = diagnosePriceMatches(matchText, opts.items, jctx?.cfText);
      const candStr = cands.length
        ? cands.map(c => `${c.name} [${c.term}${c.prio ? '★' : ''}]`).join(', ')
        : '(no price-item term found in this text)';
      unmatched.push(`${(li.description ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)} → ${candStr}`);
    }
    next.push(li);
  });
  // Don't persist while any tie is unresolved: emitting flat add-on lines
  // shifts array indices, which would invalidate the picks the caller sends
  // back keyed by line index. Return the ties for the picker — the re-run with
  // picks (no ambiguity left) is what actually writes.
  if (ambiguous.length) return { matched: 0, alreadyPriced, skipped, unmatched, ambiguous };
  if (!matched) return { matched: 0, alreadyPriced, skipped, unmatched, ambiguous: [] };

  const { subtotal, tax, total } = computeTotals(next, inv.tax_rate ?? 0, inv.discount ?? 0);
  // Only if nobody saved since our read (see saveInvoiceLines); else re-run once on theirs.
  const { data: hit, error: upErr } = await supabase
    .from('invoices')
    .update({ line_items: next, subtotal_amount: subtotal, tax_amount: tax, total_amount: total })
    .eq('id', opts.invoiceId)
    .eq('updated_at', inv.updated_at)
    .select('id');
  if (upErr) throw upErr;
  if (!hit?.length) {
    if (_retried) throw new Error('invoice_changed_concurrently');
    return autopriceInvoice(supabase, opts, true);
  }
  return { matched, alreadyPriced, skipped, unmatched, ambiguous: [] };
}

/**
 * Backfill for commission pay: lines autopriced before price_item_id was
 * recorded carry a price but not WHICH price item. Re-run the same matcher
 * and tag unique matches — prices, quantities and totals are untouched.
 * Returns how many lines were tagged (0 = nothing to do / concurrent save).
 */
export async function tagInvoicePriceItems(supabase: Supa, invoiceId: string, items: PriceSheetItem[]): Promise<number> {
  if (!items.length) return 0;
  const { data: inv } = await supabase.from('invoices').select('id, line_items, updated_at').eq('id', invoiceId).maybeSingle();
  const lines = ((inv?.line_items ?? []) as InvoiceLineItem[]);
  const todo = lines.some(li => li.job_id && !li.addon && !li.price_item_id && (Number(li.rate) || 0) > 0);
  if (!inv || !todo) return 0;
  const jobById = await loadLineJobContext(supabase, lines);
  const byName = new Map(items.map(i => [i.name.trim().toLowerCase(), i]));
  let tagged = 0;
  const next = lines.map(li => {
    if (li.price_item_id || !li.job_id || (Number(li.rate) || 0) <= 0) return li;
    // A split-off add-on line is named after its add-on item.
    if (li.addon) {
      const hit = byName.get((li.description ?? '').trim().toLowerCase());
      if (!hit) return li;
      tagged++;
      return { ...li, price_item_id: hit.id };
    }
    const jctx = jobById.get(li.job_id);
    const sug = suggestPriceItemDetailed(`${li.description ?? ''} ${jctx?.context ?? ''}`, items, jctx?.cfText);
    if (!sug.pick) return li;
    tagged++;
    return { ...li, price_item_id: sug.pick.item.id };
  });
  if (!tagged) return 0;
  const { data: hit } = await supabase.from('invoices').update({ line_items: next })
    .eq('id', invoiceId).eq('updated_at', inv.updated_at).select('id');
  return hit?.length ? tagged : 0;
}

/** Increment the trailing digit run of an invoice number, preserving padding:
 *  "INV-258662" → "INV-258663", "INV-0099" → "INV-0100". No digits → append. */
export function bumpInvoiceNumber(n: string): string {
  const m = n.match(/^(.*?)(\d+)$/);
  if (!m) return `${n}-2`;
  const next = String(Number(m[2]) + 1).padStart(m[2].length, '0');
  return `${m[1]}${next}`;
}

/** Insert an invoice, retrying with a bumped number on a unique-number
 *  collision (23505). The auto-number is COUNT-based, so deleting any invoice
 *  makes the next generated number collide with an existing row — this walks
 *  forward until a free number is found instead of failing the save. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function insertInvoiceUnique(
  supabase: Supa,
  row: Record<string, unknown>,
  maxTries = 50,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<{ data: any | null; error: any | null }> {
  let number = String(row.invoice_number ?? '');
  for (let i = 0; i < maxTries; i++) {
    const { data, error } = await supabase
      .from('invoices')
      .insert({ ...row, invoice_number: number })
      .select()
      .single();
    if (!error) return { data, error: null };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((error as any).code !== '23505') return { data: null, error };
    number = bumpInvoiceNumber(number);
  }
  return { data: null, error: { message: 'invoice_number_exhausted' } };
}


/**
 * The number a NEW invoice will actually get. `nextInvoiceNumber()` is
 * count-based (start + how many invoices exist), so any deleted invoice — or
 * an import whose numbers run past start+count — makes it land on a number
 * that is already taken. insertInvoiceUnique() then walks forward on the
 * 23505, which is why the form used to SHOW one number and save another.
 *
 * This resolves the same walk up front: it asks which of the next 50
 * candidates already exist (one query) and returns the first free one,
 * repeating if a whole batch is taken. On any error it returns the plain
 * count-based number, i.e. exactly the old behaviour — the save still
 * guarantees uniqueness either way.
 */
export async function previewInvoiceNumber(
  supabase: Supa,
  opts: { businessId: string; lang: InvoiceLang; startNumber: number | null | undefined; count: number },
): Promise<string> {
  const BATCH = 50;
  let candidate = nextInvoiceNumber(opts.lang, opts.startNumber, opts.count);
  for (let round = 0; round < 20; round++) {
    const batch: string[] = [];
    let n = candidate;
    for (let i = 0; i < BATCH; i++) {
      batch.push(n);
      n = bumpInvoiceNumber(n);
    }
    const { data, error } = await supabase
      .from('invoices')
      .select('invoice_number')
      .eq('business_id', opts.businessId)
      .in('invoice_number', batch);
    if (error) return candidate;
    const taken = new Set(((data ?? []) as { invoice_number: string }[]).map(r => r.invoice_number));
    const free = batch.find(b => !taken.has(b));
    if (free) return free;
    candidate = n; // every candidate in this batch is taken — continue past it
  }
  return candidate;
}
