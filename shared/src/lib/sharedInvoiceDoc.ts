// The invoice as the token-gated RPC get_shared_invoice (061) returns it, and
// the view model built from it. Shared by the public invoice page and the
// automatic reminder emails (web /api/cron/invoice-reminders), so the PDF a
// client gets by email matches the page they can open.

import {
  resolveConfig,
  buildInvoiceViewModel,
  type InvoiceBranding,
  type InvoiceDocData,
  type InvoiceViewModel,
} from './invoiceTemplate';
import type { InvoiceLang } from '../i18n/invoice';

export interface SharedInvoiceClient {
  first_name: string;
  last_name: string;
  email: string | null;
  phone_cell: string | null;
  company: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
}
export interface SharedInvoiceBusiness {
  name: string;
  logo_url: string | null;
  city: string | null;
  state: string | null;
  address: string | null;
  postal_code: string | null;
  tax_id: string | null;
  license_number: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  invoice_template: Record<string, unknown> | null;
}
export interface SharedInvoiceRaw {
  id: string;
  invoice_number: string;
  status: string;
  issue_date: string;
  due_date: string | null;
  line_items: { description: string; qty: number; rate: number; job_id?: string | null; addon?: boolean }[];
  /** jobId → current title (migration 229); absent before it runs. */
  job_titles?: Record<string, string> | null;
  subtotal_amount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  notes: string | null;
  language: InvoiceLang;
  template_config: Record<string, unknown> | null;
  custom_fields: Record<string, string> | null;
  // Optional: resolved {key,label,value}[] from the RPC (migration 067) — gives
  // the structured "Custom fields" section proper labels on the public page.
  custom_fields_resolved: { key: string; label: string; value: string }[] | null;
  clients: SharedInvoiceClient | null;
  invoice_clients: { clients: SharedInvoiceClient }[];
  businesses: SharedInvoiceBusiness | null;
}

export function sharedInvoiceViewModel(raw: SharedInvoiceRaw): InvoiceViewModel {
  const clientList: SharedInvoiceClient[] = raw.invoice_clients?.length
    ? raw.invoice_clients.map(ic => ic.clients)
    : raw.clients
      ? [raw.clients]
      : [];

  // Custom fields: prefer the RPC's resolved {key,label,value} (proper labels);
  // otherwise build from the raw custom_fields map (freeform elements still get
  // nice labels from their own snapshot).
  const customFields = raw.custom_fields_resolved?.length
    ? raw.custom_fields_resolved.filter(f => f.value != null && f.value !== '')
    : Object.entries(raw.custom_fields ?? {})
        .filter(([, v]) => v != null && v !== '')
        .map(([key, value]) => ({ key, label: key, value: String(value) }));

  const invoice: InvoiceDocData = {
    invoiceNumber: raw.invoice_number,
    status: raw.status,
    issueDate: raw.issue_date,
    dueDate: raw.due_date,
    lineItems: raw.line_items ?? [],
    subtotalAmount: raw.subtotal_amount,
    taxRate: raw.tax_rate,
    taxAmount: raw.tax_amount,
    totalAmount: raw.total_amount,
    notes: raw.notes,
    language: raw.language ?? 'es',
    clients: clientList.map(c => ({
      firstName: c.first_name,
      lastName: c.last_name,
      email: c.email,
      phoneCell: c.phone_cell,
      company: c.company,
      address: c.address,
      city: c.city,
      state: c.state,
      zip: c.zip_code,
    })),
    customFields,
    // Single-line jobs print under the job's current name, matching the app.
    jobTitles: raw.job_titles ?? null,
  };

  const b = raw.businesses;
  const branding: InvoiceBranding = {
    name: b?.name ?? '',
    logoUrl: b?.logo_url ?? null,
    city: b?.city ?? null,
    state: b?.state ?? null,
    address: b?.address ?? null,
    postalCode: b?.postal_code ?? null,
    taxId: b?.tax_id ?? null,
    licenseNumber: b?.license_number ?? null,
    email: b?.email ?? null,
    phone: b?.phone ?? null,
    website: b?.website ?? null,
  };

  const config = resolveConfig(raw.template_config, b?.invoice_template ?? null);
  return buildInvoiceViewModel(config, invoice, branding);
}
