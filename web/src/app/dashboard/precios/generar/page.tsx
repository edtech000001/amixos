'use client';

export const dynamic = 'force-dynamic';

// Client-facing price sheet generator. Pick a client (uses their state + price
// client) or a state directly; every item re-prices via applicableRate (client →
// state → base, so items with no state rate just show the base and land on
// every sheet). Preview on screen, then Print / Save as PDF (browser print,
// print-only CSS hides the app chrome). A "Customize" panel controls the accent
// color, section order, and per-unit price label — persisted per business.

import { customEmail, fetchEmailTemplates, fillTokens } from '@amixos/shared/lib/emailTemplates';
import { buildPriceSheetHtml, withScreenMargin } from '@amixos/shared/lib/priceSheetHtml';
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
import { INVOICE_PRESET_IDS } from '@amixos/shared/lib/invoiceTemplate';
import { alertMessage } from '@amixos/shared/ui/confirmBus';
import {
  rowToPriceSheetItem,
  type PriceSheetItem,
  type PriceSheetRow,
} from '@amixos/shared/lib/priceSheet';
import { usStateName, US_STATE_ABBR_TO_NAME } from '@amixos/shared/lib/usStates';
import {
  normalizePriceSheetTemplate,
  type PriceSheetTemplateConfig,
  type PriceSheetLayout,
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
  // "Show on sheet" options — live like the exclusions; Save makes them the default.
  type ShowOpts = Pick<PriceSheetTemplateConfig, 'showCompany' | 'showContact' | 'showDate' | 'showValid' | 'validDays' | 'footerNote'>;
  const pickShow = (c: PriceSheetTemplateConfig): ShowOpts =>
    ({ showCompany: c.showCompany, showContact: c.showContact, showDate: c.showDate, showValid: c.showValid, validDays: c.validDays, footerNote: c.footerNote });
  const [draftShow, setDraftShow] = useState<ShowOpts>(() => pickShow(normalizePriceSheetTemplate(business?.price_sheet_template)));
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
    setDraftShow(pickShow(tpl));
  }, [business?.id]);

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
          html: () => sheetHtml(forClient),
        },
      });
      if (via !== 'mailapp') return;
    }
    // Print FIRST so the user saves the PDF. The email can't be opened
    // automatically afterwards: browsers only let a page launch Outlook/Mail
    // (a mailto: link) right after a click, and the print dialog uses that
    // click up — the old window.location.href = mailto was silently blocked.
    // So a small card asks for one more click, which opens the draft.
    printSheet();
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

  // Who a client sheet is for: company (else the person) under the state, and
  // the person for "Prepared for" — which of them print is the Show options.
  const customerOf = (c: ClientLite) => {
    const person = `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim();
    return { company: c.company?.trim() || person || null, contact: person || null };
  };
  const sheetCustomer = mode === 'client' && selectedClient ? customerOf(selectedClient) : null;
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


  // Street before city/state/zip — the usual mailing-address order.
  const businessLines = business ? [
    business.address ?? '',
    `${business.city ?? ''}${business.state ? `, ${business.state}` : ''}${business.postal_code ? ` ${business.postal_code}` : ''}`,
    business.phone ?? '',
    business.email ?? '',
    business.website ?? '',
  ].map(s => s.trim()).filter(Boolean) : [];

  const todayStr = new Date().toLocaleDateString(locale === 'es' ? 'es-MX' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  // The sheet itself — the shared invoice-engine document mobile and the Gmail
  // PDF render too, so the screen can't drift from what the client gets.
  // `look` overrides the layout/accent (Customize thumbnails, unsaved picks).
  const sheetHtml = (
    forClient: ClientLite | null,
    look?: { layout: PriceSheetLayout; accentOverride: string | null },
  ) => buildPriceSheetHtml({
    items,
    ctx: forClient ? { state: forClient.state ?? null, clientId: forClient.id } : ctx,
    businessName: business?.name ?? '',
    logoUrl: business?.logo_url,
    businessLines,
    // Live drafts, matching what's on screen (and mobile's PDF).
    template: { ...template, ...(look ?? {}), ...draftShow, hiddenCategories: draftHiddenCats, hiddenItemIds: draftHiddenItems },
    invoiceTemplate: business?.invoice_template ?? null,
    labels: {
      sheetTitle: t.sheetTitle, generatedOn: t.generatedOn, preparedFor: t.preparedFor,
      flatWord: t.flatWord, additionalCharges: t.additionalCharges, uncategorized: t.uncategorized,
    },
    stateLabel: (forClient?.state ?? ctx.state) ? usStateName((forClient?.state ?? ctx.state) as string, locale) : t.allStatesLabel,
    customer: forClient ? customerOf(forClient) : sheetCustomer,
    todayStr,
    lang: locale === 'en' ? 'en' : 'es',
  });
  const previewHtml = loading ? '' : withScreenMargin(sheetHtml(null));
  // Print the document frame, not the app page around it.
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const printSheet = () => frameRef.current?.contentWindow?.print();

  // ── Customize modal ──────────────────────────────────────────────────────
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [draftLayout, setDraftLayout] = useState<PriceSheetLayout>(template.layout);
  const [draftAccent, setDraftAccent] = useState<string | null>(template.accentOverride);
  const [draftOrder, setDraftOrder] = useState<string[]>([]);
  // Exclusions, not inclusions: a category or price added later prints by
  // default. An inclusion list would silently drop everything new.
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [savingTpl, setSavingTpl] = useState(false);

  // Customize is two pages: 1 = design (templates + color), 2 = sheet options
  // (what shows + section order) and Save.
  const [customizeStep, setCustomizeStep] = useState<1 | 2>(1);
  const openCustomize = () => {
    setCustomizeStep(1);
    setDraftLayout(template.layout);
    setDraftAccent(template.accentOverride);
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
    draftLayout !== template.layout ||
    draftAccent !== template.accentOverride ||
    draftOrder.length !== template.categoryOrder.length ||
    draftOrder.some((k, i) => k !== template.categoryOrder[i]) ||
    !sameSet(draftHiddenCats, template.hiddenCategories) ||
    !sameSet(draftHiddenItems, template.hiddenItemIds) ||
    JSON.stringify(draftShow) !== JSON.stringify(pickShow(template));

  const toggleCatHidden = (cat: string) =>
    setDraftHiddenCats(prev => (prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]));
  const toggleItemHidden = (id: string) =>
    setDraftHiddenItems(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  const saveCustomize = async () => {
    if (!business) return;
    setSavingTpl(true);
    const cfg: PriceSheetTemplateConfig = {
      layout: draftLayout,
      accentOverride: draftAccent,
      categoryOrder: draftOrder,
      hiddenCategories: draftHiddenCats,
      hiddenItemIds: draftHiddenItems,
      ...draftShow,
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
            {/* Email is the main action (right, filled); Print is secondary —
                filled only when there's no one to email. */}
            <button type="button" onClick={printSheet}
              className={emailableClients.length
                ? 'flex items-center justify-center gap-1 bg-card border border-border px-2.5 py-2 rounded-lg text-xs font-semibold text-primary hover:bg-surface'
                : 'flex items-center justify-center gap-1 bg-primary px-2.5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90'}>
              <Printer size={14} /> {t.printBtn}
            </button>
            {emailableClients.length ? (
              <button type="button" onClick={onEmailPress}
                className="flex items-center justify-center gap-1 bg-primary px-2.5 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90">
                <Mail size={14} /> {t.emailBtn}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Document — the exact sheet the client gets (shared builder), in a
          frame so its own print CSS and theme apply. Paper-white in dark mode. */}
      <div className="max-w-[816px] mx-auto bg-white rounded-md border border-border-soft shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 flex flex-col gap-4">
            {[0, 1, 2].map(i => <SkeletonCard key={i} lines={4} />)}
          </div>
        ) : (
          <SheetPage html={previewHtml} frameRef={frameRef} title={t.sheetTitle} />
        )}
      </div>

      {/* Customize modal */}
      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title={t.customizeTitle} size="lg">
        <div className="flex flex-col gap-5">
          {customizeStep === 1 ? (<>
          {/* Color first — the quickest change; the templates are below. */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-semibold text-ink">{t.accentLabel}</label>
            <input type="color" value={draftAccent ?? '#4F46E5'} onChange={e => setDraftAccent(e.target.value)}
              className="h-8 w-10 rounded-lg border border-border bg-card cursor-pointer" />
            {draftAccent ? (
              <button type="button" onClick={() => setDraftAccent(null)} className="text-xs font-semibold text-primary hover:underline">
                {t.accentReset}
              </button>
            ) : <span className="text-xs text-faint">{t.accentFromLayout}</span>}
            {draftLayout === 'invoice' ? <span className="text-xs text-faint">· {t.accentInvoiceNote}</span> : null}
          </div>

          {/* Layout — "Match my invoice" or any invoice layout, previewed as
              this price sheet. Thumbnails are the real document, scaled. */}
          <div>
            <label className="block text-sm font-semibold text-ink mb-1">{t.designLabel}</label>
            <p className="text-xs text-faint mb-2">{t.layoutHint}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-0.5">
              {(['invoice', ...INVOICE_PRESET_IDS] as PriceSheetLayout[]).map(id => {
                const active = draftLayout === id;
                return (
                  <button key={id} type="button" onClick={() => setDraftLayout(id)}
                    className={`rounded-xl border p-1.5 text-left transition ${active ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/40'}`}>
                    <SheetThumb html={customizeOpen ? withScreenMargin(sheetHtml(null, { layout: id, accentOverride: draftAccent })) : ''} />
                    <span className={`block mt-1.5 text-xs font-medium text-center ${active ? 'text-primary' : 'text-ink'}`}>
                      {id === 'invoice' ? t.matchInvoice : full.dashboard.settings.invoices.design.presets[id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          </>) : (<>
          {/* Show on sheet */}
          <div>
            <label className="block text-sm font-semibold text-ink mb-2">{t.showLabel}</label>
            <div className="flex flex-col gap-2">
              {([
                ['showCompany', t.showCompany],
                ['showContact', t.showContact],
                ['showDate', t.showDate],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2.5 text-sm text-ink cursor-pointer select-none">
                  <input type="checkbox" checked={draftShow[key]} onChange={e => setDraftShow(d => ({ ...d, [key]: e.target.checked }))}
                    className="h-4 w-4" />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Price valid date — its own section: switch on, then the days. */}
          <div>
            <label className="flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer select-none">
              <input type="checkbox" checked={draftShow.showValid} onChange={e => setDraftShow(d => ({ ...d, showValid: e.target.checked }))} className="h-4 w-4" />
              {t.validEnable}
            </label>
            {draftShow.showValid ? (
              <div className="flex items-center gap-2 mt-2 ml-6 text-sm text-ink">
                <span>{t.validFor}</span>
                <input type="number" inputMode="numeric" min={1} max={3650} value={draftShow.validDays || ''}
                  onChange={e => setDraftShow(d => ({ ...d, validDays: Math.min(3650, Math.max(0, parseInt(e.target.value, 10) || 0)) }))}
                  className="w-20 rounded-lg border border-border bg-card px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                <span>{t.validDaysUnit}</span>
              </div>
            ) : null}
          </div>

          <div>
            <div className="flex flex-col gap-2">
              <div>
                <span className="block text-sm text-ink mb-1">{t.footerNoteLabel}</span>
                {/* Grows with each line, up to ~8 lines; scrolls inside after that. */}
                <textarea value={draftShow.footerNote} maxLength={1000} rows={3}
                  onChange={e => setDraftShow(d => ({ ...d, footerNote: e.target.value }))}
                  ref={el => { if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight + 2, 200)}px`; } }}
                  placeholder={t.footerNotePlaceholder}
                  className="w-full min-h-[84px] max-h-[200px] resize-none rounded-xl border border-border bg-card px-3 py-2 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
          </div>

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

          </>)}

          {/* -bottom-6 (not bottom-0): the scroller's bottom padding sits below a
              bottom-0 bar, and rows scrolled under it showed through there. */}
          <div className="sticky -bottom-6 -mx-7 px-7 -mb-6 pb-6 pt-3 bg-card rounded-b-2xl flex gap-2">
            {customizeStep === 1 ? (
              <button type="button" onClick={e => { e.currentTarget.closest('.overflow-y-auto')?.scrollTo(0, 0); setCustomizeStep(2); }}
                className="w-full py-3 rounded-2xl font-semibold bg-primary text-white hover:opacity-90">
                {full.common.buttons.next}
              </button>
            ) : (<>
              <button type="button" onClick={e => { e.currentTarget.closest('.overflow-y-auto')?.scrollTo(0, 0); setCustomizeStep(1); }}
                className="px-5 py-3 rounded-2xl font-semibold border border-border text-ink hover:bg-surface">
                {full.common.buttons.back}
              </button>
              <button type="button" onClick={saveCustomize} disabled={savingTpl || !templateDirty}
                className={`flex-1 py-3 rounded-2xl font-semibold transition-opacity ${
                  templateDirty
                    ? 'bg-primary text-white hover:opacity-90'
                    : 'bg-border-soft text-faint cursor-default'
                } disabled:opacity-50`}>{t.saveBtn}</button>
            </>)}
          </div>
        </div>
      </Modal>
    </div>
  );
}

// A Letter-size page (816px wide at 96dpi) scaled to whatever width its card
// gets, so the whole page width shows at any modal size; the top ~65% of the
// page is shown.
const PAGE_W = 816;
function SheetThumb({ html }: { html: string }) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.2);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / PAGE_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={boxRef} className="relative w-full overflow-hidden rounded-lg bg-white" style={{ height: Math.round(PAGE_W * 0.85 * scale) }}>
      <iframe title="" tabIndex={-1} aria-hidden srcDoc={html} scrolling="no"
        className="absolute top-0 left-0 border-0 pointer-events-none origin-top-left"
        style={{ width: PAGE_W, height: 1056, transform: `scale(${scale})` }} />
    </div>
  );
}

// The live sheet at true Letter width (816px), scaled down to fit the column so
// it reads like the printed page. Height follows the document as it grows
// (logo / fonts load after the first paint), so nothing is cut off.
function SheetPage({ html, frameRef, title }: {
  html: string;
  frameRef: React.MutableRefObject<HTMLIFrameElement | null>;
  title: string;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [docH, setDocH] = useState(1056);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / PAGE_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const watchDoc = (frame: HTMLIFrameElement) => {
    const doc = frame.contentDocument;
    if (!doc) return;
    const measure = () => setDocH(Math.max(1056, doc.documentElement.scrollHeight));
    measure();
    new ResizeObserver(measure).observe(doc.body);
  };
  return (
    <div ref={boxRef} className="relative w-full overflow-hidden" style={{ height: Math.ceil(docH * scale) }}>
      <iframe ref={frameRef} title={title} srcDoc={html} scrolling="no"
        onLoad={e => watchDoc(e.currentTarget)}
        className="absolute top-0 left-0 border-0 origin-top-left"
        style={{ width: PAGE_W, height: docH, transform: `scale(${scale})` }} />
    </div>
  );
}
