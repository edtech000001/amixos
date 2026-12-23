// Facturas → Lista de precios (price sheet). Reached from the invoices header
// $ button. Its own stacked page with a back header + scroll.
//
// The header's printer button generates the client-facing price-sheet PDF
// (shared buildPriceSheetHtml → expo-print → OS share sheet) — the mobile
// counterpart of the web /precios/generar page: pick a client (uses their
// state + client prices) or a state, then share.

import { customEmail, fetchEmailTemplates, fillTokens } from '@amixos/shared/lib/emailTemplates';
import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { trySendViaGmail, fetchGmailSender } from '@amixos/shared/lib/gmailSend';
import { pdfMargins } from '@/lib/pdfMargins';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, FlatList, useWindowDimensions, Modal as RNModal, ActivityIndicator, Platform, KeyboardAvoidingView, TextInput, Alert } from 'react-native';
import { haptics } from '@amixos/shared/lib/haptics';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Printer, Sliders, X, GripVertical, Eye, EyeOff, Mail, Search, Building2, Share2, FileOutput } from 'lucide-react-native';
import Sortable from 'react-native-sortables';
import * as Print from 'expo-print';
import { WebView } from 'react-native-webview';
import * as Sharing from 'expo-sharing';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { can } from '@amixos/shared/lib/permissions';
import { PriceSheetScreen } from '@amixos/shared/screens/dashboard/PriceSheetScreen';
import { useSplitView } from '@/components/SplitView';
import { Select } from '@amixos/shared/ui';
import { fetchAllById } from '@amixos/shared/lib/supabaseFetch';
import { formatDateLong } from '@amixos/shared/lib/format';
import { CLIENT_EMAIL_SELECT, clientOwnEmails, resolveClientRecipients } from '@amixos/shared/lib/clientRecipients';
import { usStateName, US_STATE_ABBR_TO_NAME } from '@amixos/shared/lib/usStates';
import { rowToPriceSheetItem, type PriceSheetItem, type PriceSheetRow } from '@amixos/shared/lib/priceSheet';
import {
  normalizePriceSheetTemplate,
  orderCategories,
  type PriceSheetLayout,
  type PriceSheetTemplateConfig,
} from '@amixos/shared/lib/priceSheetTemplate';
import { Toggle } from '@amixos/shared/ui/Toggle';
import { AutoGrowTextInput } from '@/components/AutoGrowTextInput';
import { ColorPicker } from '@/components/InvoiceDesigner';
import { INVOICE_PRESET_IDS } from '@amixos/shared/lib/invoiceTemplate';
import { buildPriceSheetHtml, withScreenMargin } from '@amixos/shared/lib/priceSheetHtml';
import { SHEET_BACKDROP } from '@amixos/shared/ui/sheetBackdrop';
import { priceSyncTargets, fetchAutosyncLinks, setPriceAutosync, type PriceAutosyncLink } from '@amixos/shared/lib/priceSheetSync';
import { useAuthStore } from '@/lib/auth/store';
import { PriceSyncSheet } from '@/components/PriceSyncSheet';
import { useSheetSides } from '@amixos/shared/ui/useSheetSides';

interface ClientLite {
  id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  state: string | null;
  // Needed to email a sheet. clientOwnEmails() respects the per-address
  // "include in emails" flags from migration 231, so a client who opted an
  // address out of email never receives one there.
  email: string | null;
  email_office: string | null;
  email_home: string | null;
  email_office_included: boolean | null;
  email_home_included: boolean | null;
}

const UNCAT = '__uncategorized__';
const ADDONS = '__additional_charges__';

export default function FacturasPreciosPage() {
  const sheetSides = useSheetSides();
  const router = useRouter();
  const { split } = useSplitView();
  // Deep-link from client detail: ?client=<id> preselects that client and
  // opens the generate sheet right away (mirrors web /precios/generar?client=).
  const { client: clientParam } = useLocalSearchParams<{ client?: string }>();
  const { t: full, locale } = useLang();
  const { business, currentRole, refetchBusiness, businesses } = useApp();
  const rolesByBusiness = useAuthStore((s) => s.roles);
  // "Copy prices to other companies" (migration 242).
  const [syncOpen, setSyncOpen] = useState(false);
  const c = useThemeColors();
  const supabase = useMemo(() => createSupabaseClient(), []);
  // Auto-sync links (migration 259) — which company this one mirrors, and
  // which mirror it.
  const [links, setLinks] = useState<PriceAutosyncLink[]>([]);
  const loadLinks = useCallback(() => { void fetchAutosyncLinks(supabase).then(setLinks); }, [supabase]);
  const t = full.dashboard.settings.priceSheet;

  // ── Generate PDF sheet ──────────────────────────────────────────────────────
  const [genOpen, setGenOpen] = useState(false);
  // On-screen preview of the generated sheet (no PDF / print / email).
  // Local PDF file shown in the in-app viewer (iOS) — the same file Print / Email produce.
  const [previewPdf, setPreviewPdf] = useState<string | null>(null);
  const [mode, setMode] = useState<'client' | 'state'>('client');
  const [clientId, setClientId] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [clients, setClients] = useState<ClientLite[]>([]);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<PriceSheetItem[]>([]);
  const [biz, setBiz] = useState<{ name?: string; logo_url?: string | null; address?: string | null; city?: string | null; state?: string | null; postal_code?: string | null; phone?: string | null; email?: string | null; price_sheet_template?: unknown; invoice_template?: unknown } | null>(null);
  const [template, setTemplate] = useState<PriceSheetTemplateConfig | null>(null);
  // Customize (design + accent + section order) — persisted business-wide,
  // same businesses.price_sheet_template the web generator uses.
  const [customizeOpen, setCustomizeOpen] = useState(false);
  // Template browser — an in-sheet overlay, not a second RNModal (iOS refuses to stack them).
  const [themeOpen, setThemeOpen] = useState(false);
  const layoutName = (id: PriceSheetLayout) => id === 'invoice' ? t.matchInvoice : full.dashboard.settings.invoices.design.presets[id];
  const [draftLayout, setDraftLayout] = useState<PriceSheetLayout>('invoice');
  const [draftAccent, setDraftAccent] = useState<string | null>(null);
  const [draftOrder, setDraftOrder] = useState<string[]>([]);
  // Exclusions, not inclusions: a category or price added later prints by
  // default. An inclusion list would silently drop everything new.
  const [draftHiddenCats, setDraftHiddenCats] = useState<string[]>([]);
  const [draftHiddenItems, setDraftHiddenItems] = useState<string[]>([]);
  // "Show on sheet" options — live like the exclusions; Save makes them the default.
  type ShowOpts = Pick<PriceSheetTemplateConfig, 'showCompany' | 'showContact' | 'showDate' | 'showValid' | 'validDays' | 'footerNote'>;
  const pickShow = (cfg: PriceSheetTemplateConfig): ShowOpts =>
    ({ showCompany: cfg.showCompany, showContact: cfg.showContact, showDate: cfg.showDate, showValid: cfg.showValid, validDays: cfg.validDays, footerNote: cfg.footerNote });
  const [draftShow, setDraftShow] = useState<ShowOpts>(() => pickShow(normalizePriceSheetTemplate(null)));
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [savingTpl, setSavingTpl] = useState(false);
  const [emailPickOpen, setEmailPickOpen] = useState(false);
  const [emailPickQuery, setEmailPickQuery] = useState('');

  // Arriving here from a client's page opens the sheet for them.
  //
  // Keyed on FOCUS, not on the param changing. Two earlier attempts failed:
  // a plain effect on [clientParam] never re-fired when you came back for the
  // SAME client (abc -> abc is not a change), and clearing the param with
  // router.setParams to force that change raced the navigation update — the
  // screen settled with genOpen back to false and the sheet never appeared at
  // all. Focus is simply the right signal: it is what "arrived here" means,
  // and it fires every arrival regardless of which client.
  //
  // Closing the sheet does not blur the screen, so it will not spring back.
  useFocusEffect(
    useCallback(() => {
      if (typeof clientParam !== 'string' || !clientParam) return;
      setMode('client');
      setClientId(clientParam);
      setGenOpen(true);
    }, [clientParam]),
  );

  // Reopening the Generate sheet starts from the saved default again. Without
  // this, hiding a section for one customer silently carried into the next
  // sheet, with the panel collapsed so there was nothing to notice.
  useEffect(() => {
    if (!genOpen) return;
    // Reopening starts at the beginning, not on the Customize page left open.
    setCustomizeOpen(false);
    setCustomizeStep(1);
    setThemeOpen(false);
    if (!template) return;
    setDraftHiddenCats(template.hiddenCategories);
    setDraftHiddenItems(template.hiddenItemIds);
    setDraftShow(pickShow(template));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genOpen]);

  useEffect(() => {
    if (!business || !genOpen || clients.length) return;
    void fetchAllById<ClientLite>((afterId, pageSize) => {
      let q = supabase.from('clients').select(`id, first_name, last_name, company, state, ${CLIENT_EMAIL_SELECT}`)
        .eq('business_id', business.id).order('id', { ascending: true }).limit(pageSize);
      if (afterId) q = q.gt('id', afterId);
      return q;
    }).then(rows => setClients(rows)).catch(() => {});
    void (async () => {
      const [{ data: itemRows }, { data: bizRow }] = await Promise.all([
        supabase.from('price_sheet_items')
          .select('id, name, category, pricing_mode, unit_label, rate, state_rates, client_rates, match_terms, is_addon, addon_inline, sort_order, active')
          .eq('business_id', business.id).eq('active', true).order('sort_order').order('name'),
        supabase.from('businesses')
          .select('name, logo_url, address, city, state, postal_code, phone, email, price_sheet_template, invoice_template')
          .eq('id', business.id).single(),
      ]);
      setItems(((itemRows ?? []) as PriceSheetRow[]).map(rowToPriceSheetItem));
      const bz = (bizRow ?? {}) as NonNullable<typeof biz>;
      setBiz(bz);
      const tpl0 = normalizePriceSheetTemplate(bz.price_sheet_template);
      setTemplate(tpl0);
      // Seed the exclusion drafts here too, NOT only in openCustomize. They
      // are what the sheet prints now, so they must be valid before Customize
      // has ever been expanded — an empty draft would read as "nothing
      // hidden" and quietly ignore the saved default.
      setDraftHiddenCats(tpl0.hiddenCategories);
      setDraftHiddenItems(tpl0.hiddenItemIds);
      setDraftShow(pickShow(tpl0));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id, genOpen]);

  const clientName = (cl: ClientLite) => {
    const person = `${cl.first_name ?? ''} ${cl.last_name ?? ''}`.trim();
    return [person, cl.company?.trim()].filter(Boolean).join(' · ') || '—';
  };
  const clientOptions = useMemo(
    () => [...clients]
      .sort((a, b) => clientName(a).localeCompare(clientName(b), 'es', { sensitivity: 'base' }))
      .map(cl => {
        // Name on top, company · state underneath (like the job form's picker).
        const person = `${cl.first_name ?? ''} ${cl.last_name ?? ''}`.trim();
        const company = cl.company?.trim() ?? '';
        const sub = [person && company && company !== person ? company : '', cl.state ?? ''].filter(Boolean).join(' · ');
        return { value: cl.id, label: person || company || '—', sublabel: sub || undefined };
      }),
    [clients],
  );
  const stateOptions = useMemo(
    () => Object.keys(US_STATE_ABBR_TO_NAME)
      .sort((a, b) => usStateName(a, locale).localeCompare(usStateName(b, locale)))
      .map(s => ({ value: s, label: usStateName(s, locale) })),
    [locale],
  );

  // Current display order of category sections (matches the sheet), addons
  // included, uncategorized always last (excluded from reordering).
  const sectionKeys = useMemo(() => {
    const keys = new Set<string>();
    items.forEach(i => keys.add(i.isAddon ? ADDONS : ((i.category ?? '').trim() || UNCAT)));
    return orderCategories(Array.from(keys), template?.categoryOrder ?? [], UNCAT, ADDONS).filter(k => k !== UNCAT);
  }, [items, template]);

  // Customize is two pages (mirrors web): 1 = design (template + color),
  // 2 = sheet options (what shows + section order) and Save.
  const [customizeStep, setCustomizeStep] = useState<1 | 2>(1);
  const openCustomize = () => {
    setCustomizeStep(1);
    const tpl = template ?? normalizePriceSheetTemplate(null);
    setDraftLayout(tpl.layout);
    setDraftAccent(tpl.accentOverride);
    setDraftOrder(sectionKeys);
    // Exclusions are deliberately NOT re-seeded here — they are live state
    // now, and resetting them on every reopen would discard the choice just
    // made for this sheet.
    setExpandedCat(null);
    setCustomizeOpen(true);
  };
  /** Prices per section — the customize sheet needs them to offer per-price
   *  exclusion when a section is expanded. */
  const sectionItems = useMemo(() => {
    const by = new Map<string, typeof items>();
    items.forEach(i => {
      const key = i.isAddon ? ADDONS : ((i.category ?? '').trim() || UNCAT);
      (by.get(key) ?? by.set(key, []).get(key)!).push(i);
    });
    return by;
  }, [items]);


  // Is there anything to save? Mirrors web. `template` can be null here until
  // the business row loads, and nothing is dirty before there is a baseline to
  // compare against.
  const sameSet = (a: string[], b: string[]) =>
    a.length === b.length && a.every(x => b.includes(x));
  const templateDirty = !!template && (
    draftLayout !== template.layout ||
    draftAccent !== template.accentOverride ||
    draftOrder.length !== template.categoryOrder.length ||
    draftOrder.some((k, i) => k !== template.categoryOrder[i]) ||
    !sameSet(draftHiddenCats, template.hiddenCategories) ||
    !sameSet(draftHiddenItems, template.hiddenItemIds) ||
    JSON.stringify(draftShow) !== JSON.stringify(pickShow(template))
  );

  /** First address this client actually accepts mail at, or null. */
  const clientEmail = (c: ClientLite | null) => clientOwnEmails(c)[0] ?? null;

  const toggleCatHidden = (cat: string) =>
    setDraftHiddenCats(prev => (prev.includes(cat) ? prev.filter(x => x !== cat) : [...prev, cat]));
  const toggleItemHidden = (id: string) =>
    setDraftHiddenItems(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const moveCat = (i: number, dir: -1 | 1) => {
    setDraftOrder(prev => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };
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
    if (!error) {
      setTemplate(cfg);
      setCustomizeOpen(false);
    }
    setSavingTpl(false);
  };

  /** Renders the sheet to a PDF and returns its file URI. Shared by Print and
   *  Email so the two can never drift into producing different documents. */
  const buildHtml = (
    forClient: ClientLite | null,
    // Unsaved layout/accent picks — the Customize live preview.
    look?: { layout: PriceSheetLayout; accentOverride: string | null },
  ): string | null => {
    if (!business || !biz) return null;
    const ctx = forClient
      ? { state: forClient.state ?? null, clientId: forClient.id }
      : { state: stateCode || null, clientId: null };
    const b = biz;
    const html = buildPriceSheetHtml({
      items,
      ctx,
      businessName: b.name ?? business.name,
      logoUrl: b.logo_url,
      businessLines: [
        b.address ?? '',
        [[b.city, b.state].filter(Boolean).join(', '), b.postal_code ?? ''].filter(Boolean).join(' '),
        b.phone ?? '',
        b.email ?? '',
      ],
      // Exclusions come from the live drafts, not the saved template: the
      // eye toggles used to do nothing until Save, and Save then hid that
      // section for every client forever.
      template: {
        ...(template ?? normalizePriceSheetTemplate(b.price_sheet_template)),
        ...(look ?? {}),
        ...draftShow,
        hiddenCategories: draftHiddenCats,
        hiddenItemIds: draftHiddenItems,
      },
      // Chrome — logo, font, accent, density — from the invoice theme, so a
      // client who has seen an invoice recognises this document.
      invoiceTemplate: b.invoice_template ?? null,
      labels: {
        sheetTitle: t.sheetTitle,
        generatedOn: t.generatedOn,
        preparedFor: t.preparedFor,
        flatWord: t.flatWord,
        additionalCharges: t.additionalCharges,
        uncategorized: t.uncategorized,
      },
      stateLabel: ctx.state ? usStateName(ctx.state, locale) : t.allStatesLabel,
      // Company (else the person) under the state; the person for "Prepared for".
      customer: forClient ? (() => {
        const person = `${forClient.first_name ?? ''} ${forClient.last_name ?? ''}`.trim();
        return { company: forClient.company?.trim() || person || null, contact: person || null };
      })() : null,
      todayStr: formatDateLong(new Date(), locale),
      lang: locale === 'en' ? 'en' : 'es',
    });
    return html;
  };
  const renderPdf = async (forClient: ClientLite | null): Promise<string | null> => {
    const html = buildHtml(forClient);
    if (!html) return null;
    // Bounded: a PDF render that never resolves left the button spinning for
    // good. 30s is far beyond a normal render.
    const { uri } = await Promise.race([
      Print.printToFileAsync({ html, ...pdfMargins(12) }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('pdf_timeout')), 30_000)),
    ]);
    return uri;
  };

  /** iOS refuses to present the share sheet / mail composer while our sheet
   *  (an RNModal) is still visible or fading out — and then the modal can't
   *  dismiss either: the sheet stayed up with the button spinning forever.
   *  Close it first and wait out the fade before presenting anything. */
  const closeSheetsThenWait = async () => {
    setGenOpen(false);
    setPreviewPdf(null);
    setEmailPickOpen(false);
    await new Promise((r) => setTimeout(r, 450));
  };

  /** The actual PDF (same file Print / Email produce), shown in-app on iOS
   *  like an invoice's View; Android's WebView can't render PDFs, so it opens
   *  in the phone's PDF app instead. */
  const viewSheet = async () => {
    setBusy(true);
    try {
      const selClient = mode === 'client' ? (clients.find(x => x.id === clientId) ?? null) : null;
      const uri = await renderPdf(selClient);
      if (!uri) return;
      await closeSheetsThenWait(); // iOS: one RNModal at a time
      if (Platform.OS === 'ios') setPreviewPdf(uri);
      else if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t.sheetTitle });
    } catch {
      Alert.alert('', t.generateError);
    } finally {
      setBusy(false);
    }
  };

  const generate = async () => {
    if (!business || !biz) return;
    setBusy(true);
    try {
      const selClient = mode === 'client' ? (clients.find(x => x.id === clientId) ?? null) : null;
      const uri = await renderPdf(selClient);
      if (!uri) return;
      await closeSheetsThenWait();
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t.sheetTitle });
      }
    } catch {
      Alert.alert('', t.generateError);
    } finally {
      // Always — an early return above used to skip this and leave it spinning.
      setBusy(false);
    }
  };

  /** Emails the sheet to one client, PDF attached.
   *
   *  The MODE decides what's attached: Client mode → that client's sheet
   *  (their prices, "Prepared for" them). State mode → the GENERIC sheet for
   *  the chosen state, even though it's addressed to a client — choosing State
   *  is how you send a plain state price list. (It used to re-render for the
   *  recipient, adding their name and swapping in their state.) */
  const emailTo = async (target: ClientLite) => {
    const to = clientEmail(target);
    if (!to || !business) return;
    setBusy(true);
    try {
      // To (a contact may replace the client) + CC contacts — same rule as
      // invoices and proposals.
      const rcpt = await resolveClientRecipients(supabase, target.id, to);
      // Custom wording from Ajustes → Correos (blank = the defaults).
      const psTpl = customEmail('price_sheet', await fetchEmailTemplates(supabase, business.id));
      const psVars = { name: (target.first_name ?? '').trim() || clientName(target), business: business.name ?? 'Amixos' };
      const subject = fillTokens(psTpl.subject ?? t.emailSubject, psVars);
      const body = fillTokens(psTpl.body ?? t.emailBody, psVars);

      // Gmail connected → the same editable preview as invoices, sent from
      // the user's Gmail with the PDF made on the server. Checked BEFORE
      // closing this sheet: iOS can't show the preview over a visible RNModal.
      const apiEnv = { apiBaseUrl: getApiBaseUrl(), getJwt };
      const sender = await fetchGmailSender(apiEnv, business.id);
      if (sender?.gmailSend && sender.googleEmail) {
        await closeSheetsThenWait();
        const forClient = mode === 'client' ? target : null;
        const via = await trySendViaGmail(apiEnv, {
          businessId: business.id, to: rcpt.to.length ? rcpt.to : [to], cc: rcpt.cc, subject, body,
          attachment: { filename: t.sheetTitle.replace(/[^\w\s.-]+/g, '').trim() || 'price-sheet', html: () => buildHtml(forClient) ?? '' },
        });
        if (via !== 'mailapp') return;
      }

      const uri = await renderPdf(mode === 'client' ? target : null);

      // Lazily required, as in facturas/[id].tsx: a dev client without the
      // native module compiled in must fall back rather than crash on import.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let MailComposer: any = null;
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
        MailComposer = require('expo-mail-composer');
      } catch { MailComposer = null; }
      let available = false;
      if (MailComposer) {
        try { available = await MailComposer.isAvailableAsync(); } catch { available = false; }
      }

      await closeSheetsThenWait();
      if (MailComposer && available) {
        await MailComposer.composeAsync({
          recipients: rcpt.to.length ? rcpt.to : [to],
          // Contacts flagged "CC on all emails" (e.g. the client's assistant).
          ccRecipients: rcpt.cc,
          subject,
          body,
          attachments: uri ? [uri] : [],
        });
        return;
      }
      // No composer: mailto cannot carry an attachment, so hand over the PDF
      // through the share sheet instead of sending an email with nothing in it.
      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t.sheetTitle });
      }
    } catch {
      Alert.alert('', t.generateError);
    } finally {
      setBusy(false);
    }
  };

  /** Clients that can actually receive this. Filtering here rather than
   *  showing everyone and failing on tap: an empty row you cannot select is a
   *  worse answer than not listing it. */
  const emailableClients = useMemo(
    () => clients
      .filter(c => !!clientEmail(c))
      // Sorted by NAME. The rows arrive ordered by id, because that is what
      // the keyset pagination walks — which is effectively random to a human
      // scrolling for one person among hundreds.
      .sort((a, b) => clientName(a).localeCompare(clientName(b), undefined, { sensitivity: 'base' })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clients],
  );

  const onEmailPress = () => {
    // Keyed on the SELECTED CLIENT, not on `mode`. Arriving from a client's
    // page means we already know who this is for, and asking "who should
    // receive this?" about the person whose page you just left is absurd.
    // Mode can drift — it survives closing and reopening the sheet — so it is
    // the wrong thing to ask.
    const sel = clients.find(x => x.id === clientId) ?? null;
    if (sel && clientEmail(sel)) { void emailTo(sel); return; }
    // No client in context, or one with no usable address: now the list earns
    // its place.
    setEmailPickQuery('');
    setEmailPickOpen(true);
  };

  useEffect(() => { loadLinks(); }, [loadLinks, business?.id]);

  if (!business) return null;
  const nameOf = (id: string) => businesses.find(b => b.id === id)?.name ?? t.sync.syncedBannerUnknown;
  const follows = links.find(l => l.targetId === business.id) ?? null;
  const isAdminHere = currentRole === 'owner' || currentRole === 'admin';
  // A mirror can't share its own prices onward (no chains).
  const syncTargets = follows ? [] : priceSyncTargets(businesses, rolesByBusiness, business.id);
  const stopSync = () => {
    if (!follows) return;
    Alert.alert('', t.sync.stopConfirm, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      {
        text: t.sync.stopSync, style: 'destructive', onPress: async () => {
          const res = await setPriceAutosync(supabase, follows.sourceId, business.id, false);
          if (res.ok === false) Alert.alert('', t.sync.autoOffFailed.replace('{{error}}', res.error));
          loadLinks();
        },
      },
    ]);
  };

  const priceSheet = (
        <PriceSheetScreen
          split={split}
          supabase={supabase}
          businessId={business.id}
          canManage={can.manageBusinessSettings(currentRole)}
          syncedFrom={follows ? { name: nameOf(follows.sourceId), onStop: isAdminHere ? stopSync : undefined } : null}
          sectionOrder={(business as { price_section_order?: string[] | null }).price_section_order ?? null}
          onSectionOrderChange={async (next) => {
            // Written straight to the business row, then refetched so the
            // invoice "view prices" sheet — which reads the same column via
            // AppContext — picks the new order up without a reload.
            await supabase.from('businesses').update({ price_section_order: next }).eq('id', business.id);
            await refetchBusiness();
          }}
        />
  );

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="flex-row items-center px-4 pt-2 pb-3 border-b border-border-soft">
        <Pressable onPress={() => router.back()} hitSlop={12} className="p-2 -ml-2 rounded-lg active:bg-border-soft">
          <ChevronLeft size={22} color={c.ink} />
        </Pressable>
        <Text className="ml-2 flex-1 text-lg font-bold text-ink">{t.title}</Text>
        {syncTargets.length && can.manageBusinessSettings(currentRole) ? (
          <Pressable onPress={() => setSyncOpen(true)} hitSlop={8} className="p-2 rounded-lg active:bg-border-soft" accessibilityLabel={t.sync.btn}>
            <Building2 size={20} color={c.muted} />
          </Pressable>
        ) : null}
        {/* Opens the generate sheet (view / print / email) — labeled, since a
            printer icon read as "print now". */}
        <Pressable onPress={() => setGenOpen(true)} hitSlop={8} accessibilityLabel={t.generateTitle}
          className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-primary/10 active:opacity-70">
          <FileOutput size={16} color={c.primary} />
          <Text className="text-sm font-semibold text-primary">{t.generateBtn}</Text>
        </Pressable>
      </View>
      {/* Wide screens: the price screen splits into two panes that scroll on
         their own, so no outer ScrollView. */}
      {split ? priceSheet : (
        <ScrollView className="flex-1" contentContainerClassName="px-6 pt-5 pb-44">
          {priceSheet}
        </ScrollView>
      )}

      {/* Generate sheet — pick client/state, render PDF, OS share sheet. */}
      <RNModal visible={genOpen} transparent animationType="fade" onRequestClose={() => setGenOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
          <View className="flex-1 justify-end">
            {/* SHEET_BACKDROP, not `absolute inset-0 bg-black/50`: the class-based
                form was not producing a dim at all on native. */}
            <Pressable
              onPress={() => setGenOpen(false)}
              style={SHEET_BACKDROP}
            />
            <View className="bg-card rounded-t-3xl px-5 pt-5 pb-10" style={[{ maxHeight: '88%' }, sheetSides]}>
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-bold text-ink">{t.generateTitle}</Text>
                <Pressable onPress={() => setGenOpen(false)} hitSlop={8} className="p-1 -mr-1 active:opacity-60">
                  <X size={22} color={c.faint} />
                </Pressable>
              </View>
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View className="flex-row gap-2 mb-4">
                {(['client', 'state'] as const).map(m => (
                  <Pressable key={m} onPress={() => {
                  // Switching to state mode carries the selected client's state
                  // across: picking a client already answered "which state",
                  // and re-picking it from a 50-item list is busywork. Only
                  // seeds when the field is still empty, so a state chosen by
                  // hand is never overwritten by toggling back and forth.
                    const sel = clients.find(x => x.id === clientId) ?? null;
                    if (m === 'state' && !stateCode && sel?.state) setStateCode(sel.state);
                    setMode(m);
                  }}
                    className={`px-3.5 py-2 rounded-full border ${mode === m ? 'bg-primary border-primary' : 'bg-card border-border'}`}>
                    <Text className={`text-sm font-medium ${mode === m ? 'text-white' : 'text-ink'}`}>
                      {m === 'client' ? t.forClient : t.forState}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {mode === 'client' ? (
                clients.length === 0 ? (
                  <View className="py-3 items-center"><ActivityIndicator color={c.primary} /></View>
                ) : (
                  <Select value={clientId} onValueChange={setClientId}
                    placeholder={t.searchClientPlaceholder} options={clientOptions} searchable />
                )
              ) : (
                <Select value={stateCode} onValueChange={setStateCode}
                  placeholder={t.allStatesLabel}
                  options={[{ value: '', label: t.allStatesLabel }, ...stateOptions]} searchable />
              )}
              {/* Customize — same businesses.price_sheet_template the web
                  generator edits (design/accent/section order). */}
              <Pressable
                onPress={() => (customizeOpen ? setCustomizeOpen(false) : openCustomize())}
                className="mt-4 flex-row items-center justify-between bg-surface rounded-xl px-3.5 py-3 active:opacity-80"
              >
                <View className="flex-row items-center gap-2">
                  <Sliders size={16} color={c.muted} />
                  <Text className="text-sm font-medium text-ink">{t.customizeBtn}</Text>
                </View>
                {customizeOpen ? <ChevronUp size={16} color={c.faint} /> : <ChevronDown size={16} color={c.faint} />}
              </Pressable>
              {customizeOpen ? (
                <View className="mt-3 gap-4">
                  {customizeStep === 1 ? (<>
                  {/* Color first — the quickest change; templates + preview below. */}
                  <View>
                    <Text className="text-sm font-semibold text-ink mb-2">{t.accentLabel}</Text>
                    {/* Hue + shade sliders, like the invoice designer; null = the layout's own color. */}
                    <ColorPicker swatches={false} value={draftAccent ?? '#4F46E5'} onChange={setDraftAccent} />
                    {draftAccent ? (
                      <Pressable onPress={() => setDraftAccent(null)} hitSlop={8} className="self-start mt-1.5 active:opacity-60">
                        <Text className="text-xs font-medium text-primary">{t.accentReset}</Text>
                      </Pressable>
                    ) : null}
                    {draftAccent ? null : <Text className="text-xs text-faint mt-1.5">{t.accentFromLayout}</Text>}
                    {draftLayout === 'invoice' ? <Text className="text-xs text-faint mt-1">{t.accentInvoiceNote}</Text> : null}
                  </View>
                  {/* Layout — "Match my invoice" or any invoice template; the
                      preview below is the real sheet with the unsaved picks. */}
                  <View>
                    <Text className="text-sm font-semibold text-ink mb-1">{t.designLabel}</Text>
                    <Text className="text-xs text-faint mb-2">{t.layoutHint}</Text>
                    {/* Same control as the invoice designer: opens the swipeable template browser. */}
                    <Pressable onPress={() => setThemeOpen(true)}
                      className="flex-row items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 active:opacity-80">
                      <View className="flex-1">
                        <Text className="text-sm font-semibold text-ink">{layoutName(draftLayout)}</Text>
                        <Text className="text-xs text-primary mt-1">{full.dashboard.settings.invoices.design.browseThemes}</Text>
                      </View>
                      <ChevronRight size={20} color={c.faint} />
                    </Pressable>
                    {/* Capped at phone width: full-width on a wide screen (Duo open) zoomed the page in. */}
                    <View className="mt-3 rounded-xl overflow-hidden border border-border-soft" style={{ height: 380, width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: '#fff' }}>
                      <WebView
                        originWhitelist={['*']}
                        source={{ html: withScreenMargin(buildHtml(null, { layout: draftLayout, accentOverride: draftAccent }) ?? '') }}
                        scrollEnabled
                      />
                    </View>
                  </View>
                  <PressableScale key="next" scaleTo={0.97} onPress={() => setCustomizeStep(2)}
                    className="py-3 rounded-2xl items-center bg-primary active:opacity-80">
                    <Text className="text-sm font-semibold text-white">{full.common.buttons.next}</Text>
                  </PressableScale>
                  </>) : (<>
                  {/* Show on sheet */}
                  <View className="gap-2.5">
                    <Text className="text-sm font-semibold text-ink">{t.showLabel}</Text>
                    {([
                      ['showCompany', t.showCompany],
                      ['showContact', t.showContact],
                      ['showDate', t.showDate],
                    ] as const).map(([key, label]) => (
                      <View key={key} className="flex-row items-center gap-3">
                        <Toggle value={draftShow[key]} onValueChange={v => setDraftShow(d => ({ ...d, [key]: v }))} />
                        <Text className="text-sm text-ink flex-1">{label}</Text>
                      </View>
                    ))}
                  </View>
                  {/* Price valid date — its own section: switch on, then the days. */}
                  <View className="gap-2">
                    <View className="flex-row items-center gap-3">
                      <Toggle value={draftShow.showValid} onValueChange={v => setDraftShow(d => ({ ...d, showValid: v }))} />
                      <Text className="text-sm font-semibold text-ink flex-1">{t.validEnable}</Text>
                    </View>
                    {draftShow.showValid ? (
                      <View className="flex-row items-center gap-2">
                        <Text className="text-sm text-ink">{t.validFor}</Text>
                        <TextInput
                          value={draftShow.validDays ? String(draftShow.validDays) : ''}
                          onChangeText={v => setDraftShow(d => ({ ...d, validDays: Math.min(3650, parseInt(v.replace(/\D/g, ''), 10) || 0) }))}
                          keyboardType="number-pad"
                          maxLength={4}
                          className="w-20 rounded-xl border border-border bg-card px-3 py-2 text-ink"
                          style={{ fontSize: 14 }}
                        />
                        <Text className="text-sm text-ink">{t.validDaysUnit}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View className="gap-2.5">
                    <Text className="text-sm text-ink mt-1">{t.footerNoteLabel}</Text>
                    <AutoGrowTextInput
                      value={draftShow.footerNote}
                      onChangeText={v => setDraftShow(d => ({ ...d, footerNote: v }))}
                      maxLength={1000}
                      minHeight={90}
                      maxHeight={200}
                      placeholder={t.footerNotePlaceholder}
                      placeholderTextColor={c.faint}
                      className="rounded-2xl border border-border bg-card px-4 py-3 text-ink"
                      style={{ fontSize: 16 }}
                    />
                  </View>
                  {draftOrder.length > 0 ? (
                    <View>
                      <Text className="text-sm font-semibold text-ink mb-1">{t.sectionOrderLabel}</Text>
                      <Text className="text-xs text-faint mb-2">{t.sectionOrderHint}</Text>
                      <View className="rounded-xl border border-border-soft overflow-hidden">
                        <Sortable.Grid
                          onDragStart={() => haptics.medium()}
                          data={draftOrder}
                          columns={1}
                          rowGap={0}
                          keyExtractor={(cat: string) => cat}
                          dragActivationDelay={180}
                          onDragEnd={({ data }: { data: string[] }) => setDraftOrder(data)}
                          renderItem={({ item: cat }: { item: string }) => {
                            const hidden = draftHiddenCats.includes(cat);
                            const rows = sectionItems.get(cat) ?? [];
                            const open = expandedCat === cat;
                            return (
                              <View className="border-b border-border-soft bg-card">
                                <View className={`flex-row items-center gap-2 px-3 py-2.5 ${hidden ? 'opacity-45' : ''}`}>
                                  <GripVertical size={15} color={c.faint} />
                                  {/* Expanding is what reveals per-price control,
                                      so the row is the toggle, not a lone caret. */}
                                  <Pressable
                                    onPress={() => setExpandedCat(open ? null : cat)}
                                    className="flex-row items-center gap-1.5 flex-1"
                                  >
                                    <ChevronDown size={14} color={c.faint} style={{ transform: [{ rotate: open ? '0deg' : '-90deg' }] }} />
                                    <Text className={`text-sm flex-1 ${hidden ? 'text-muted line-through' : 'text-ink'}`} numberOfLines={1}>
                                      {cat === ADDONS ? t.additionalCharges : cat}
                                    </Text>
                                    <Text className="text-[11px] text-faint">{rows.length}</Text>
                                  </Pressable>
                                  <Pressable
                                    onPress={() => toggleCatHidden(cat)}
                                    hitSlop={8}
                                    accessibilityLabel={hidden ? t.includeSection : t.excludeSection}
                                    className="p-1 active:opacity-60"
                                  >
                                    {hidden ? <EyeOff size={16} color={c.faint} /> : <Eye size={16} color={c.muted} />}
                                  </Pressable>
                                </View>
                                {open ? (
                                  <View className="pl-9 pr-3 pb-2">
                                    {rows.map(it => {
                                      // A hidden section takes its prices with
                                      // it, so the per-price control reads as off
                                      // and does nothing until the section is on.
                                      const itemHidden = hidden || draftHiddenItems.includes(it.id);
                                      return (
                                        <View key={it.id} className={`flex-row items-center gap-2 py-1 ${itemHidden ? 'opacity-45' : ''}`}>
                                          <Text className={`text-xs flex-1 ${itemHidden ? 'text-muted line-through' : 'text-ink'}`} numberOfLines={1}>{it.name}</Text>
                                          <Pressable
                                            onPress={() => { if (!hidden) toggleItemHidden(it.id); }}
                                            hitSlop={8}
                                            className={`p-1 ${hidden ? 'opacity-40' : 'active:opacity-60'}`}
                                          >
                                            {itemHidden ? <EyeOff size={14} color={c.faint} /> : <Eye size={14} color={c.muted} />}
                                          </Pressable>
                                        </View>
                                      );
                                    })}
                                    {rows.length === 0 ? <Text className="text-xs text-faint py-1">{t.sectionEmpty}</Text> : null}
                                  </View>
                                ) : null}
                              </View>
                            );
                          }}
                        />
                      </View>
                    </View>
                  ) : null}
                  <View className="flex-row gap-2">
                    <Pressable onPress={() => setCustomizeStep(1)}
                      className="px-5 py-3 rounded-2xl items-center border border-border active:opacity-80">
                      <Text className="text-sm font-semibold text-ink">{full.common.buttons.back}</Text>
                    </Pressable>
                    <PressableScale scaleTo={0.97} onPress={saveCustomize} disabled={savingTpl || !templateDirty}
                      className={`flex-1 py-3 rounded-2xl items-center ${templateDirty ? 'bg-primary active:opacity-80' : 'bg-border-soft'} disabled:opacity-50`}>
                      {savingTpl ? <ActivityIndicator color={c.white} /> : (
                        <Text className={`text-sm font-semibold ${templateDirty ? 'text-white' : 'text-faint'}`}>{t.saveBtn}</Text>
                      )}
                    </PressableScale>
                  </View>
                  </>)}
                </View>
              ) : null}

              {/* Explicit muted styling rather than `disabled:opacity-50` —
                  that variant does not reliably reach a Pressable under
                  NativeWind, so a dead button looked tappable. */}
              {/* View + Print side by side; Email (the usual intent) is the
                  main action, full width below, nearest the thumb. Explicit
                  muted styling rather than `disabled:opacity-50` — that
                  variant does not reliably reach a Pressable under NativeWind. */}
              <View className="mt-4 flex-row gap-2">
                <Pressable onPress={() => void viewSheet()} disabled={busy}
                  className="flex-1 py-3.5 rounded-2xl border border-border bg-card items-center active:opacity-80">
                  <View className="flex-row items-center gap-2">
                    <Eye size={16} color={c.primary} />
                    <Text className="text-sm font-semibold text-primary">{t.viewBtn}</Text>
                  </View>
                </Pressable>
                <Pressable onPress={generate} disabled={busy}
                  className="flex-1 py-3.5 rounded-2xl border border-border bg-card items-center active:opacity-80">
                  {busy ? <ActivityIndicator color={c.primary} /> : (
                    <View className="flex-row items-center gap-2">
                      <Printer size={16} color={c.primary} />
                      <Text className="text-sm font-semibold text-primary">{t.printBtn}</Text>
                    </View>
                  )}
                </Pressable>
              </View>

              <PressableScale scaleTo={0.97} onPress={onEmailPress} disabled={busy || !emailableClients.length}
                className={`mt-2 py-3.5 rounded-2xl items-center ${emailableClients.length && !busy ? 'bg-primary active:opacity-90' : 'bg-primary opacity-50'}`}>
                <View className="flex-row items-center gap-2">
                  <Mail size={16} color="#fff" />
                  <Text className="text-sm font-semibold text-white">{t.emailBtn}</Text>
                </View>
              </PressableScale>
              </ScrollView>

              {/* Who gets this sheet. An absolute overlay INSIDE this modal,
                  not a second RNModal: iOS silently refuses to present one
                  modal over another and the button just looks dead — the rule
                  in CLAUDE.md, and the reason the manual-payment worker picker
                  in PayrollScreen is built this way. Reached from state mode,
                  or a client with no usable address; in client mode the
                  recipient is already known. */}
              {emailPickOpen ? (
                <View
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                  className="bg-card rounded-t-3xl px-5 pt-5 pb-10"
                >
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="text-lg font-bold text-ink">{t.emailPickTitle}</Text>
                    <Pressable onPress={() => setEmailPickOpen(false)} hitSlop={8} className="p-1 -mr-1 active:opacity-60">
                      <X size={20} color={c.muted} />
                    </Pressable>
                  </View>

                  <View className="flex-row items-center rounded-xl border border-border bg-surface px-3 mb-3">
                    <Search size={15} color={c.faint} />
                    <TextInput
                      value={emailPickQuery}
                      onChangeText={setEmailPickQuery}
                      placeholder={t.searchClientPlaceholder}
                      placeholderTextColor={c.faint}
                      className="flex-1 px-2 py-2.5 text-ink" style={{ fontSize: 14 }} />
                  </View>

                  <ScrollView keyboardShouldPersistTaps="handled">
                    {(() => {
                      const q = emailPickQuery.trim().toLowerCase();
                      const list = q
                        ? emailableClients.filter(x =>
                            `${x.first_name ?? ''} ${x.last_name ?? ''}`.toLowerCase().includes(q) ||
                            (x.company ?? '').toLowerCase().includes(q) ||
                            // The address is shown on the row, so people will
                            // type it.
                            (clientEmail(x) ?? '').toLowerCase().includes(q))
                        : emailableClients;
                      if (!list.length) {
                        return <Text className="text-sm text-muted py-6 text-center">{t.noClientMatches}</Text>;
                      }
                      return list.map(x => (
                        <Pressable key={x.id} onPress={() => { void emailTo(x); }} disabled={busy}
                          className="py-3 border-b border-border-soft active:opacity-70">
                          <Text className="text-sm font-medium text-ink" numberOfLines={1}>
                            {clientName(x)}{x.state ? ` (${x.state})` : ''}
                          </Text>
                          <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>{clientEmail(x)}</Text>
                        </Pressable>
                      ));
                    })()}
                  </ScrollView>
                </View>
              ) : null}
            </View>
            {themeOpen ? (
              <TemplateBrowser
                current={draftLayout}
                htmlFor={id => withScreenMargin(buildHtml(null, { layout: id, accentOverride: draftAccent }) ?? '')}
                nameFor={layoutName}
                labels={full.dashboard.settings.invoices.design}
                onSelect={id => { setDraftLayout(id); setThemeOpen(false); }}
                onClose={() => setThemeOpen(false)}
              />
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </RNModal>
      <PriceSyncSheet
        open={syncOpen}
        onClose={() => setSyncOpen(false)}
        supabase={supabase}
        sourceBusinessId={business.id}
        targets={syncTargets}
        links={links}
        onLinksChanged={loadLinks}
        businessName={nameOf}
      />
      {/* Price sheet PDF viewer (iOS) — X top-LEFT (Duo side strip), share on the right. */}
      <RNModal visible={!!previewPdf} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPreviewPdf(null)}>
        <View className="flex-1 bg-surface">
          <View className="flex-row items-center px-3 pt-3 pb-3 border-b border-border-soft">
            <Pressable onPress={() => setPreviewPdf(null)} hitSlop={12} className="p-2 rounded-lg active:bg-border-soft" accessibilityLabel={full.common.buttons.close}>
              <X size={22} color={c.ink} />
            </Pressable>
            <Text className="ml-1 flex-1 text-lg font-bold text-ink" numberOfLines={1}>{t.sheetTitle}</Text>
            <Pressable onPress={() => { if (previewPdf) void Sharing.shareAsync(previewPdf, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t.sheetTitle }); }}
              hitSlop={10} className="p-2 rounded-lg active:bg-border-soft" accessibilityLabel={t.printBtn}>
              <Share2 size={20} color={c.ink} />
            </Pressable>
          </View>
          {previewPdf ? (
            <WebView source={{ uri: previewPdf }} originWhitelist={['*']} allowFileAccess allowingReadAccessToURL={previewPdf}
              style={{ flex: 1, backgroundColor: c.surface }} />
          ) : null}
        </View>
      </RNModal>
    </SafeAreaView>
  );
}

const SHEET_LAYOUTS: PriceSheetLayout[] = ['invoice', ...INVOICE_PRESET_IDS];

/** Full-screen swipeable template browser (mirrors the invoice designer's):
 *  one real sheet per page, swipe to compare, tap to use. */
function TemplateBrowser({ current, htmlFor, nameFor, labels, onSelect, onClose }: {
  current: PriceSheetLayout;
  htmlFor: (id: PriceSheetLayout) => string;
  nameFor: (id: PriceSheetLayout) => string;
  labels: { themesTitle: string; useTheme: string; currentTheme: string };
  onSelect: (id: PriceSheetLayout) => void;
  onClose: () => void;
}) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  // Side insets keep the browser off the Duo's side status strip.
  const pageW = winW - insets.left - insets.right;
  const start = Math.max(0, SHEET_LAYOUTS.indexOf(current));
  const [idx, setIdx] = useState(start);
  const activeId = SHEET_LAYOUTS[idx] ?? current;
  const isCurrent = activeId === current;
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.surface, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
      <View className="flex-row items-center justify-between px-4 py-3.5 border-b border-border-soft bg-card">
        <Text className="text-[17px] font-bold text-ink">{labels.themesTitle}</Text>
        <Pressable onPress={onClose} hitSlop={8} className="active:opacity-60"><X size={22} color={c.muted} /></Pressable>
      </View>
      <FlatList
        data={SHEET_LAYOUTS}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={start}
        getItemLayout={(_, i) => ({ length: pageW, offset: pageW * i, index: i })}
        // Each page is its own WebView, which takes a moment to start. Keep two
        // pages either side mounted so a swipe usually lands on one already drawn.
        windowSize={5}
        initialNumToRender={1}
        keyExtractor={id => id}
        onMomentumScrollEnd={e => setIdx(Math.round(e.nativeEvent.contentOffset.x / pageW))}
        renderItem={({ item: id }) => (
          <View style={{ width: pageW, padding: 16, alignItems: 'center' }}>
            {/* A letter-size page that fits the height — the whole sheet, zoomed out. */}
            <View className="rounded-xl overflow-hidden border border-border-soft" style={{ height: '100%', aspectRatio: 8.5 / 11, maxWidth: '100%', backgroundColor: '#fff' }}>
              <WebView originWhitelist={['*']} source={{ html: htmlFor(id) }} scrollEnabled
                startInLoadingState
                renderLoading={() => (
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
                    <ActivityIndicator color={c.primary} />
                  </View>
                )} />
            </View>
          </View>
        )}
      />
      <View className="px-4 pt-4 gap-3 border-t border-border-soft bg-card" style={{ paddingBottom: Math.max(16, insets.bottom) }}>
        <View className="items-center">
          <Text className="text-base font-bold text-ink">{nameFor(activeId)}</Text>
          <Text className="text-xs text-faint mt-0.5">{idx + 1}/{SHEET_LAYOUTS.length}</Text>
        </View>
        <Pressable onPress={() => onSelect(activeId)} className="rounded-xl bg-primary py-3 flex-row items-center justify-center gap-2 active:opacity-80">
          {isCurrent ? <Check size={18} color="#fff" /> : null}
          <Text className="text-white font-semibold">{isCurrent ? labels.currentTheme : labels.useTheme}</Text>
        </Pressable>
      </View>
    </View>
  );
}
