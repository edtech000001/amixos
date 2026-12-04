'use client';

export const dynamic = 'force-dynamic';

// Client-facing price sheet generator. Pick a client (uses their state + price
// client) or a state directly; every item re-prices via applicableRate (client →
// state → base, so items with no state rate just show the base and land on
// every sheet). Preview on screen, then Print / Save as PDF (browser print,
// print-only CSS hides the app chrome). A "Customize" panel controls the accent
// color, section order, and per-unit price label — persisted per business.

import { customEmail, fetchEmailTemplates, fillTokens } from '@amixos/shared/lib/emailTemplates';
import { buildPriceSheetHtml } from '@amixos/shared/lib/priceSheetHtml';
import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { trySendViaGmail } from '@amixos/shared/lib/gmailSend';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SkeletonCard } from '@amixos/shared/ui/Skeleton';
import { useRouter, useSearchParams } from 'next/navigation';
import { Printer, ArrowLeft, Sliders, ChevronDown, Search, Mail, X, GripVertical, Eye, EyeOff } from 'lucide-react';
import { SortableList } from '@/components/dashboard/SortableList';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/i18n/LangProvider';
import { Modal } from '@/components/ui/Modal';
import { resolveConfig, styleTokens } from '@amixos/shared/lib/invoiceTemplate';
import { alertMessage } from '@amixos/shared/ui/confirmBus';
import {
  rowToPriceSheetItem,
  applicableRate,
  type PriceSheetItem,
  type PriceSheetRow,
} from '@amixos/shared/lib/priceSheet';
import { usStateName, US_STATE_ABBR_TO_NAME } from '@amixos/shared/lib/usStates';
import {
  normalizePriceSheetTemplate,
  PRICE_SHEET_DESIGNS,
  type PriceSheetTemplateConfig,
  type PriceSheetDesign,
} from '@amixos/shared/lib/priceSheetTemplate';
import { mailtoHref, resolveClientRecipients } from '@amixos/shared/lib/clientRecipients';

import { fetchAllById } from '@amixos/shared/lib/supabaseFetch';
interface ClientLite {
  id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  state: string | null;
  email: string | null;
  email_office: string | null;
}

const STATE_CODES = Object.keys(US_STATE_ABBR_TO_NAME);
// Reserved section keys — plain ASCII so they're safe inside the categoryOrder
// JSONB (a control char makes Postgres reject the whole value).
const UNCAT = '__uncategorized__'; // uncategorized bucket (always sorts last)
const ADDONS = '__additional_charges__'; // the "Additional charges" section

export default function GenerarPreciosPage() {
  const supabase = createSupabaseClient();
  const router = useRouter();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const t = full.dashboard.settings.priceSheet;

  const [items, setItems] = useState<PriceSheetItem[]>([]);
  const [clients, setClients] = useState<ClientLite[]>([]);
  const [mode, setMode] = useState<'client' | 'state'>('client');
  const [clientId, setClientId] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [loading, setLoading] = useState(true);
  // Searchable client picker (replaces the giant native <select>).
  const [clientQuery, setClientQuery] = useState('');
  const [clientListOpen, setClientListOpen] = useState(false);
  const clientBoxRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (clientBoxRef.current && !clientBoxRef.current.contains(e.target as Node)) setClientListOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  // Deep link from a client's page: /precios/generar?client=<id> preselects.
  const searchParams = useSearchParams();
  const preselectClientId = searchParams.get('client');

  // Style/order config (businesses.price_sheet_template). Local so the preview
  // updates live; saved from the Customize modal. Only re-seed from the business
  // when the business itself changes — NOT on every reference churn (a post-save
  // refetch would otherwise snap the freshly-saved value back).
  // Which sections/prices this sheet leaves out. Declared up here because
  // printedSections reads them — they are the live config for the sheet, not
  // just scratch state for the Customize modal.
  const [draftHiddenCats, setDraftHiddenCats] = useState<string[]>([]);
  const [draftHiddenItems, setDraftHiddenItems] = useState<string[]>([]);
  const [template, setTemplate] = useState<PriceSheetTemplateConfig>(() => normalizePriceSheetTemplate(business?.price_sheet_template));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const tpl = normalizePriceSheetTemplate(business?.price_sheet_template);
    setTemplate(tpl);
    // Seed the exclusion drafts here too, NOT only in openCustomize. They are
    // what the sheet actually prints now, so they have to be valid before the
    // Customize modal has ever been opened — otherwise an empty draft would
    // read as "nothing hidden" and quietly ignore the saved default.
    setDraftHiddenCats(tpl.hiddenCategories);
    setDraftHiddenItems(tpl.hiddenItemIds);
  }, [business?.id]);
  // Chrome comes from the INVOICE theme, not a second palette. The owner
  // already chose how their documents look; a price sheet styled like a
  // different company is worse than one that matches, and asking them to
  // configure two identities is asking twice. template.accentColor is left in
  // the stored config but no longer read.
  const invTok = useMemo(
    () => styleTokens(resolveConfig(null, business?.invoice_template ?? null)),
    [business?.invoice_template],
  );
  const invCfg = useMemo(
    () => resolveConfig(null, business?.invoice_template ?? null),
    [business?.invoice_template],
  );
  const accent = invTok.accent;

  useEffect(() => {
    if (!business) return;
    const bid = business.id;
    (async () => {
      setLoading(true);
      const [itemRes, clientRes] = await Promise.all([
        supabase.from('price_sheet_items')
          .select('id, name, category, pricing_mode, unit_label, rate, state_rates, client_rates, match_terms, is_addon, sort_order, active')
          .eq('business_id', bid).eq('active', true).order('sort_order').order('name'),
        // Paged: a plain select stops at 1000 clients (PostgREST cap).
        fetchAllById<ClientLite>((afterId, pageSize) => {
          let q = supabase.from('clients')
            .select('id, first_name, last_name, company, state, email, email_office')
            .eq('business_id', bid).order('id', { ascending: true }).limit(pageSize);
          if (afterId) q = q.gt('id', afterId);
          return q;
        }).catch(() => [] as ClientLite[]),
      ]);
      setItems(((itemRes.data ?? []) as PriceSheetRow[]).map(rowToPriceSheetItem));
      // Same order as before (company, then last name; no company last).
      const byName = (c: ClientLite) => `${c.company ?? '\uffff'}\u0000${c.last_name ?? '\uffff'}`;
      const list = clientRes.sort((x, y) => byName(x).localeCompare(byName(y)));
      setClients(list);
      if (preselectClientId && list.some(c => c.id === preselectClientId)) {
        setMode('client');
        setClientId(preselectClientId);
      }
      setLoading(false);
    })();
  }, [business, supabase]);

  const selectedClient = useMemo(() => clients.find(c => c.id === clientId) ?? null, [clients, clientId]);
  const ctx = useMemo(() => (
    mode === 'client'
      ? { state: selectedClient?.state ?? null, clientId: selectedClient?.id ?? null }
      : { state: stateCode || null, clientId: null }
  ), [mode, selectedClient, stateCode]);

  // Person-first display: "First Last · Company" (company alone when no name).
  const clientName = (c: ClientLite) => {
    const person = `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim();
    return [person, c.company?.trim()].filter(Boolean).join(' · ') || '—';
  };
  const clientEmail = (c: ClientLite | null) => c?.email?.trim() || c?.email_office?.trim() || null;
  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(c =>
      `${c.first_name ?? ''} ${c.last_name ?? ''}`.toLowerCase().includes(q) ||
      (c.company ?? '').toLowerCase().includes(q) ||
      (c.state ?? '').toLowerCase() === q);
  }, [clients, clientQuery]);
  /** Clients this can actually be sent to. */
  // Sorted by NAME — the rows arrive in fetch order, which is effectively
  // random to someone scrolling for one person among hundreds.
  const emailableClients = useMemo(
    () => clients
      .filter(c => !!clientEmail(c))
      .sort((a, b) => clientName(a).localeCompare(clientName(b), undefined, { sensitivity: 'base' })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clients],
  );
  const [emailPickOpen, setEmailPickOpen] = useState(false);
  const [emailPickQuery, setEmailPickQuery] = useState('');
  // Set when a recipient is picked. window.print() prints whatever is on
  // screen, so the email waits (effect below) until the picker has closed and,
  // in Client mode, the sheet shows that client. In State mode the sheet stays
  // the generic state sheet — choosing State is how you send a plain state
  // price list, even to a client (it used to switch to Client mode and add
  // "Prepared for" them).
  const [pendingEmail, setPendingEmail] = useState<ClientLite | null>(null);

  const doEmail = async (target: ClientLite) => {
    const to = clientEmail(target);
    if (!to) return;
    // To (a contact may replace the client) + contacts flagged "CC on all
    // emails" — same rule as invoices and proposals.
    const rcpt = await resolveClientRecipients(supabase, target.id, to);
    const selectedClient = target;
    // Custom wording from Ajustes → Correos (blank = the defaults).
    const psTpl = customEmail('price_sheet', await fetchEmailTemplates(supabase, business!.id));
    const psVars = { name: (selectedClient.first_name ?? '').trim() || clientName(selectedClient), business: business?.name ?? 'Amixos' };
    const subject = fillTokens(psTpl.subject ?? t.emailSubject, psVars);
    const body = fillTokens(psTpl.body ?? t.emailBody, psVars);
    // Gmail connected → the same editable preview as invoices, sent from the
    // user's Gmail with this sheet attached as a PDF (made on the server from
    // the shared builder mobile uses). "Use my mail app" falls through below.
    if (business) {
      const forClient = mode === 'client' ? target : null;
      const via = await trySendViaGmail({ apiBaseUrl: getApiBaseUrl(), getJwt }, {
        businessId: business.id, to: rcpt.to.length ? rcpt.to : [to], cc: rcpt.cc, subject, body,
        attachment: {
          filename: t.sheetTitle.replace(/[^\w\s.-]+/g, '').trim() || 'price-sheet',
          html: () => buildPriceSheetHtml({
            items,
            ctx: forClient ? { state: forClient.state ?? null, clientId: forClient.id } : { state: stateCode || null, clientId: null },
            businessName: business.name,
            logoUrl: business.logo_url,
            businessLines,
            // Live drafts, matching what's on screen (and mobile's PDF).
            template: { ...template, hiddenCategories: draftHiddenCats, hiddenItemIds: draftHiddenItems },
            invoiceTemplate: business.invoice_template ?? null,
            labels: {
              sheetTitle: t.sheetTitle, generatedOn: t.generatedOn, preparedFor: t.preparedFor,
              flatWord: t.flatWord, additionalCharges: t.additionalCharges, uncategorized: t.uncategorized,
            },
            stateLabel: (forClient?.state ?? stateCode) ? usStateName((forClient?.state ?? stateCode) as string, locale) : t.allStatesLabel,
            preparedFor: forClient ? clientName(forClient) : null,
            todayStr,
          }),
        },
      });
      if (via !== 'mailapp') return;
    }
    // Print FIRST so the user saves the PDF. The email can't be opened
    // automatically afterwards: browsers only let a page launch Outlook/Mail
    // (a mailto: link) right after a click, and the print dialog uses that
    // click up — the old window.location.href = mailto was silently blocked.
    // So a small card asks for one more click, which opens the draft.
    window.print();
    setEmailDraft({
      to: (rcpt.to.length ? rcpt.to : [to]).join(', '),
      href: mailtoHref(rcpt.to.length ? rcpt.to : [to], { cc: rcpt.cc, subject, body }),
    });
  };
  const [emailDraft, setEmailDraft] = useState<{ to: string; href: string } | null>(null);
  useEffect(() => {
    if (!pendingEmail || emailPickOpen) return;
    // Client mode: wait until the sheet shows this client.
    if (mode === 'client' && clientId !== pendingEmail.id) return;
    const target = pendingEmail;
    setPendingEmail(null);
    void doEmail(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingEmail, mode, clientId, emailPickOpen]);

  const onEmailPress = () => {
    // Keyed on the SELECTED CLIENT, not on `mode` — arriving from a client's
    // page means the recipient is already known, and asking who it is for
    // would be absurd.
    if (selectedClient && clientEmail(selectedClient)) { pickEmailTarget(selectedClient); return; }
    setEmailPickQuery('');
    setEmailPickOpen(true);
  };
  const pickEmailTarget = (target: ClientLite) => {
    setEmailPickOpen(false);
    // Client mode: the sheet follows the recipient. State mode: it stays the
    // chosen state's generic sheet.
    if (mode === 'client') setClientId(target.id);
    setPendingEmail(target);
  };

  const preparedFor = mode === 'client' && selectedClient ? clientName(selectedClient) : null;
  const stateLabel = ctx.state ? usStateName(ctx.state, locale) : t.allStatesLabel;

  // Items grouped into sections: one per category (keyed by name, uncategorized
  // under UNCAT) plus the ADDONS section for surcharges.
  const sectionItems = useMemo(() => {
    const by = new Map<string, PriceSheetItem[]>();
    items.forEach(i => {
      const key = i.isAddon ? ADDONS : ((i.category ?? '').trim() || UNCAT);
      (by.get(key) ?? by.set(key, []).get(key)!).push(i);
    });
    return by;
  }, [items]);

  // What actually prints, after the exclusions. Reads the DRAFTS, not the
  // saved template: hiding a section is a choice about THIS sheet, and it used
  // to do nothing until you pressed Save — which then hid that section for
  // every client forever. Save still exists, and now means "make this my
  // default"; the drafts reset from that default whenever the page loads.
  //
  // The customize modal reads `sectionItems` (everything, so you can un-hide)
  // while the sheet reads this.
  const printedSections = useMemo(() => {
    const by = new Map<string, PriceSheetItem[]>();
    // Array.from, not a for..of over the Map — this project's TS target does
    // not allow iterating a Map directly.
    for (const [key, list] of Array.from(sectionItems.entries())) {
      if (draftHiddenCats.includes(key)) continue;
      const kept = list.filter(i => !draftHiddenItems.includes(i.id));
      // A section whose every price is hidden prints as a bare heading, which
      // reads as a mistake — drop the heading too.
      if (kept.length) by.set(key, kept);
    }
    return by;
  }, [sectionItems, draftHiddenCats, draftHiddenItems]);

  // Sections the user can reorder (named categories + Additional charges);
  // uncategorized is excluded (it always sinks last).
  const orderableSections = useMemo(
    () => Array.from(sectionItems.keys()).filter(k => k !== UNCAT),
    [sectionItems],
  );

  // Section keys in display order: those listed in categoryOrder first (in that
  // order), then unlisted ones — with UNCAT, and Additional charges when it
  // wasn't explicitly placed, sinking to the bottom.
  const orderedSectionKeys = useMemo(() => {
    const keys = Array.from(sectionItems.keys());
    const idx = new Map(template.categoryOrder.map((c, i) => [c, i]));
    const sink = (k: string) => (k === UNCAT || (k === ADDONS && !idx.has(ADDONS))) ? 1 : 0;
    return keys.sort((a, b) => {
      if (sink(a) !== sink(b)) return sink(a) - sink(b);
      const ao = idx.has(a) ? idx.get(a)! : Infinity;
      const bo = idx.has(b) ? idx.get(b)! : Infinity;
      if (ao !== bo) return ao - bo;
      return a.localeCompare(b);
    });
  }, [sectionItems, template.categoryOrder]);

  const sectionLabel = (k: string) => (k === ADDONS ? t.additionalCharges : k === UNCAT ? t.uncategorized : k);

  const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const priceDisplay = (item: PriceSheetItem, plus = false) => {
    const m = `${plus ? '+ ' : ''}${money(applicableRate(item, ctx))}`;
    if (item.pricingMode === 'flat') return `${m} ${t.flatWord}`;
    // Each item's own unit label ("$4 / ft", "$0.43 / lb") — set per item.
    return item.unitLabel ? `${m} / ${item.unitLabel}` : m;
  };

  // Theme → visual tokens. Distinct looks for different trades.
  const design = template.design;
  const theme = useMemo(() => {
    switch (design) {
      case 'cards':   return { font: '', centered: false, outerGap: 'gap-6', card: true,  header: 'plain'     as const, rowDivider: true,  rowPad: 'py-1.5', textSize: 'text-sm' };
      case 'bold':    return { font: '', centered: false, outerGap: 'gap-5', card: false, header: 'bar'       as const, rowDivider: true,  rowPad: 'py-1.5', textSize: 'text-sm' };
      case 'elegant': return { font: 'font-serif', centered: true, outerGap: 'gap-7', card: false, header: 'underline' as const, rowDivider: false, rowPad: 'py-2', textSize: 'text-[15px]' };
      case 'minimal': return { font: '', centered: false, outerGap: 'gap-5', card: false, header: 'light'     as const, rowDivider: false, rowPad: 'py-1', textSize: 'text-sm' };
      default:        return { font: '', centered: false, outerGap: 'gap-6', card: false, header: 'plain'     as const, rowDivider: true,  rowPad: 'py-1.5', textSize: 'text-sm' };
    }
  }, [design]);

  const groupWrapCls = theme.card ? 'break-inside-avoid rounded-xl border border-border-soft p-4' : 'break-inside-avoid';
  const rowCls = `flex items-baseline justify-between gap-4 ${theme.rowPad} print:py-0.5 ${theme.rowDivider ? 'border-b border-border-soft last:border-0' : ''}`;
  const nameCls = `text-ink ${theme.textSize}`;
  const priceBaseCls = `font-semibold whitespace-nowrap ${theme.textSize}`;

  // Section header rendered per theme.
  const sectionHeader = (label: string) => {
    if (theme.header === 'bar') return <div className="mb-2 rounded-md px-3 py-1.5" style={{ backgroundColor: accent }}><span className="text-xs font-bold uppercase tracking-wide text-white">{label}</span></div>;
    if (theme.header === 'underline') return <p className="mb-2 pb-1 text-sm font-semibold uppercase tracking-[0.12em] border-b" style={{ color: accent, borderColor: accent }}>{label}</p>;
    if (theme.header === 'light') return <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-faint">{label}</p>;
    return <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: accent }}>{label}</p>;
  };

  // Street before city/state/zip — the usual mailing-address order.
  const businessLines = business ? [
    business.address ?? '',
    `${business.city ?? ''}${business.state ? `, ${business.state}` : ''}${business.postal_code ? ` ${business.postal_code}` : ''}`,
    business.phone ?? '',
    business.email ?? '',
    business.website ?? '',
  ].map(s => s.trim()).filter(Boolean) : [];

  const todayStr = new Date().toLocaleDateString(locale === 'es' ? 'es-MX' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  // ── Customize modal ──────────────────────────────────────────────────────
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [draftDesign, setDraftDesign] = useState<PriceSheetDesign>(template.design);
  const [draftOrder, setDraftOrder] = useState<string[]>([]);
  // Exclusions, not inclusions: a category or price added later prints by
  // default. An inclusion list would silently drop everything new.
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [savingTpl, setSavingTpl] = useState(false);

  const openCustomize = () => {
    setDraftDesign(template.design);
    // Seed the reorder list from the CURRENT display order (so it matches the
    // sheet), excluding the always-last uncategorized bucket.
    // Ordered over ALL sections, not just printed ones — a hidden section must
    // stay listed or there is no way to turn it back on.
    setDraftOrder(orderedSectionKeys.filter(k => k !== UNCAT));
    // Exclusions are deliberately NOT re-seeded here — they are live state
    // now, and resetting them on every reopen would throw away the choice the
    // user just made for this sheet.
    setExpandedCat(null);
    setCustomizeOpen(true);
  };

  // Is there anything to save? The Save button writes these five fields to the
  // business template, so "dirty" is exactly: do they differ from what is
  // stored. Order is compared positionally — reordering IS a change — while
  // the exclusion lists are compared as sets, since toggling an eye off and
  // back on leaves the array reordered but the sheet identical.
  const sameSet = (a: string[], b: string[]) =>
    a.length === b.length && a.every(x => b.includes(x));
  const templateDirty =
    draftDesign !== template.design ||
    draftOrder.length !== template.categoryOrder.length ||
    draftOrder.some((k, i) => k !== template.categoryOrder[i]) ||
    !sameSet(draftHiddenCats, template.hiddenCategories) ||
    !sameSet(draftHiddenItems, template.hiddenItemIds);

  const toggleCatHidden = (cat: string) =>
    setDraftHiddenCats(prev => (prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]));
  const toggleItemHidden = (id: string) =>
    setDraftHiddenItems(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  const saveCustomize = async () => {
    if (!business) return;
    setSavingTpl(true);
    const cfg: PriceSheetTemplateConfig = {
      design: draftDesign,
      // Preserved as stored; the picker is gone and the invoice theme rules.
      accentColor: template.accentColor,
      categoryOrder: draftOrder,
      hiddenCategories: draftHiddenCats,
      hiddenItemIds: draftHiddenItems,
    };
    const { error } = await supabase.from('businesses').update({ price_sheet_template: cfg }).eq('id', business.id);
    if (error) { setSavingTpl(false); await alertMessage({ message: error.message }); return; }
    setTemplate(cfg);
    void refetchBusiness();
    setSavingTpl(false);
    setCustomizeOpen(false);
  };

  return (
    <div className="min-h-screen print:min-h-0 bg-surface print:bg-white p-6 lg:p-8 print:p-0">
      {emailDraft ? (
        <div className="print:hidden fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className="w-full max-w-md rounded-2xl border border-border-soft bg-card shadow-lg p-4">
            <p className="text-sm font-semibold text-ink">{t.emailDraftTitle}</p>
            <p className="text-sm text-muted mt-1">{t.emailDraftBody.replace('{{to}}', emailDraft.to)}</p>
            <div className="flex justify-end gap-2 mt-3">
              <button type="button" onClick={() => setEmailDraft(null)}
                className="px-3 py-2 rounded-xl text-sm font-semibold text-muted hover:bg-surface">
                {t.emailDraftClose}
              </button>
              {/* A real link, clicked by the user — the gesture browsers require
                  to hand a mailto: to the default email app. */}
              <a href={emailDraft.href} onClick={() => setTimeout(() => setEmailDraft(null), 300)}
                className="px-4 py-2 rounded-xl bg-primary text-sm font-semibold text-white hover:opacity-90">
                {t.emailDraftOpen}
              </a>
            </div>
          </div>
        </div>
      ) : null}
      {/* Tight, full-width single page when printing. */}
      <style>{`@media print { @page { size: letter portrait; margin: 0.4in; } html, body { background: #fff; } }`}</style>
      {/* Controls — hidden on print */}
      <div className="max-w-3xl mx-auto mb-5 print:hidden">
        <button type="button" onClick={() => router.back()} className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink mb-4">
          <ArrowLeft size={16} /> {t.title}
        </button>
        <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3">
          <div className="flex-[2] min-w-[340px]">
            <label className="block text-xs font-semibold text-muted mb-1.5">{t.generateTitle}</label>
            <div className="flex gap-2">
              <div className="inline-flex gap-1 bg-border-soft p-1 rounded-xl">
                {(['client', 'state'] as const).map(m => (
                  <button key={m} type="button" onClick={() => {
                  // Switching to state mode carries the selected client's state
                  // across: picking a client already answered "which state",
                  // and re-picking it from a 50-item list is busywork. Only
                  // seeds when the field is still empty, so a state chosen by
                  // hand is never overwritten by toggling back and forth.
                    if (m === 'state' && !stateCode && selectedClient?.state) setStateCode(selectedClient.state);
                    setMode(m);
                  }}
                    className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${mode === m ? 'bg-card shadow-sm text-ink' : 'text-muted'}`}>
                    {m === 'client' ? t.forClient : t.forState}
                  </button>
                ))}
              </div>
              {mode === 'client' ? (
                <div ref={clientBoxRef} className="relative flex-1 min-w-0">
                  <div className="flex items-center rounded-xl border border-border bg-card px-3 focus-within:ring-2 focus-within:ring-primary">
                    <Search size={14} className="text-faint shrink-0" />
                    <input
                      value={clientListOpen || !selectedClient ? clientQuery : `${clientName(selectedClient)}${selectedClient.state ? ` (${selectedClient.state})` : ''}`}
                      onChange={e => { setClientQuery(e.target.value); setClientListOpen(true); }}
                      onFocus={() => setClientListOpen(true)}
                      placeholder={selectedClient ? undefined : t.searchClientPlaceholder}
                      className="w-full min-w-0 bg-transparent px-2 py-2 text-sm focus:outline-none"
                    />
                    {selectedClient ? (
                      <button type="button" onClick={() => { setClientId(''); setClientQuery(''); setClientListOpen(true); }}
                        className="p-1 rounded hover:bg-border-soft"><X size={13} className="text-faint" /></button>
                    ) : null}
                  </div>
                  {clientListOpen ? (
                    <div className="absolute z-30 mt-1 left-0 right-0 max-h-72 overflow-y-auto rounded-xl border border-border-soft bg-card shadow-lg py-1">
                      {filteredClients.length === 0 ? (
                        <p className="px-3 py-2 text-sm text-faint">{t.noClientMatches}</p>
                      ) : filteredClients.slice(0, 80).map(c => {
                        // Name on top, company · state underneath (mobile picker twin).
                        const person = `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim();
                        const company = c.company?.trim() ?? '';
                        const sub = [person && company && company !== person ? company : '', c.state ?? ''].filter(Boolean).join(' · ');
                        return (
                          <button key={c.id} type="button"
                            onMouseDown={() => { setClientId(c.id); setClientQuery(''); setClientListOpen(false); }}
                            className={`w-full text-left px-3 py-2 border-b border-border-soft last:border-b-0 hover:bg-surface ${c.id === clientId ? 'bg-primary/5' : ''}`}>
                            <span className={`block truncate text-sm ${c.id === clientId ? 'text-primary font-semibold' : 'text-ink'}`}>{person || company || '—'}</span>
                            <span className="block truncate text-xs text-faint">{sub || '\u00a0'}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : (
                <select value={stateCode} onChange={e => setStateCode(e.target.value)}
                  className="flex-1 min-w-0 rounded-xl border border-border px-3 py-2 text-sm bg-card focus:outline-none focus:ring-2 focus:ring-primary">
                  <option value="">{t.allStatesLabel}</option>
                  {STATE_CODES.slice().sort((a, b) => usStateName(a, locale).localeCompare(usStateName(b, locale)))
                    .map(s => <option key={s} value={s}>{usStateName(s, locale)}</option>)}
                </select>
              )}
            </div>
          </div>
          {/* Compact actions — the picker gets the width, not the buttons. */}
          <div className="flex flex-wrap gap-1.5 shrink-0">
            <button type="button" onClick={openCustomize}
              className="flex items-center justify-center gap-1 bg-card border border-border px-2.5 py-2 rounded-lg text-xs font-semibold text-ink hover:bg-surface">
              <Sliders size={14} /> {t.customizeBtn}
            </button>
            {emailableClients.length ? (
              <button type="button" onClick={onEmailPress}
                className="flex items-center justify-center gap-1 bg-card border border-border px-2.5 py-2 rounded-lg text-xs font-semibold text-primary hover:bg-surface">
                <Mail size={14} /> {t.emailBtn}
              </button>
            ) : null}
            <button type="button" onClick={() => window.print()}
              className="flex items-center justify-center gap-1 bg-primary px-2.5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90">
              <Printer size={14} /> {t.printBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Document — the printout */}
      {/* force-light: the preview is a DOCUMENT, so it's paper-white on
          screen too. Following the dark theme put the accent-coloured title,
          state and section headings (dark ink, made for paper) on a dark card,
          where they vanished. print-force-light keeps the printout white. */}
      <div className={`force-light print-force-light max-w-3xl print:max-w-full mx-auto bg-card rounded-2xl print:rounded-none border border-border-soft print:border-0 shadow-sm print:shadow-none p-8 print:p-0`} style={{ fontFamily: invTok.cssFontFamily }}>
        {/* Header — split (default) or centered (elegant) */}
        {theme.centered ? (
          <div className="text-center pb-5 print:pb-2 border-b border-border-soft">
            {invCfg.showLogo && business?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logo_url} alt="" style={{ maxHeight: invTok.logoPx, maxWidth: invTok.logoPx * 2 }} className="object-contain mx-auto mb-2" />
            ) : null}
            <p className="text-2xl font-bold text-ink">{business?.name ?? ''}</p>
            {businessLines.map((l, i) => <p key={i} className="text-xs text-muted leading-relaxed">{l}</p>)}
            <p className="text-lg font-semibold mt-3" style={{ color: accent }}>{t.sheetTitle} · {stateLabel}</p>
            <p className="text-xs text-faint mt-0.5">
              {t.generatedOn} {todayStr}{preparedFor ? ` · ${t.preparedFor}: ${preparedFor}` : ''}
            </p>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-6 pb-5 print:pb-2 border-b border-border-soft">
            <div className="flex items-start gap-3">
              {invCfg.showLogo && business?.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={business.logo_url} alt="" style={{ maxHeight: invTok.logoPx, maxWidth: invTok.logoPx * 2 }} className="object-contain" />
              ) : null}
              <div>
                <p className="text-lg font-bold text-ink">{business?.name ?? ''}</p>
                {businessLines.map((l, i) => <p key={i} className="text-xs text-muted leading-relaxed">{l}</p>)}
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xl font-bold" style={{ color: accent }}>{t.sheetTitle}</p>
              <p className="text-sm font-semibold mt-0.5" style={{ color: accent }}>{stateLabel}</p>
              <p className="text-xs text-faint mt-1">{t.generatedOn} {todayStr}</p>
              {preparedFor ? <p className="text-xs text-muted mt-1">{t.preparedFor}: <span className="font-semibold text-ink">{preparedFor}</span></p> : null}
            </div>
          </div>
        )}

        {loading ? (
          <div className="pt-5 flex flex-col gap-4">
            {[0, 1, 2].map(i => <SkeletonCard key={i} lines={4} />)}
          </div>
        ) : (
          <div className={`pt-5 print:pt-3 flex flex-col ${theme.outerGap} print:gap-2`}>
            {orderedSectionKeys.filter(k => printedSections.has(k)).map(key => {
              const secItems = printedSections.get(key) ?? [];
              const isAddon = key === ADDONS;
              return (
                <div key={key} className={groupWrapCls}>
                  {sectionHeader(sectionLabel(key))}
                  <div className="flex flex-col">
                    {secItems.map(item => (
                      <div key={item.id} className={rowCls}>
                        <span className={nameCls}>{item.name}</span>
                        <span className={`${priceBaseCls} ${isAddon ? 'text-amber-600' : 'text-ink'}`}>{priceDisplay(item, isAddon)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Customize modal */}
      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title={t.customizeTitle} size="lg">
        <div className="flex flex-col gap-5">
          {/* Design preset */}
          <div>
            <label className="block text-sm font-semibold text-ink mb-2">{t.designLabel}</label>
            <div className="grid grid-cols-3 gap-2">
              {PRICE_SHEET_DESIGNS.map(d => (
                <button key={d} type="button" onClick={() => setDraftDesign(d)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition-colors ${draftDesign === d ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}>
                  {d === 'classic' ? t.designClassic : d === 'cards' ? t.designCards : d === 'bold' ? t.designBold : d === 'elegant' ? t.designElegant : t.designMinimal}
                </button>
              ))}
            </div>
          </div>

          {/* The accent picker used to live here. Accent now comes from the
              INVOICE theme (Ajustes → Facturas) so every document this business
              sends looks like the same company. accentColor stays in the stored
              price-sheet config, unread, rather than migrating it away. */}

          {/* Section order */}
          {draftOrder.length > 0 ? (
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">{t.sectionOrderLabel}</label>
              <p className="text-xs text-faint mb-2">{t.sectionOrderHint}</p>
              <div className="rounded-xl border border-border-soft max-h-72 overflow-y-auto">
                <SortableList
                  items={draftOrder.map(cat => ({ id: cat }))}
                  onReorder={next => setDraftOrder(next.map(x => x.id))}
                  renderItem={(row, i, handle) => {
                    const cat = row.id;
                    const hidden = draftHiddenCats.includes(cat);
                    const rows = sectionItems.get(cat) ?? [];
                    const open = expandedCat === cat;
                    return (
                      <div key={cat} className={i < draftOrder.length - 1 ? 'border-b border-border-soft' : ''}>
                        <div className={`flex items-center gap-2 px-3 py-2 ${hidden ? 'opacity-45' : ''}`}>
                          <span
                            {...(handle.attributes ?? {})}
                            {...(handle.listeners ?? {})}
                            className="cursor-grab active:cursor-grabbing text-faint hover:text-muted shrink-0"
                          >
                            <GripVertical size={15} />
                          </span>
                          {/* Expanding is what reveals per-price control, so the
                              row itself is the toggle rather than a lone caret. */}
                          <button
                            type="button"
                            onClick={() => setExpandedCat(open ? null : cat)}
                            className="flex items-center gap-1.5 flex-1 min-w-0 text-left"
                          >
                            <ChevronDown size={14} className={`text-faint shrink-0 transition-transform ${open ? '' : '-rotate-90'}`} />
                            <span className={`text-sm truncate ${hidden ? 'line-through text-muted' : 'text-ink'}`}>
                              {cat === ADDONS ? t.additionalCharges : cat}
                            </span>
                            <span className="text-[11px] text-faint shrink-0">{rows.length}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCatHidden(cat)}
                            title={hidden ? t.includeSection : t.excludeSection}
                            aria-label={hidden ? t.includeSection : t.excludeSection}
                            className="p-1 rounded-lg text-faint hover:text-primary hover:bg-primary/5 shrink-0"
                          >
                            {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                        {open ? (
                          <div className="pl-9 pr-3 pb-2">
                            {rows.map(it => {
                              // A hidden section takes its prices with it, so the
                              // per-price control reads as off and does nothing
                              // until the section is back on.
                              const itemHidden = hidden || draftHiddenItems.includes(it.id);
                              return (
                                <div key={it.id} className={`flex items-center gap-2 py-1 ${itemHidden ? 'opacity-45' : ''}`}>
                                  <span className={`text-xs flex-1 truncate ${itemHidden ? 'line-through text-muted' : 'text-ink'}`}>{it.name}</span>
                                  <button
                                    type="button"
                                    disabled={hidden}
                                    onClick={() => toggleItemHidden(it.id)}
                                    className="p-1 rounded-lg text-faint hover:text-primary hover:bg-primary/5 disabled:opacity-40 disabled:hover:bg-transparent"
                                  >
                                    {itemHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                                  </button>
                                </div>
                              );
                            })}
                            {rows.length === 0 ? <p className="text-xs text-faint py-1">{t.sectionEmpty}</p> : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  }}
                />
              </div>
            </div>
          ) : null}

          <div className="sticky bottom-0 -mx-7 px-7 -mb-6 pb-6 pt-3 bg-card">
            <button type="button" onClick={saveCustomize} disabled={savingTpl || !templateDirty}
              className={`w-full py-3 rounded-2xl font-semibold transition-opacity ${
                templateDirty
                  ? 'bg-primary text-white hover:opacity-90'
                  : 'bg-border-soft text-faint cursor-default'
              } disabled:opacity-50`}>{t.saveBtn}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
