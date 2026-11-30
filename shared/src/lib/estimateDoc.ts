// The estimate / proposal PDF HTML — one builder for the phone's "Download
// PDF" and for Gmail sending on web + mobile (shared/src/lib/gmailSend.ts).
// Renders through the invoice theme engine, so it looks like the invoices.

import { buildInvoiceHtml, buildInvoiceViewModel, invoiceDefaultLanguage, resolveConfig, type InvoiceBranding, type InvoiceDocData } from './invoiceTemplate';
import { formatDateTimeLong } from './format';

export interface EstimateBusiness {
  name: string; logo_url?: string | null; city?: string | null; state?: string | null;
  address?: string | null; postal_code?: string | null; tax_id?: string | null;
  license_number?: string | null; email?: string | null; phone?: string | null; website?: string | null;
  invoice_template?: unknown;
}
export interface EstimateJob {
  estimate_number?: string | null; issue_date?: string | null; expiry_date?: string | null;
  subtotal_amount: number; tax_rate?: number | null; tax_amount?: number | null; total_amount: number;
  description?: string | null; notes?: string | null;
  client_signature?: string | null; client_signed_name?: string | null; client_responded_at?: string | null;
  clients?: { first_name: string; last_name: string; company?: string | null } | null;
}

export function buildEstimateHtml(o: {
  business: EstimateBusiness;
  job: EstimateJob;
  items: { description: string; quantity: number; unit_price: number; total: number }[];
  locale: string;
  dateLocale: string;
  preparedBy: string | null;
  /** full.proposal.signedByLine — "Signed by {{name}} on {{date}}". */
  signedByLine: string;
}): string {
  const { business: biz, job, items } = o;
  const itemSum = items.reduce((s, i) => s + i.total, 0);
  const branding: InvoiceBranding = {
    name: biz.name, logoUrl: biz.logo_url ?? null, city: biz.city ?? null, state: biz.state ?? null,
    address: biz.address ?? null, postalCode: biz.postal_code ?? null, taxId: biz.tax_id ?? null,
    licenseNumber: biz.license_number ?? null, email: biz.email ?? null, phone: biz.phone ?? null, website: biz.website ?? null,
  };
  const docData: InvoiceDocData = {
    invoiceNumber: job.estimate_number ?? '',
    status: 'draft',
    issueDate: job.issue_date ?? '',
    dueDate: job.expiry_date ?? null,
    lineItems: items.map(i => ({ description: i.description, qty: i.quantity, rate: i.unit_price })),
    subtotalAmount: job.subtotal_amount > 0 ? job.subtotal_amount : itemSum,
    taxRate: job.tax_rate ?? 0,
    taxAmount: job.tax_amount ?? 0,
    totalAmount: job.total_amount > 0 ? job.total_amount : itemSum,
    notes: null,
    language: invoiceDefaultLanguage(biz.invoice_template as Parameters<typeof invoiceDefaultLanguage>[0], o.locale as Parameters<typeof invoiceDefaultLanguage>[1]),
    clients: job.clients
      ? [{ firstName: job.clients.first_name, lastName: job.clients.last_name, email: null, phoneCell: null, company: job.clients.company ?? null }]
      : [],
    docType: 'estimate',
    estimateDescription: job.description ?? null,
    estimateTerms: job.notes ?? null,
    estimatePreparedBy: o.preparedBy,
    estimateSignature: job.client_signature
      ? {
          image: job.client_signature,
          line: o.signedByLine
            .replace('{{name}}', job.client_signed_name ?? '')
            .replace('{{date}}', job.client_responded_at ? formatDateTimeLong(job.client_responded_at, o.dateLocale) : ''),
        }
      : null,
  };
  return buildInvoiceHtml(buildInvoiceViewModel(resolveConfig(null, biz.invoice_template as Parameters<typeof resolveConfig>[1]), docData, branding));
}
