// The PDF attached to a "Send me a test" email (Ajustes → Correos): a SAMPLE
// invoice / estimate in the business's own design, logo and details, matching
// the sample values in sampleEmail() ($1,250.00, INV-1001). Only for emails
// that carry a PDF in a real send.

import { buildInvoiceHtml, buildInvoiceViewModel, invoiceDefaultLanguage, resolveConfig, type InvoiceDocData } from './invoiceTemplate';
import { buildEstimateHtml, type EstimateBusiness } from './estimateDoc';
import type { EmailKind } from './emailTemplates';

export function sampleAttachment(
  kind: EmailKind,
  biz: EstimateBusiness,
  opts: { lang: 'es' | 'en'; delivery?: string | null; today: string },
): { filename: string; html: string } | null {
  const es = opts.lang === 'es';
  const lines = [
    { description: es ? 'Mano de obra (ejemplo)' : 'Labor (sample)', quantity: 10, unit_price: 85, total: 850 },
    { description: es ? 'Materiales (ejemplo)' : 'Materials (sample)', quantity: 1, unit_price: 400, total: 400 },
  ];
  const client = es
    ? { first_name: 'Ana', last_name: 'García', company: 'Empresa de Ejemplo' }
    : { first_name: 'Alex', last_name: 'Smith', company: 'Sample Company' };

  if (kind === 'proposal') {
    return {
      filename: 'EST-1001',
      html: buildEstimateHtml({
        business: biz,
        job: {
          estimate_number: 'EST-1001', issue_date: opts.today, expiry_date: opts.today,
          subtotal_amount: 1250, total_amount: 1250, clients: client,
        },
        items: lines,
        locale: opts.lang,
        dateLocale: es ? 'es-MX' : 'en-US',
        preparedBy: null,
        signedByLine: '',
      }),
    };
  }

  const invoiceKind = kind === 'invoice' || kind === 'reminder' || kind === 'reminder_overdue';
  const delivery = opts.delivery || 'pdf';
  if (!invoiceKind || !(delivery === 'pdf' || delivery === 'both')) return null;

  const template = biz.invoice_template as Parameters<typeof resolveConfig>[1];
  const doc: InvoiceDocData = {
    invoiceNumber: 'INV-1001',
    status: 'sent',
    issueDate: opts.today,
    dueDate: opts.today,
    lineItems: lines.map(l => ({ description: l.description, qty: l.quantity, rate: l.unit_price })),
    subtotalAmount: 1250,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 1250,
    // The business's default invoice notes (payment instructions), like a new invoice.
    notes: (biz as { invoice_notes_default?: string | null }).invoice_notes_default ?? null,
    language: invoiceDefaultLanguage(template as Parameters<typeof invoiceDefaultLanguage>[0], opts.lang as Parameters<typeof invoiceDefaultLanguage>[1]),
    clients: [{ firstName: client.first_name, lastName: client.last_name, company: client.company, email: null, phoneCell: null }],
  };
  return {
    filename: 'INV-1001',
    html: buildInvoiceHtml(buildInvoiceViewModel(resolveConfig(null, template), doc, {
      name: biz.name, logoUrl: biz.logo_url ?? null, city: biz.city ?? null, state: biz.state ?? null,
      address: biz.address ?? null, postalCode: biz.postal_code ?? null, taxId: biz.tax_id ?? null,
      licenseNumber: biz.license_number ?? null, email: biz.email ?? null, phone: biz.phone ?? null, website: biz.website ?? null,
    })),
  };
}
