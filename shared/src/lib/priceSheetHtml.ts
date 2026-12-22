// Standalone HTML for the client-facing price sheet — web preview, web print,
// Gmail PDF and mobile PDF all render this one document. Pricing resolves
// through applicableRate (client > state > base), identical to autoprice.
//
// It is drawn BY THE INVOICE THEME ENGINE (buildInvoiceHtml): same header
// layouts, fonts, logo, table header fills, footer strip and decorations as the
// invoice. Categories become section rows in the items table, the price sits in
// the right-hand column, and the invoice-only blocks (totals, payment, notes,
// custom fields) are switched off. The price-sheet template picks the layout:
// 'invoice' = follow the invoice design, or any invoice preset on its own.

import { applicableRate, type PriceSheetItem, type RateContext } from './priceSheet';
import { normalizePriceSheetTemplate, orderCategories } from './priceSheetTemplate';
import { formatDateLong } from './format';
import {
  applyPreset, buildInvoiceHtml, buildInvoiceViewModel, resolveConfig,
  type InvoiceLang, type InvoiceSectionId, type InvoiceTemplateConfig,
} from './invoiceTemplate';

const UNCAT = '__uncategorized__';
const ADDONS = '__additional_charges__';
// Notes stays: it carries the sheet's bottom note (template.footerNote).
const INVOICE_ONLY: InvoiceSectionId[] = ['totals', 'customFields', 'paymentInstructions'];

export interface PriceSheetHtmlLabels {
  sheetTitle: string;
  generatedOn: string;
  preparedFor: string;
  flatWord: string;
  additionalCharges: string;
  uncategorized: string;
}

/** The invoice-engine config a price sheet renders with: the invoice design or
 *  the chosen layout (keeping the business's logo settings), its own accent if
 *  set, flow layout, and only header / prepared-for / prices / footer. */
export function priceSheetThemeConfig(template: unknown, invoiceTemplate: unknown): InvoiceTemplateConfig {
  const tpl = normalizePriceSheetTemplate(template);
  const inv = resolveConfig(null, invoiceTemplate ?? null);
  const base = tpl.layout === 'invoice'
    ? inv
    : { ...applyPreset(tpl.layout, inv), showLogo: inv.showLogo, logoSize: inv.logoSize, logoPx: inv.logoPx };
  return {
    ...base,
    // "Match my invoice" is the invoice exactly — the price-sheet color only
    // recolors the other templates.
    accentColor: tpl.layout === 'invoice' ? base.accentColor : (tpl.accentOverride ?? base.accentColor),
    // A freeform invoice's hand-placed elements are invoice fields — a price
    // sheet takes the same theme in flow form.
    layoutMode: 'flow',
    elements: [],
    sections: base.sections.map(sec => (INVOICE_ONLY.includes(sec.id) ? { ...sec, show: false } : sec)),
    columns: { qty: false, rate: false, total: true },
  };
}

export function buildPriceSheetHtml(opts: {
  items: PriceSheetItem[];
  ctx: RateContext;
  businessName: string;
  logoUrl?: string | null;
  /** Pre-built address/contact lines (street, city-state-zip, phone, email). */
  businessLines: string[];
  /** businesses.price_sheet_template (raw jsonb ok) — layout, accent, section
   *  order and exclusions. */
  template: unknown;
  /** businesses.invoice_template (raw jsonb ok) — the theme the layout is
   *  drawn with ("Match my invoice" uses it as-is). */
  invoiceTemplate?: unknown;
  labels: PriceSheetHtmlLabels;
  stateLabel: string;
  /** The client a sheet is for (null = a state sheet). Which parts print is
   *  the template's showCompany / showContact. */
  customer?: { company: string | null; contact: string | null } | null;
  todayStr: string;
  /** Column headings' language — the app's, so they match `labels`. */
  lang?: InvoiceLang;
}): string {
  const tpl = normalizePriceSheetTemplate(opts.template);
  const cfg = priceSheetThemeConfig(opts.template, opts.invoiceTemplate);
  const lang: InvoiceLang = opts.lang ?? cfg.defaultLanguage;
  const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const priceDisplay = (item: PriceSheetItem, plus = false) => {
    const m = `${plus ? '+ ' : ''}${money(applicableRate(item, opts.ctx))}`;
    if (item.pricingMode === 'flat') return `${m} ${opts.labels.flatWord}`;
    return item.unitLabel ? `${m} / ${item.unitLabel}` : m;
  };

  // Exclusions are applied HERE rather than in each caller, so web preview,
  // web PDF and mobile PDF cannot disagree about what prints.
  const by = new Map<string, PriceSheetItem[]>();
  opts.items.forEach(i => {
    const key = i.isAddon ? ADDONS : ((i.category ?? '').trim() || UNCAT);
    if (tpl.hiddenCategories.includes(key)) return;
    if (tpl.hiddenItemIds.includes(i.id)) return;
    const arr = by.get(key);
    if (arr) arr.push(i); else by.set(key, [i]);
  });
  // A section whose every price was excluded never enters the map, so it
  // cannot print as a bare heading.
  const keys = orderCategories(Array.from(by.keys()), tpl.categoryOrder, UNCAT, ADDONS);
  const sectionLabel = (k: string) =>
    k === ADDONS ? opts.labels.additionalCharges : k === UNCAT ? opts.labels.uncategorized : k;
  const rows = keys.flatMap(k => [
    { description: sectionLabel(k), qty: '', rate: '', total: '', heading: true },
    ...(by.get(k) ?? []).map(i => ({ description: i.name, qty: '', rate: '', total: priceDisplay(i, k === ADDONS) })),
  ]);

  const company = tpl.showCompany ? opts.customer?.company?.trim() || null : null;
  const contact = tpl.showContact ? opts.customer?.contact?.trim() || null : null;
  const validUntil = tpl.showValid && tpl.validDays > 0
    ? formatDateLong(new Date(Date.now() + tpl.validDays * 86400000), lang)
    : null;
  const vm = buildInvoiceViewModel(cfg, {
    invoiceNumber: opts.stateLabel,
    status: '',
    issueDate: '',
    dueDate: null,
    // One placeholder line so the items section counts as present; replaced below.
    lineItems: rows.length ? [{ description: '', qty: 0, rate: 0 }] : [],
    subtotalAmount: 0, taxRate: 0, taxAmount: 0, totalAmount: 0,
    notes: tpl.footerNote.trim() || null,
    language: lang,
    clients: contact ? [{ firstName: contact, lastName: '', email: null, phoneCell: null }] : [],
  }, {
    name: opts.businessName, logoUrl: opts.logoUrl ?? null,
    city: null, state: null, address: null, postalCode: null, taxId: null, licenseNumber: null,
    email: null, phone: null, website: null,
  });
  const lines = opts.businessLines.map(l => l.trim()).filter(Boolean);
  return buildInvoiceHtml({
    ...vm,
    labels: { ...vm.labels, billTo: opts.labels.preparedFor, total: lang === 'es' ? 'Precio' : 'Price' },
    header: {
      ...vm.header,
      businessLines: lines,
      invoiceTitle: opts.labels.sheetTitle,
      subNumber: company,
      statusLabel: '',
      issueLabel: opts.labels.generatedOn,
      issueValue: tpl.showDate ? opts.todayStr : '',
      // The invoice's due-date slot carries "Valid until".
      dueLabel: vm.labels.validUntil,
      dueValue: validUntil,
    },
    footerContact: [opts.businessName, ...lines],
    items: rows,
  });
}

/** For showing the sheet on screen (web preview, Customize thumbnails, mobile
 *  live preview): the page margins only exist in print (@page), so without
 *  this the document runs to the frame's edges. Print / PDF are unaffected. */
export function withScreenMargin(html: string): string {
  return html.replace('</head>', '<style>@media screen { body { padding: 14mm; } }</style></head>');
}
