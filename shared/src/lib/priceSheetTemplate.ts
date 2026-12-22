// Config for the client-facing price-sheet generator, stored on
// businesses.price_sheet_template (migration 145). The LOOK comes from the
// invoice theme engine: "Match my invoice" (default) follows the business's
// invoice design, or any of the 16 invoice layouts can be picked just for the
// price sheet, with an optional accent of its own. The rest is content: section
// order and what's left off the sheet.

import { INVOICE_PRESET_IDS, type InvoicePresetId } from './invoiceTemplate';

/** 'invoice' = follow the invoice design; otherwise one of the invoice layouts. */
export type PriceSheetLayout = 'invoice' | InvoicePresetId;

export interface PriceSheetTemplateConfig {
  layout: PriceSheetLayout;
  /** Hex accent just for the price sheet; null = the layout's / invoice's own. */
  accentOverride: string | null;
  /** Category names in display order. Categories not listed follow after,
   *  alphabetically. Uncategorized always sinks last. */
  categoryOrder: string[];
  /** Categories left OFF the printed sheet. Stored as an exclusion list rather
   *  than an inclusion one so a category added later is printed by default —
   *  an inclusion list would silently drop every new section. */
  hiddenCategories: string[];
  /** Individual price_sheet_items.id values left off the printed sheet. Same
   *  reasoning: exclusions, so new prices print unless you say otherwise. */
  hiddenItemIds: string[];
  // ── Show on sheet ──
  /** Customer's company under the state (client sheets). */
  showCompany: boolean;
  /** "Prepared for: <contact name>" block (client sheets). */
  showContact: boolean;
  /** "Generated on <date>". */
  showDate: boolean;
  /** Print "Valid until <today + validDays>". */
  showValid: boolean;
  /** Days the prices hold (1–3650); kept while showValid is off. */
  validDays: number;
  /** Note printed under the prices (multi-line, ≤1000 chars); '' = none. */
  footerNote: string;
}


export const DEFAULT_PRICE_SHEET_TEMPLATE: PriceSheetTemplateConfig = {
  layout: 'invoice',
  accentOverride: null,
  categoryOrder: [],
  hiddenCategories: [],
  hiddenItemIds: [],
  showCompany: true,
  showContact: false,
  showDate: true,
  showValid: false,
  validDays: 30,
  footerNote: '',
};

export function normalizePriceSheetTemplate(raw: unknown): PriceSheetTemplateConfig {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Partial<PriceSheetTemplateConfig>)
    : {};
  // Legacy `design` / `accentColor` (the old row styles + an accent that was
  // never read) are dropped: older sheets become "Match my invoice".
  return {
    layout: typeof r.layout === 'string' && (INVOICE_PRESET_IDS as string[]).includes(r.layout) ? (r.layout as InvoicePresetId) : 'invoice',
    accentOverride: typeof r.accentOverride === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.accentOverride.trim()) ? r.accentOverride.trim() : null,
    categoryOrder: Array.isArray(r.categoryOrder) ? r.categoryOrder.filter((x): x is string => typeof x === 'string') : [],
    hiddenCategories: Array.isArray(r.hiddenCategories) ? r.hiddenCategories.filter((x): x is string => typeof x === 'string') : [],
    hiddenItemIds: Array.isArray(r.hiddenItemIds) ? r.hiddenItemIds.filter((x): x is string => typeof x === 'string') : [],
    showCompany: typeof r.showCompany === 'boolean' ? r.showCompany : true,
    showContact: r.showContact === true,
    showDate: typeof r.showDate === 'boolean' ? r.showDate : true,
    // Older configs stored only validDays (0 = off).
    showValid: typeof r.showValid === 'boolean' ? r.showValid : Number(r.validDays) > 0,
    validDays: Number.isInteger(r.validDays) && (r.validDays as number) >= 1 && (r.validDays as number) <= 3650 ? (r.validDays as number) : 30,
    footerNote: typeof r.footerNote === 'string' ? r.footerNote.slice(0, 1000) : '',
  };
}

/** Should this item be printed? A hidden section hides everything inside it,
 *  so an item is printed only when neither it nor its section is excluded. */
export function isPrintable(
  item: { id: string; category: string | null },
  cfg: Pick<PriceSheetTemplateConfig, 'hiddenCategories' | 'hiddenItemIds'>,
  uncategorizedKey: string,
): boolean {
  if (cfg.hiddenItemIds.includes(item.id)) return false;
  const key = (item.category ?? '').trim() || uncategorizedKey;
  return !cfg.hiddenCategories.includes(key);
}

/**
 * Order a set of category keys by the configured order: listed categories first
 * (in that order), the rest alphabetically after, and the uncategorized bucket
 * (`uncategorizedKey`) always last.
 */
export function orderCategories(keys: string[], order: string[], uncategorizedKey: string, sinkUnlessPlaced?: string): string[] {
  const idx = new Map(order.map((c, i) => [c, i]));
  // `sinkUnlessPlaced` (the add-ons section) sinks too, unless the user placed it.
  const sink = (k: string) => (k === uncategorizedKey ? 2 : k === sinkUnlessPlaced && !idx.has(k) ? 1 : 0);
  return [...keys].sort((a, b) => {
    if (sink(a) !== sink(b)) return sink(a) - sink(b);
    const ia = idx.has(a) ? idx.get(a)! : Infinity;
    const ib = idx.has(b) ? idx.get(b)! : Infinity;
    if (ia !== ib) return ia - ib;
    return a.localeCompare(b);
  });
}
