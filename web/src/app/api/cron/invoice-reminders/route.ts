import { NextResponse, type NextRequest } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getDictionary } from '@amixos/shared/i18n/dict';
import { addDaysISO, todayLocalISO } from '@amixos/shared/lib/format';
import { renderInvoiceEmail } from '@amixos/shared/lib/invoiceEmail';
import { customEmail, fetchEmailTemplates, standardEmail } from '@amixos/shared/lib/emailTemplates';
import { fetchClientOwnEmails, resolveClientRecipients } from '@amixos/shared/lib/clientRecipients';
import { activeBillThrough } from '@amixos/shared/lib/invoiceBillThrough';
import { invoiceTakesReminders } from '@amixos/shared/lib/invoiceReminders';
import {
  AUTO_REMINDERS_SELECT_COLUMNS, autoReminderDue, autoReminderState, settingsFromRow,
} from '@amixos/shared/lib/autoReminders';
import { buildInvoiceHtml } from '@amixos/shared/lib/invoiceTemplate';
import { sharedInvoiceViewModel, type SharedInvoiceRaw } from '@amixos/shared/lib/sharedInvoiceDoc';
import { secureShareToken } from '@amixos/shared/lib/shareToken';

// Automatic payment-reminder emails (migration 289). pg_cron POSTs here hourly
// through the morning with the shared CRON_SECRET. Each run sends a small
// batch: the email + PDF are built with the SAME shared code as a manual
// "Send reminder", then sent through the API's Gmail send. Every send is logged
// in invoice_reminders (method email, automatic) — that log is also what spaces
// the next one, so a later run never repeats today's.

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // seconds; each run stops at TIME_BUDGET_MS to stay under it

const BATCH = 10; // sends per run — PDF rendering takes a few seconds each
const TIME_BUDGET_MS = 45_000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = any;

function secretOk(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET;
  const got = req.headers.get('x-cron-secret') ?? '';
  if (!expected) return false;
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const INVOICE_COLS =
  'id, invoice_number, status, due_date, total_amount, amount_paid, billed_through, auto_reminders, last_reminded_on, language, share_token, client_id, invoice_clients(client_id)';

export async function POST(req: NextRequest) {
  // Same as the API's cronOk: a missing env var is a setup error, not a bad caller.
  if (!process.env.CRON_SECRET) return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 });
  if (!secretOk(req)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return NextResponse.json({ error: 'NEXT_PUBLIC_API_URL missing' }, { status: 500 });

  const admin: Admin = createSupabaseAdminClient();
  const origin = req.nextUrl.origin;
  const today = todayLocalISO(); // server runs UTC; the cron fires 15–20 UTC = same US day
  const started = Date.now();
  let sent = 0;
  const failures: string[] = [];

  const { data: businesses, error: bizErr } = await admin.from('businesses')
    .select(`id, name, invoice_email_delivery, gmail_sender_user_id, ${AUTO_REMINDERS_SELECT_COLUMNS}`)
    .eq('auto_reminders_enabled', true);
  if (bizErr) return NextResponse.json({ error: bizErr.message }, { status: 500 });

  for (const biz of businesses ?? []) {
    if (sent >= BATCH || Date.now() - started > TIME_BUDGET_MS) break;
    const cfg = settingsFromRow(biz);
    if (!cfg.sender && !biz.gmail_sender_user_id) continue;

    // Open invoices at least `firstDays` past due. Paged: CLAUDE.md 1000-row rule.
    const latestDue = addDaysISO(today, -cfg.firstDays);
    const invoices: Admin[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await admin.from('invoices').select(INVOICE_COLS)
        .eq('business_id', biz.id).in('status', ['sent', 'overdue'])
        .not('due_date', 'is', null).lte('due_date', latestDue)
        .or('auto_reminders.is.null,auto_reminders.eq.true')
        .order('due_date', { ascending: true })
        .range(from, from + 999);
      if (error) { failures.push(`${biz.id}: ${error.message}`); break; }
      invoices.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }

    const candidates = invoices.filter(inv =>
      invoiceTakesReminders(inv.status)
      && Number(inv.total_amount ?? 0) - Number(inv.amount_paid ?? 0) > 0.005
      && autoReminderState({
        setting: inv.auto_reminders, dueDate: inv.due_date, since: cfg.since,
        billedThrough: !!activeBillThrough(inv.billed_through),
      }).on);
    if (!candidates.length) continue;

    // How many automatic reminders each has had (bounded: a few rows per invoice).
    const autoCount = new Map<string, number>();
    for (let i = 0; i < candidates.length; i += 200) {
      const ids = candidates.slice(i, i + 200).map(c => c.id);
      const { data } = await admin.from('invoice_reminders').select('invoice_id')
        .in('invoice_id', ids).eq('automatic', true);
      for (const r of data ?? []) autoCount.set(r.invoice_id, (autoCount.get(r.invoice_id) ?? 0) + 1);
    }

    const due = candidates.filter(inv => autoReminderDue({
      today, dueDate: inv.due_date, lastRemindedOn: inv.last_reminded_on,
      autoCount: autoCount.get(inv.id) ?? 0,
      firstDays: cfg.firstDays, everyDays: cfg.everyDays, max: cfg.max,
    }));
    if (!due.length) continue;

    const templates = await fetchEmailTemplates(admin, biz.id);
    let bizError: string | null = null;

    for (const inv of due) {
      if (sent >= BATCH || Date.now() - started > TIME_BUDGET_MS) break;
      const r = await sendOne(admin, { apiUrl, origin, today, biz, inv, templates, senderUserId: cfg.sender });
      if (!('error' in r)) {
        sent++;
        bizError = null;
        continue;
      }
      if (r.skip) continue;
      bizError = r.error;
      failures.push(`${inv.id}: ${r.error}`);
      // Gmail gone → every other send would fail the same way.
      if (r.error === 'gmail_not_connected' || r.error === 'reconnect_required') break;
    }

    await admin.from('businesses').update(bizError
      ? { auto_reminders_error: bizError, auto_reminders_error_at: new Date().toISOString() }
      : { auto_reminders_error: null, auto_reminders_error_at: null }).eq('id', biz.id);
  }

  return NextResponse.json({ sent, failures });
}

async function sendOne(admin: Admin, ctx: {
  apiUrl: string; origin: string; today: string;
  biz: Admin; inv: Admin; templates: Awaited<ReturnType<typeof fetchEmailTemplates>>; senderUserId: string | null;
}): Promise<{ ok: true } | { ok: false; skip?: boolean; error: string }> {
  const { biz, inv } = ctx;
  const lang = inv.language === 'en' ? 'en' : 'es';

  const clientId: string | null = inv.invoice_clients?.[0]?.client_id ?? inv.client_id ?? null;
  const own = await fetchClientOwnEmails(admin, clientId);
  const recipients = await resolveClientRecipients(admin, clientId, own, { kind: 'invoice' });
  if (!recipients.to.length) return { ok: false, skip: true, error: 'no_email' };

  // A share token is needed for the PDF data (and the link). Mint one if this
  // invoice never had one — only when still empty, so a concurrent mint wins.
  let token: string | null = inv.share_token;
  if (!token) {
    const fresh = secureShareToken();
    await admin.from('invoices').update({ share_token: fresh }).eq('id', inv.id).is('share_token', null);
    const { data } = await admin.from('invoices').select('share_token').eq('id', inv.id).maybeSingle();
    token = data?.share_token ?? null;
  }
  if (!token) return { ok: false, error: 'no_share_token' };

  const delivery = biz.invoice_email_delivery || 'pdf';
  const includeLink = delivery === 'link' || delivery === 'both';
  const includePdf = delivery === 'pdf' || delivery === 'both';

  const { data: c } = clientId
    ? await admin.from('clients').select('first_name, last_name, company').eq('id', clientId).maybeSingle()
    : { data: null };
  const custom = customEmail('reminder_overdue', ctx.templates);
  const std = standardEmail(getDictionary(lang), 'reminder_overdue');
  const { subject, body } = renderInvoiceEmail({
    subjectTemplate: custom.subject,
    bodyTemplate: custom.body,
    defaultSubject: std.subject,
    defaultBody: std.body,
    vars: {
      number: inv.invoice_number,
      link: includeLink ? `${ctx.origin}/${lang === 'en' ? 'invoice' : 'factura'}/${token}` : '',
      client: c ? `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim() : '',
      firstName: c?.first_name ?? '',
      lastName: c?.last_name ?? '',
      company: c?.company ?? '',
      business: biz.name ?? '',
      total: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(inv.total_amount ?? 0)),
      dueDate: inv.due_date ?? '',
    },
  });

  let attachment: { filename: string; html: string } | null = null;
  if (includePdf) {
    const { data: raw } = await admin.rpc('get_shared_invoice', { p_token: token });
    if (!raw) return { ok: false, error: 'pdf_data_missing' };
    attachment = { filename: inv.invoice_number, html: buildInvoiceHtml(sharedInvoiceViewModel(raw as SharedInvoiceRaw)) };
  }

  // Log FIRST: the row is what spaces the next reminder, so a send whose log
  // failed would be re-sent every hour. Removed again if the send fails.
  const { data: logRow, error: logErr } = await admin.from('invoice_reminders').insert({
    business_id: biz.id, invoice_id: inv.id, reminded_on: ctx.today, method: 'email', automatic: true,
  }).select('id').single();
  if (logErr || !logRow) return { ok: false, error: 'log_failed' };
  const unlog = () => admin.from('invoice_reminders').delete().eq('id', logRow.id);

  let res: Response;
  try {
    res = await fetch(`${ctx.apiUrl}/api/v1/cron/gmail/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-cron-secret': process.env.CRON_SECRET ?? '' },
      body: JSON.stringify({
        business_id: biz.id, sender_user_id: ctx.senderUserId,
        to: recipients.to, cc: recipients.cc, subject, body, attachment,
      }),
    });
  } catch {
    await unlog();
    return { ok: false, error: 'send_failed' };
  }
  if (!res.ok) {
    await unlog();
    const msg = (await res.json().catch(() => null))?.message;
    return { ok: false, error: typeof msg === 'string' ? msg : 'send_failed' };
  }
  return { ok: true };
}
