// Custom subject/body for every email Amixos writes (Ajustes → Correos).
// The invoice email keeps its own columns (businesses.invoice_email_subject /
// _body, migration 113); the rest live in businesses.email_templates (jsonb,
// migration 288). Blank = the app's standard localized text.
//
// email_templates is NOT in the start-up business query: until migration 288
// is run that select would fail and the app wouldn't load. It's read on demand
// here instead, and a missing column simply means "no custom text".

import { INVOICE_EMAIL_TOKENS, renderInvoiceEmail } from './invoiceEmail';
import type { Dictionary } from '../i18n/dict';

export type EmailKind = 'invoice' | 'reminder' | 'reminder_overdue' | 'proposal' | 'price_sheet' | 'policy';
export const EMAIL_KINDS: EmailKind[] = ['invoice', 'reminder', 'reminder_overdue', 'proposal', 'price_sheet', 'policy'];

export interface EmailTpl { subject: string | null; body: string | null }
export type EmailTemplates = Partial<Record<Exclude<EmailKind, 'invoice'>, { subject?: string | null; body?: string | null }>>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseLike = { from: (t: string) => any };

/** The business's custom templates (jsonb). {} when unset, unreadable or the
 *  column doesn't exist yet. */
export async function fetchEmailTemplates(supabase: SupabaseLike, businessId: string): Promise<EmailTemplates> {
  try {
    const { data, error } = await supabase.from('businesses').select('email_templates').eq('id', businessId).maybeSingle();
    if (error || !data) return {};
    const v = (data as { email_templates?: unknown }).email_templates;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as EmailTemplates) : {};
  } catch {
    return {};
  }
}

/** Custom subject/body for `kind` (null = use the default). */
export function customEmail(
  kind: EmailKind,
  templates: EmailTemplates,
  biz?: { invoice_email_subject?: string | null; invoice_email_body?: string | null } | null,
): EmailTpl {
  const clean = (s: string | null | undefined) => (s && s.trim() ? s : null);
  if (kind === 'invoice') return { subject: clean(biz?.invoice_email_subject), body: clean(biz?.invoice_email_body) };
  const t = templates[kind];
  return { subject: clean(t?.subject), body: clean(t?.body) };
}

/** Replace every {{token}} (all occurrences). */
export function fillTokens(tpl: string, vars: Record<string, string>): string {
  let out = tpl;
  for (const [k, v] of Object.entries(vars)) out = out.split(`{{${k}}}`).join(v);
  return out;
}

export interface TokenChip { key: string; es: string; en: string }

/** Insertable {{tokens}} per email, for the settings editor's chips. */
export const EMAIL_KIND_TOKENS: Record<EmailKind, TokenChip[]> = {
  invoice: INVOICE_EMAIL_TOKENS,
  reminder: INVOICE_EMAIL_TOKENS,
  reminder_overdue: INVOICE_EMAIL_TOKENS,
  // {{due_date}} is the proposal's expiry date.
  proposal: INVOICE_EMAIL_TOKENS,
  price_sheet: [
    { key: 'name', es: '{{name}}', en: '{{name}}' },
    { key: 'business', es: '{{business}}', en: '{{business}}' },
  ],
  policy: [
    { key: 'agent', es: '{{agent}}', en: '{{agent}}' },
    { key: 'docs', es: '{{docs}}', en: '{{docs}}' },
    { key: 'details', es: '{{details}}', en: '{{details}}' },
    { key: 'business', es: '{{business}}', en: '{{business}}' },
  ],
};

/** The standard (built-in) subject/body for `kind` in the current language —
 *  the editor's placeholders and what "Use standard" falls back to. */
export function standardEmail(d: Dictionary, kind: EmailKind): { subject: string; body: string } {
  const inv = d.dashboard.invoices;
  switch (kind) {
    case 'invoice': return { subject: inv.emailSubject, body: inv.emailBody };
    case 'reminder': return { subject: inv.reminders.emailSubject, body: inv.reminders.emailBody };
    case 'reminder_overdue': return { subject: inv.reminders.emailSubjectOverdue, body: inv.reminders.emailBodyOverdue };
    case 'proposal': return { subject: d.dashboard.jobs.detail.emailSubject, body: d.dashboard.jobs.detail.emailBody };
    case 'price_sheet': return { subject: d.dashboard.settings.priceSheet.emailSubject, body: d.dashboard.settings.priceSheet.emailBody };
    case 'policy': return { subject: d.dashboard.clients.detail.policy.subjectBoth, body: d.dashboard.clients.detail.policy.body };
  }
}

/** "Send me a test" in Ajustes → Correos: `kind`'s wording (the unsaved draft,
 *  blank = standard) filled with SAMPLE values, so the user sees exactly what
 *  a client gets. Invoice-style emails go through renderInvoiceEmail (aliases +
 *  the link line dropped when the delivery has no link), like a real send. */
export function sampleEmail(
  kind: EmailKind,
  draft: { subject: string; body: string },
  std: { subject: string; body: string },
  opts: { business: string; lang: 'es' | 'en'; delivery?: string | null; today: string },
): { subject: string; body: string } {
  const subjectTpl = draft.subject.trim() || std.subject;
  const bodyTpl = draft.body.trim() || std.body;
  const es = opts.lang === 'es';
  if (kind === 'price_sheet' || kind === 'policy') {
    const vars: Record<string, string> = {
      name: es ? 'Ana' : 'Alex',
      business: opts.business,
      agent: es ? 'Ana' : 'Alex',
      docs: 'COI',
      details: es ? 'Cliente de ejemplo\n123 Calle Principal' : 'Sample Client\n123 Main St',
    };
    return { subject: fillTokens(subjectTpl, vars), body: fillTokens(bodyTpl, vars) };
  }
  const delivery = opts.delivery || 'pdf';
  const includeLink = kind !== 'invoice' && kind !== 'reminder' && kind !== 'reminder_overdue'
    ? true
    : delivery === 'link' || delivery === 'both';
  return renderInvoiceEmail({
    subjectTemplate: subjectTpl,
    bodyTemplate: bodyTpl,
    defaultSubject: std.subject,
    defaultBody: std.body,
    vars: {
      number: 'INV-1001',
      link: includeLink ? 'https://amixos.com/factura/ejemplo' : '',
      client: es ? 'Ana García' : 'Alex Smith',
      firstName: es ? 'Ana' : 'Alex',
      lastName: es ? 'García' : 'Smith',
      company: es ? 'Empresa de Ejemplo' : 'Sample Company',
      business: opts.business,
      total: '$1,250.00',
      dueDate: opts.today,
    },
  });
}
