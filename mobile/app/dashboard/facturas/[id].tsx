import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { InvoiceCommissionCard } from '@/components/InvoiceCommissionCard';
import { ZoomableView } from '@/components/ZoomableView';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { customEmail, fetchEmailTemplates } from '@amixos/shared/lib/emailTemplates';
import { pdfMargins } from '@/lib/pdfMargins';
import { WebView } from 'react-native-webview';
import { confirm as confirmDialog } from '@amixos/shared/ui/confirmBus';
import * as WebBrowser from 'expo-web-browser';
import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { trySendViaGmail } from '@amixos/shared/lib/gmailSend';
import { useDataChanged } from '@/lib/dataChanged';
import { usePullRefresh } from '@amixos/shared/ui/usePullRefresh';
import { Alert, Share, View, Text, Pressable, ScrollView, Modal as RNModal, Linking, TextInput, KeyboardAvoidingView, Keyboard, Platform, Image, useWindowDimensions, ActivityIndicator } from 'react-native';
import { haptics } from '@amixos/shared/lib/haptics';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { X, Camera, ImagePlus, ClipboardPaste, RotateCw, Check, Plus, Share2 } from 'lucide-react-native';
import { hasClipboardImage, readClipboardImageToFile } from '@/lib/clipboardPhoto';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { signedUrl } from '@amixos/shared/lib/storageUrls';
import { INVOICE_PAYMENT_BUCKET, paymentPhotoPath } from '@amixos/shared/lib/invoicePayments';
import { autonameEnabled, buildAutonameProposals, fetchBuildSheetReads, applyAutonameRenames, type AutonameJob, type AutonameProposal } from '@amixos/shared/lib/autoname';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { markSectionVisitor } from '@/lib/sectionEntry';
import { StackActions, useRoute } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { createSupabaseClient } from '@/lib/supabase';
import { useMarkEntityNotificationsRead } from '@amixos/shared/lib/notifications';
import { WEB_APP_URL } from '@/lib/webUrl';
import { useApp } from '@/lib/AppContext';
import { swrRead, swrWrite } from '@amixos/shared/lib/swrCache';
import { useLang } from '@/lib/i18n/LangProvider';
import { memberNameMap } from '@amixos/shared/lib/memberNames';
import { useThemeColors } from '@/lib/ThemeProvider';
import { localizeTemplates } from '@amixos/shared/lib/fieldTemplates';
import { secureShareToken } from '@amixos/shared/lib/shareToken';
import { useConfirmSheet } from '@/lib/useConfirmSheet';
import {
  InvoiceDetailScreen,
  type InvoiceDetail,
  type InvoicePaymentRow,
} from '@amixos/shared/screens/dashboard/InvoiceDetailScreen';
import { DatePicker } from '@amixos/shared/ui';
import type { InvoiceLang } from '@amixos/shared';
import { logAudit } from '@amixos/shared/lib/audit';
import { renderInvoiceEmail } from '@amixos/shared/lib/invoiceEmail';
import { sortInvoiceLinesByDate, unpricedLineCount, detectLineSortDirection, setLineItemExcluded, removeJobFromInvoice, moveJobToInvoice, addJobsToInvoice, rebuildInvoiceLineItems, addManualLineItem, removeLineItemAt, updateLineItemAt, linkLineToJob, autopriceInvoice, AUTOPRICE_SKIP, normStateCode, type AutopriceAmbiguous, type InvoiceLineItem } from '@amixos/shared/lib/invoicing';
import { addonChoices, currentAddonIds, toggledRate, toggleInlineFlat, foldedFlat, addonSave } from '@amixos/shared/lib/lineAddons';
import { applicableRate, priceItemLabel, rowToPriceSheetItem, groupPriceItemsByCategory, type PriceSheetItem, type PriceSheetRow } from '@amixos/shared/lib/priceSheet';
import { fetchClientOwnEmails, resolveClientRecipients, joinRecipients } from '@amixos/shared/lib/clientRecipients';
import { offerIssueDateToday } from '@amixos/shared/lib/invoiceIssueDate';
import { JobPreviewSheet } from '@amixos/shared/screens/dashboard/JobPreviewSheet';
import { InvoiceRemindersCard } from '@amixos/shared/screens/dashboard/InvoiceRemindersCard';
import { addInvoiceReminder } from '@amixos/shared/lib/invoiceReminders';
import { formatDateLong, formatMoneyInput, padMoney, formatNumberGrouped, todayLocalISO } from '@amixos/shared/lib/format';
import { can } from '@amixos/shared/lib/permissions';
import { activeBillThrough, billThroughTargets } from '@amixos/shared/lib/invoiceBillThrough';
import { resolveLineDescriptions } from '@amixos/shared/lib/invoiceTemplate';
import { useAuthStore } from '@/lib/auth/store';
import { BillThroughSheet } from '@/components/BillThroughSheet';
import {
  resolveConfig,
  buildInvoiceViewModel,
  buildInvoiceHtml,
  type InvoiceBranding,
} from '@amixos/shared/lib/invoiceTemplate';
import { SHEET_BACKDROP } from '@amixos/shared/ui/sheetBackdrop';
import { useSectionBase } from '@/lib/sectionNav';
import { LinkExistingSheet } from '@/components/LinkExistingSheet';
import { useSheetSides } from '@amixos/shared/ui/useSheetSides';

// Check first — the default and most common method for these businesses.
const PAY_METHODS = ['check', 'cash', 'card', 'transfer', 'zelle', 'cashapp', 'venmo', 'paypal', 'moneyOrder', 'other'] as const;
const DEFAULT_PAY_METHOD = 'check';
type PayMethodKey = (typeof PAY_METHODS)[number];

const genToken = () => secureShareToken();

// Render the invoice HTML to a PDF whose file name is the invoice number
// (e.g. INV-258643.pdf), so the shared / emailed attachment isn't the random
// temp name expo-print assigns. Falls back to the temp uri if the copy fails.
async function renderInvoicePdf(html: string, invoiceNumber: string): Promise<string> {
  const { uri } = await Print.printToFileAsync({ html, ...pdfMargins(14) });
  const safe = (invoiceNumber || 'invoice').replace(/[^\w.-]+/g, '_');
  const dest = `${FileSystem.cacheDirectory}${safe}.pdf`;
  try {
    await FileSystem.deleteAsync(dest, { idempotent: true });
    await FileSystem.copyAsync({ from: uri, to: dest });
    return dest;
  } catch {
    return uri;
  }
}

interface RawClient {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  email_office: string | null;
  email_home: string | null;
  phone_cell: string | null;
  company: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
}
interface RawInvoice {
  id: string;
  invoice_number: string;
  status: string;
  issue_date: string;
  due_date: string | null;
  line_items: { description: string; qty: number; rate: number }[];
  subtotal_amount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  notes: string | null;
  language: InvoiceLang;
  created_at: string;
  updated_at: string | null;
  custom_fields: Record<string, string> | null;
  clients: RawClient | null;
  invoice_clients: { clients: RawClient }[];
}

interface InvoiceFieldTemplate {
  field_key: string;
  field_label: string;
  field_type: 'text' | 'number' | 'date' | 'boolean' | 'select';
}

export default function FacturaDetailRoute() {
  return <InvoiceDetailPane />;
}

/**
 * The invoice detail. As a route it reads its id from the URL; in the split
 * view (wide screens) the invoices list renders it beside itself with
 * `embeddedId`, and back / delete hand control back via `onClose`.
 */
export function InvoiceDetailPane({ embeddedId, onClose, onChanged, onEdit: onEditInPane }: {
  embeddedId?: string; onClose?: () => void; onChanged?: () => void; onEdit?: () => void;
} = {}) {
  const sheetSides = useSheetSides();
  const routeParams = useLocalSearchParams<{ id: string; from?: string; jobId?: string; clientId?: string }>();
  const embedded = !!embeddedId;
  // Origin params (?from=…) belong to the route; an embedded detail has none.
  const params = embedded ? { id: embeddedId } as typeof routeParams : routeParams;
  const id = String(params.id);
  // Seeing the invoice clears its unread alerts, however you got here.
  useMarkEntityNotificationsRead(createSupabaseClient(), 'invoice', id);
  const router = useRouter();
  // Section links stay in whichever stack this screen is in (its tab, or
  // the Más stack when opened from the Más menu) — lib/sectionNav.
  const sectionBase = useSectionBase('facturas');
  // ?from=job&jobId=… or ?from=client&clientId=… → back returns to that
  // job/client (not the invoice list). We navigate explicitly because
  // facturas/[id] and trabajos/[id] share the same Tabs navigator, where
  // back() can land on the wrong tab.
  // Set while goBack / the blur pop is leaving, so the beforeRemove reroute
  // below doesn't run on our own exits.
  const leavingRef = useRef(false);
  const goBack = () => {
    leavingRef.current = true;
    if (embedded) {
      onClose?.();
    } else if (params.from === 'job' && params.jobId) {
      router.replace(`/dashboard/trabajos/${params.jobId}` as never);
    } else if (params.from === 'client' && params.clientId) {
      router.replace(`/dashboard/clientes/${params.clientId}` as never);
    } else if (params.from === 'home') {
      // Created from the dashboard's "New invoice" quick action.
      router.replace('/dashboard' as never);
    } else if (params.from === 'notifications') {
      router.replace('/dashboard/notificaciones' as never);
    } else if (router.canGoBack()) {
      // Pop back to the existing list screen (each section is its own Stack)
      // so the list keeps its scroll position and loaded data — replace()
      // would build a fresh list from scratch, resetting both.
      router.back();
    } else {
      router.replace(`${sectionBase}` as never);
    }
  };

  // After deleting: clear the split pane, or leave the gone invoice's route.
  const leaveAfterDelete = () => {
    if (embedded) onClose?.();
    else router.replace(`${sectionBase}` as never);
  };

  // An invoice opened from a job or a client is a visitor in the Facturas
  // stack — pushed by path, not reached through the invoices list. Clear the
  // origin and pop it on blur so those don't stack up (mirrors the job and
  // client detail screens; the dock drops visitors on section entry too).
  const navigation = useNavigation();
  const routeKey = useRoute().key;
  useEffect(() => {
    if (!params.from) return undefined;
    return navigation.addListener('blur', () => {
      const st = navigation.getState();
      const top = st?.routes?.[st.index ?? 0];
      if (top?.key !== routeKey) return;
      // Origin params stay put — the dock needs ?from to recognise a visitor
      // if this pop doesn't land. Never pop the navigator's last route.
      if ((st?.index ?? 0) > 0) {
        leavingRef.current = true;
        navigation.dispatch(StackActions.pop());
      }
    });
  }, [params.from, navigation, routeKey]);
  // The back ARROW calls goBack, but the iOS swipe-back gesture and Android's
  // back button pop the stack directly — landing on the invoice list under
  // this visitor instead of where it came from. Route those through goBack.
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  useEffect(() => {
    if (!params.from) return undefined;
    return navigation.addListener('beforeRemove', (e) => {
      if (leavingRef.current) return;
      const type = e.data.action.type;
      if (type !== 'GO_BACK' && type !== 'POP') return;
      // beforeRemove IS preventable; the untyped useNavigation() just doesn't say so.
      (e as unknown as { preventDefault: () => void }).preventDefault();
      goBackRef.current();
    });
  }, [params.from, navigation]);

  const supabase = createSupabaseClient();
  const { business, currentRole, businesses, setActiveBusiness } = useApp();
  const rolesByBusiness = useAuthStore((s) => s.roles);
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const tInv = full.dashboard.invoices;
  const tc = full.common;
  const { confirm, confirmSheet } = useConfirmSheet();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  // Split view: tell the list beside us when what its row shows changed
  // (status, number, due date, total) so it refreshes. Skips the first load.
  const listSig = invoice ? `${invoice.status}|${invoice.invoiceNumber}|${invoice.dueDate}|${invoice.totalAmount}` : null;
  const lastSig = useRef<string | null>(null);
  useEffect(() => {
    if (!listSig) return;
    if (lastSig.current && lastSig.current !== listSig) onChanged?.();
    lastSig.current = listSig;
  }, [listSig, onChanged]);
  // user_id → display name, for the "created by / edited by" lines
  // (migration 150 stamps created_by/updated_by at the DB level).
  const [nameById, setNameById] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!business) return;
    void memberNameMap(supabase, business.id).then(setNameById);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);
  const [shareToken, setShareToken] = useState<string | null>(null);
  // Local PDF shown by "View invoice" (iOS full-screen viewer).
  const [pdfPreview, setPdfPreview] = useState<string | null>(null);
  const [invoiceConfigRaw, setInvoiceConfigRaw] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  // ── Jobs attached to this invoice (Phase 2 management) ──────────────
  const tj = full.dashboard.jobs;
  const jobsT = tInv.jobsSection;
  const itemTypeLabels = {
    labor: tj.new.itemTypeLabor,
    material: tj.new.itemTypeMaterial,
    equipment: tj.new.itemTypeEquipment,
    other: tj.new.itemTypeOther,
  };
  const [attachedJobs, setAttachedJobs] = useState<{ id: string; title: string; job_state?: string | null; scheduled_date?: string | null }[]>([]);
  const [invClientId, setInvClientId] = useState<string | null>(null);
  const [priceItems, setPriceItems] = useState<PriceSheetItem[]>([]);
  const [clientState, setClientState] = useState<string | null>(null);
  // Read-only "prices for this client" sheet (tier + state resolved rates).
  const [pricesOpen, setPricesOpen] = useState(false);
  // "Bill through another company" sheet (migration 240).
  const [billThroughOpen, setBillThroughOpen] = useState(false);
  const [linkExistingOpen, setLinkExistingOpen] = useState(false);
  const [showInvVerify, setShowInvVerify] = useState(false);
  const [previewJobId, setPreviewJobId] = useState<string | null>(null);
  const [jobBusy, setJobBusy] = useState(false);
  const [moveJobId, setMoveJobId] = useState<string | null>(null);
  const [moveTargets, setMoveTargets] = useState<{ id: string; invoice_number: string }[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [addCandidates, setAddCandidates] = useState<{ id: string; title: string; externalRef: string | null; scheduled_date: string | null; client_id: string | null; clientName: string }[]>([]);
  const [addSearch, setAddSearch] = useState('');
  // When set, the job picker links this line index to a job (vs adding lines).
  const [linkIndex, setLinkIndex] = useState<number | null>(null);
  const [addPicked, setAddPicked] = useState<Set<string>>(new Set());
  const [manualDesc, setManualDesc] = useState('');
  const [manualQty, setManualQty] = useState('1');
  const [manualRate, setManualRate] = useState('');
  // Optional "date performed" for manual lines (YYYY-MM-DD).
  const [manualDate, setManualDate] = useState('');

  // Amount input filter: digits + decimals + one optional leading minus, so a
  // manual line can be a deduction (e.g. "-500" to reduce the total).
  const cleanAmount = (v: string) => v.replace(/[^0-9.-]/g, '').replace(/(?!^)-/g, '');
  // The numeric keyboard has no minus key, so a ± button flips the sign.
  const toggleSign = (v: string) => (v.startsWith('-') ? v.slice(1) : v ? `-${v}` : '-');

  // Edit-a-manual-line state.
  const [editOpen, setEditOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editDesc, setEditDesc] = useState('');
  const [editQty, setEditQty] = useState('1');
  const [editRate, setEditRate] = useState('');
  const [editDate, setEditDate] = useState('');
  // Only MANUAL lines carry their own date — a linked job's date belongs to
  // the job (shown read-only on the line, edited on the job itself).
  const [editIsManual, setEditIsManual] = useState(false);
  // Add-on toggles (price-sheet add-ons) for the line being edited.
  const [editAddonIds, setEditAddonIds] = useState<string[]>([]);
  // "1,299 × $3.25" behind a line billed 1 × total (a fee folded into it).
  const [editBasis, setEditBasis] = useState<{ qty: number; rate: number } | null>(null);

  const editManual = (index: number) => {
    const li = invoice?.lineItems[index];
    if (!li) return;
    setEditIndex(index);
    setEditDesc(li.description ?? '');
    setEditQty(String(li.qty ?? 1));
    setEditRate(li.rate != null ? padMoney(String(li.rate)) : '');
    setEditDate(li.service_date ?? '');
    setEditIsManual(!li.job_id);
    const lines = invoice.lineItems as InvoiceLineItem[];
    setEditAddonIds(currentAddonIds(lines, index, addonChoices(priceItems, lines[index])));
    setEditBasis(lines[index].priceBasis ?? null);
    setEditOpen(true);
  };

  // Rates for the add-ons follow the job's state (else the client's) and the
  // client's own prices — the same context autoprice uses.
  const editLine = editIndex !== null ? (invoice?.lineItems[editIndex] as InvoiceLineItem | undefined) : undefined;
  const editChoices = addonChoices(priceItems, editLine);
  const editCtx = {
    state: normStateCode(attachedJobs.find(j => j.id === editLine?.job_id)?.job_state) ?? normStateCode(clientState),
    clientId: invClientId,
  };
  const toggleEditAddon = (a: PriceSheetItem) => {
    const on = !editAddonIds.includes(a.id);
    setEditAddonIds(ids => (on ? [...ids, a.id] : ids.filter(x => x !== a.id)));
    if (a.pricingMode !== 'flat') setEditRate(r => padMoney(toggledRate(r, a, on, editCtx)));
    else if (foldedFlat(a, editLine)) {
      // Fee inside the line's price: re-bundle / unbundle like autoprice does.
      const otherOn = editChoices.some(o => o.id !== a.id && foldedFlat(o, editLine) && editAddonIds.includes(o.id));
      const next = toggleInlineFlat({ qty: parseFloat(editQty) || 1, rate: parseFloat(editRate) || 0, basis: editBasis }, a, on, editCtx, otherOn);
      setEditQty(String(next.qty));
      setEditRate(padMoney(String(next.rate)));
      setEditBasis(next.basis);
    }
  };

  const doEditSave = async () => {
    if (editIndex === null) return;
    const desc = editDesc.trim();
    if (!desc) return;
    setJobBusy(true);
    await updateLineItemAt(supabase, {
      invoiceId: id,
      index: editIndex,
      description: desc,
      qty: parseFloat(editQty) || 1,
      rate: parseFloat(editRate) || 0,
      serviceDate: editIsManual ? (editDate || null) : undefined,
      // Keep the bundle basis unless the user re-typed qty/price by hand.
      priceBasis: editBasis && (parseFloat(editQty) || 1) === 1 ? editBasis : null,
      ...(editChoices.length ? addonSave(editChoices, editAddonIds, editCtx, editLine) : {}),
    });
    setEditOpen(false);
    setEditIndex(null);
    await reloadInvoice();
    setJobBusy(false);
  };

  const removeManual = (index: number) => {
    confirm({
      title: jobsT.removeItemConfirm,
      confirmText: jobsT.removeBtn,
      destructive: true,
      onConfirm: () => void (async () => {
        setJobBusy(true);
        await removeLineItemAt(supabase, { invoiceId: id, index });
        await reloadInvoice();
        setJobBusy(false);
      })(),
    });
  };

  const loadJobs = useCallback(async () => {
    const { data } = await supabase.from('jobs').select('id, title, job_state, scheduled_date').eq('invoice_id', id).order('created_at');
    setAttachedJobs((data ?? []) as { id: string; title: string }[]);
  }, [id, supabase]);

  const fetchInvoiceRow = async () => {
    const { data } = await supabase
      .from('invoices')
      .select('id, status, line_items, tax_rate, discount, invoice_number, client_id')
      .eq('id', id)
      .single();
    return data as { id: string; status: string; line_items: unknown; tax_rate: number; discount: number; invoice_number: string; client_id: string | null } | null;
  };


  // Autoname (gated pilot): read build sheets in the job photos (AI,
  // server-side) + the text rules, then show old → new names in a sheet;
  // nothing is renamed until the user applies.
  const [autoProps, setAutoProps] = useState<AutonameProposal[] | null>(null);
  const [autoPick, setAutoPick] = useState<Set<string>>(new Set());
  const [autoReading, setAutoReading] = useState(false);
  const autoSides = useSheetSides();
  const runAutoname = async () => {
    if (!invoice || !business) return;
    setJobBusy(true);
    setAutoReading(true);
    try {
      const jobIds = Array.from(new Set(invoice.lineItems.map((li) => li.job_id).filter((x): x is string => !!x)));
      const [{ data }, sheets] = await Promise.all([
        jobIds.length ? supabase.from('jobs').select('id, title, description, custom_fields').in('id', jobIds) : Promise.resolve({ data: [] }),
        fetchBuildSheetReads(getApiBaseUrl(), await getJwt(), business.id, jobIds),
      ]);
      const proposals = buildAutonameProposals((data ?? []) as AutonameJob[], sheets.reads);
      if (sheets.consent) Alert.alert('', tInv.autonameConsent);
      if (proposals.length === 0) { if (!sheets.consent) Alert.alert('', tInv.autonameNone); return; }
      setAutoPick(new Set(proposals.map((p) => p.jobId)));
      // Delay past the more-actions sheet's dismissal — iOS won't present a modal over one animating out.
      setTimeout(() => setAutoProps(proposals), 350);
    } finally {
      setAutoReading(false);
      setJobBusy(false);
    }
  };
  const applyAutoname = async () => {
    if (!autoProps || !business || !invoice) return;
    const renames = new Map(autoProps.filter((p) => autoPick.has(p.jobId)).map((p) => [p.jobId, p.to] as const));
    setAutoProps(null);
    if (renames.size === 0) return;
    setJobBusy(true);
    try {
      await applyAutonameRenames(supabase, id, renames);
      void logAudit(supabase, business.id, 'invoice.autoname', 'invoice', id, { invoice_number: invoice.invoiceNumber, renamed: renames.size });
      await reloadInvoice();
      Alert.alert('', tInv.autonameDone.replace('{{count}}', String(renames.size)));
    } finally {
      setJobBusy(false);
    }
  };

  // Eye toggle: temporarily exclude a line — totals + the printed document
  // omit it until re-enabled (e.g. hold back a subcontractor offset line).
  const toggleLineExcluded = async (index: number, excluded: boolean) => {
    setJobBusy(true);
    await setLineItemExcluded(supabase, { invoiceId: id, index, excluded });
    await reloadInvoice();
    setJobBusy(false);
  };

  // Reorder stored lines by date — the printed document follows. First press
  // sorts newest-first; pressing again flips the direction.
  //
  // The direction is READ BACK from the stored order rather than kept in local
  // state, so it survives a reload (local state reset to null, and the button
  // went back to sorting newest-first no matter what order was on screen).
  const jobDateMap = useMemo(
    () => new Map(attachedJobs.filter(j => j.scheduled_date).map(j => [j.id, j.scheduled_date as string])),
    [attachedJobs],
  );
  const sortLinesDir = useMemo(
    () => (invoice ? detectLineSortDirection(invoice.lineItems, jobDateMap) : null),
    [invoice, jobDateMap],
  );
  const sortLines = async () => {
    const dir = sortLinesDir === 'desc' ? 'asc' : 'desc';
    setJobBusy(true);
    await sortInvoiceLinesByDate(supabase, { invoiceId: id, direction: dir });
    await reloadInvoice();
    setJobBusy(false);
  };

  const reloadInvoice = useCallback(async () => {
    const { data } = await supabase.from('invoices')
      .select('*, clients(id, first_name, last_name, email, email_office, email_home, phone_cell, company, address, city, state, zip_code), invoice_clients(clients(id, first_name, last_name, email, email_office, email_home, phone_cell, company, address, city, state, zip_code))')
      .eq('id', id).single();
    if (data) setInvoice(mapInvoice(data as unknown as RawInvoice, []));
    await loadJobs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, supabase, loadJobs]);
  // Ami changed something (e.g. edited this invoice's lines) — reload it.
  useDataChanged(() => { void reloadInvoice(); void loadPayments(); });
  // loadPayments is declared further down; it's only called on pull, after render.
  const pull = usePullRefresh(() => Promise.all([reloadInvoice(), loadPayments()]));

  // Autoprice data + handler (parity with web).
  useEffect(() => {
    if (!business) return;
    void supabase.from('price_sheet_items')
      .select('id, name, category, pricing_mode, unit_label, rate, state_rates, client_rates, match_terms, is_addon, addon_inline, sort_order, active')
      .eq('business_id', business.id).eq('active', true)
      .then(({ data }: { data: PriceSheetRow[] | null }) => setPriceItems((data ?? []).map(rowToPriceSheetItem)));
  }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!invClientId) { setClientState(null); return; }
    void supabase.from('clients').select('state').eq('id', invClientId).single()
      .then(({ data }: { data: { state: string | null } | null }) => setClientState(data?.state ?? null));
  }, [invClientId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Walk the tied lines one at a time (a native picker per line), collecting the
  // chosen price-item ids, then re-run autoprice with those picks.
  const promptAmbiguous = (list: AutopriceAmbiguous[], collected: Record<number, string>) => {
    if (!list.length) { void runAutoprice(collected); return; }
    const [head, ...rest] = list;
    Alert.alert(
      full.dashboard.jobs.detail.autopricePickTitle,
      `${head.description}\n\n${full.dashboard.jobs.detail.autopricePickSubtitle}`,
      [
        ...head.options.map(o => ({ text: o.name, onPress: () => promptAmbiguous(rest, { ...collected, [head.index]: o.id }) })),
        // "Leave unpriced" — so one line you can't decide on doesn't block
        // pricing the whole invoice (Cancel throws the entire run away).
        {
          text: full.dashboard.jobs.detail.autopricePickSkip,
          onPress: () => promptAmbiguous(rest, { ...collected, [head.index]: AUTOPRICE_SKIP }),
        },
        { text: full.common.buttons.cancel, style: 'cancel' as const },
      ],
    );
  };
  // Reset every line to unpriced ($0) so Autoprice can re-run clean — e.g. after
  // adding a state-specific price.
  const clearPrices = () => {
    confirm({
      title: jobsT.clearPricesConfirm,
      confirmText: jobsT.clearPricesBtn,
      destructive: true,
      onConfirm: () => void (async () => {
        await rebuildInvoiceLineItems(supabase, { invoiceId: id, itemTypeLabels, hideItemTypes: business?.job_item_types_enabled === false, qtyField: business?.invoice_qty_field, force: true });
        await reloadInvoice();
      })(),
    });
  };

  const runAutoprice = async (picks?: Record<number, string>) => {
    if (!priceItems.length) return;
    const res = await autopriceInvoice(supabase, { invoiceId: id, items: priceItems, clientId: invClientId, qtyField: business?.invoice_qty_field, picks });
    if (res.matched) { setShowInvVerify(true); await reloadInvoice(); }
    if (res.ambiguous.length) { promptAmbiguous(res.ambiguous, picks ?? {}); return; }
    if (res.matched) return;
    // Everything ambiguous was deliberately skipped — nothing to report.
    if (res.skipped > 0) return;
    if (res.alreadyPriced > 0) Alert.alert('', full.dashboard.jobs.detail.autopriceAlreadyPriced);
    // Show the exact text we searched so the user sees which word to add a term for.
    else Alert.alert('', `${full.dashboard.jobs.detail.autopriceNoMatch}\n\n(${priceItems.length} price items loaded)${res.unmatched.length ? `\n${res.unmatched.map(u => `• ${u}`).join('\n')}` : ''}`);
  };

  const removeJob = (jobId: string) => {
    void (async () => {
      const inv = await fetchInvoiceRow();
      if (!inv) return;
      const sentOrPaid = ['sent', 'paid', 'overdue'].includes(inv.status);
      confirm({
        title: sentOrPaid ? tj.detail.unInvoiceSentWarning : tj.detail.unInvoiceConfirm,
        confirmText: jobsT.removeBtn,
        destructive: true,
        onConfirm: () => void (async () => {
          setJobBusy(true);
          const { remaining } = await removeJobFromInvoice(supabase, {
            jobId,
            invoice: { id: inv.id, line_items: inv.line_items as never, tax_rate: inv.tax_rate, discount: inv.discount },
          });
          setJobBusy(false);
          if (remaining === 0) {
            confirm({
              title: tj.detail.unInvoiceDeleteEmpty.replace('{{number}}', inv.invoice_number),
              confirmText: tc.buttons.delete,
              destructive: true,
              onConfirm: () => void (async () => { await supabase.from('invoices').delete().eq('id', inv.id); leaveAfterDelete(); })(),
              onCancel: () => void reloadInvoice(),
            });
            return;
          }
          await reloadInvoice();
        })(),
      });
    })();
  };

  const openMove = async (jobId: string) => {
    const { data } = await supabase
      .from('invoices').select('id, invoice_number')
      .eq('business_id', business!.id).eq('status', 'draft').eq('client_id', invClientId).neq('id', id);
    setMoveTargets((data ?? []) as { id: string; invoice_number: string }[]);
    setMoveJobId(jobId);
  };

  const doMove = async (targetId: string) => {
    if (!moveJobId) return;
    setJobBusy(true);
    const from = await fetchInvoiceRow();
    const { data: to } = await supabase.from('invoices').select('id, line_items, tax_rate, discount').eq('id', targetId).single();
    if (from && to) {
      const t2 = to as { id: string; line_items: unknown; tax_rate: number; discount: number };
      await moveJobToInvoice(supabase, {
        jobId: moveJobId,
        from: { id: from.id, line_items: from.line_items as never, tax_rate: from.tax_rate, discount: from.discount },
        to: { id: t2.id, line_items: t2.line_items as never, tax_rate: t2.tax_rate, discount: t2.discount },
      });
    }
    setMoveJobId(null);
    await reloadInvoice();
    setJobBusy(false);
  };

  // Addable jobs (completed + not yet invoiced). No search → this client only;
  // searching spans ALL clients by title, sorted same-client first. Capped 50.
  const loadAddCandidates = async (term: string) => {
    let q = supabase
      .from('jobs').select('id, title, external_ref, scheduled_date, client_id, clients(first_name, last_name, company)')
      .eq('business_id', business!.id).eq('status', 'completed').is('invoice_id', null);
    const t = term.trim();
    if (t) {
      // Match the job title OR the imported Project ID (external_ref).
      const safe = t.replace(/[,()*]/g, ' ').trim();
      q = q.or(`title.ilike.*${safe}*,external_ref.ilike.*${safe}*`);
    } else if (invClientId) q = q.eq('client_id', invClientId);
    const { data } = await q.order('scheduled_date', { ascending: false }).limit(50);
    // Supabase types the embedded relation as an array on mobile — normalize.
    const rows = ((data ?? []) as any[]).map(j => {
      const cl = Array.isArray(j.clients) ? j.clients[0] : j.clients;
      return {
        id: j.id as string,
        title: j.title as string,
        externalRef: (j.external_ref ?? null) as string | null,
        scheduled_date: (j.scheduled_date ?? null) as string | null,
        client_id: (j.client_id ?? null) as string | null,
        clientName: (cl?.company || `${cl?.first_name ?? ''} ${cl?.last_name ?? ''}`.trim()) || '',
      };
    });
    rows.sort((a, b) => (a.client_id === invClientId ? 0 : 1) - (b.client_id === invClientId ? 0 : 1));
    setAddCandidates(rows);
  };

  const openAdd = async () => {
    setLinkIndex(null);
    setAddSearch('');
    await loadAddCandidates('');
    setAddPicked(new Set());
    setAddOpen(true);
  };

  // Link an imported/manual line (by index) to an existing job.
  const openLink = async (index: number) => {
    setLinkIndex(index);
    setAddSearch('');
    await loadAddCandidates('');
    setAddPicked(new Set());
    setAddOpen(true);
  };

  const closeAdd = () => { setAddOpen(false); setLinkIndex(null); setManualDate(''); };

  useEffect(() => {
    if (!addOpen) return;
    const h = setTimeout(() => { void loadAddCandidates(addSearch); }, 250);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addSearch, addOpen]);

  // Lines the Add button will create: picked jobs + the custom item if typed.
  const addCount = addPicked.size + (manualDesc.trim() ? 1 : 0);
  const doAdd = async () => {
    // Link mode: associate the chosen job with the target line, don't add lines.
    if (linkIndex !== null) {
      const jobId = Array.from(addPicked)[0];
      if (!jobId) { closeAdd(); return; }
      setJobBusy(true);
      await linkLineToJob(supabase, { invoiceId: id, index: linkIndex, jobId });
      closeAdd();
      await reloadInvoice();
      setJobBusy(false);
      return;
    }
    const desc = manualDesc.trim();
    const rate = parseFloat(manualRate) || 0;
    const hasManual = !!desc && rate !== 0;
    if (!hasManual && addPicked.size === 0) { setAddOpen(false); return; }
    setJobBusy(true);
    // Manual line first, so the subsequent job fetch already includes it.
    if (hasManual) {
      await addManualLineItem(supabase, { invoiceId: id, description: desc, qty: parseFloat(manualQty) || 1, rate, serviceDate: manualDate || null });
    }
    if (addPicked.size > 0) {
      const inv = await fetchInvoiceRow();
      if (inv) {
        await addJobsToInvoice(supabase, {
          invoice: { id: inv.id, client_id: inv.client_id, line_items: inv.line_items as never, tax_rate: inv.tax_rate, discount: inv.discount },
          jobIds: Array.from(addPicked),
          itemTypeLabels,
          hideItemTypes: business?.job_item_types_enabled === false,
          qtyField: business?.invoice_qty_field,
        });
      }
    }
    setManualDesc(''); setManualQty('1'); setManualRate('');
    setAddOpen(false);
    await reloadInvoice();
    setJobBusy(false);
  };
  const [updating, setUpdating] = useState(false);

  // Payment ledger (invoice_payments): "Mark paid" opens a bottom sheet
  // recording amount + method + date; partial amounts keep status 'sent'.
  const [payments, setPayments] = useState<InvoicePaymentRow[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethodKey, setPayMethodKey] = useState<PayMethodKey>(DEFAULT_PAY_METHOD);
  const [payMethodOther, setPayMethodOther] = useState('');
  const [payDate, setPayDate] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  // Set → the payment sheet edits this row instead of inserting a new one.
  const [payEditId, setPayEditId] = useState<string | null>(null);
  // Optional payment photo (e.g. a check picture). `payPhotoUri` = a newly
  // picked local image (pending upload); `payPhotoPath` = the stored path when
  // editing a payment that already has one. Viewer holds the tapped photo url.
  // Best-effort Storage cleanup. SQL triggers can no longer delete storage
  // objects (storage.protect_delete), so every point where a payment photo
  // loses its last reference removes the file via the Storage API instead.
  const removePaymentPhotos = (paths: Array<string | null | undefined>) => {
    const clean = paths.filter((p): p is string => !!p);
    if (clean.length) void supabase.storage.from(INVOICE_PAYMENT_BUCKET).remove(clean).then(() => {}, () => {});
  };

  const [payPhotoUri, setPayPhotoUri] = useState<string | null>(null);
  // Camera/library chooser — an in-modal overlay (iOS won't present a second
  // RNModal over the payment sheet).
  const [payPhotoChooserOpen, setPayPhotoChooserOpen] = useState(false);
  const [payPhotoPath, setPayPhotoPath] = useState<string | null>(null);
  const [payPhotoExistingUrl, setPayPhotoExistingUrl] = useState<string | null>(null);
  // True once the user removes an existing photo — lets submit write photo_path:
  // null. Otherwise we OMIT photo_path entirely so payments still record on DBs
  // where migration 174 (the photo column) hasn't been run yet.
  const [payPhotoRemoved, setPayPhotoRemoved] = useState(false);
  // Full-screen payment-photo viewer: id + rotation ride along so the rotate
  // button can persist (invoice_payments.photo_rotation, migration 190).
  const [viewPhoto, setViewPhoto] = useState<{ id: string; url: string; rotation: number } | null>(null);
  // Full-screen viewport for the photo viewer. Leaves room for the action bar
  // at the bottom so the buttons never sit on top of the image.
  // useWindowDimensions (not Dimensions.get) so it follows iPad rotation.
  const { width: photoScreenW, height: photoScreenH } = useWindowDimensions();
  // Stop at the side safe areas (iPhone Duo's side strip).
  const photoViewW = photoScreenW - insets.left - insets.right;
  const photoViewH = photoScreenH - insets.top - insets.bottom - 120;
  const rotateViewPhoto = async () => {
    if (!viewPhoto) return;
    const next = (viewPhoto.rotation + 90) % 360;
    setViewPhoto({ ...viewPhoto, rotation: next });
    setPayments((prev) => prev.map((p) => (p.id === viewPhoto.id ? { ...p, photoRotation: next } : p)));
    await supabase.from('invoice_payments').update({ photo_rotation: next }).eq('id', viewPhoto.id);
  };

  const loadPayments = async () => {
    const { data } = await supabase
      .from('invoice_payments')
      .select('id, amount, method, paid_on, photo_path, photo_rotation')
      .eq('invoice_id', id)
      .order('paid_on')
      .order('created_at');
    const rows = (data ?? []) as { id: string; amount: number; method: string | null; paid_on: string; photo_path: string | null; photo_rotation: number | null }[];
    // Sign each photo path for display (short-lived URLs).
    const signed = await Promise.all(
      rows.map(r => (r.photo_path ? signedUrl(supabase, r.photo_path).catch(() => null) : Promise.resolve(null))),
    );
    setPayments(rows.map((r, i) => ({ id: r.id, amount: r.amount, method: r.method, paidOn: r.paid_on, photoPath: r.photo_path, photoUrl: signed[i], photoRotation: r.photo_rotation ?? 0 })));
  };

  const pickPaymentPhoto = async (source: 'camera' | 'library') => {
    setPayPhotoChooserOpen(false);
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const r =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.6 });
    if (!r.canceled && r.assets[0]) setPayPhotoUri(r.assets[0].uri);
  };

  /** Paste a check photo someone texted you — skips the save-to-gallery step.
   *  The clipboard image is written to a durable file, so it looks exactly
   *  like a picked asset to the submit path. */
  const pastePaymentPhoto = async () => {
    setPayPhotoChooserOpen(false);
    const uri = await readClipboardImageToFile();
    if (uri) setPayPhotoUri(uri);
  };

  // Probed when the chooser opens — the Paste row only appears when the
  // clipboard actually holds an image, so it never sits there dead.
  const [payCanPaste, setPayCanPaste] = useState(false);
  const openPayPhotoChooser = () => {
    setPayCanPaste(false);
    setPayPhotoChooserOpen(true);
    void hasClipboardImage().then(setPayCanPaste);
  };

  const openRecordPayment = () => {
    if (!invoice) return;
    const paid = payments.reduce((sum, p) => sum + p.amount, 0);
    const remaining = Math.max(0, invoice.totalAmount - paid);
    setPayEditId(null);
    setPayAmount(remaining > 0 ? String(Math.round(remaining * 100) / 100) : '');
    setPayMethodKey(DEFAULT_PAY_METHOD);
    setPayMethodOther('');
    setPayDate(todayLocalISO());
    setPayPhotoUri(null);
    setPayPhotoPath(null);
    setPayPhotoExistingUrl(null);
    setPayPhotoRemoved(false);
    setPayPhotoChooserOpen(false);
    setPayOpen(true);
  };

  const openEditPayment = (p: InvoicePaymentRow) => {
    const key = PAY_METHODS.find(k => tInv.payments.methods[k] === p.method);
    setPayEditId(p.id);
    setPayAmount(String(p.amount));
    setPayMethodKey(key ?? (p.method ? 'other' : DEFAULT_PAY_METHOD));
    setPayMethodOther(key || !p.method ? '' : p.method);
    setPayDate(p.paidOn);
    setPayPhotoUri(null);
    setPayPhotoPath(p.photoPath ?? null);
    setPayPhotoExistingUrl(p.photoUrl ?? null);
    setPayPhotoRemoved(false);
    setPayPhotoChooserOpen(false);
    setPayOpen(true);
  };

  /** Sync invoice status/summary after the ledger changed (edit path — can
   *  flip either direction: newly covered → paid, no longer covered → sent). */
  const syncInvoiceToPayments = async (rows: InvoicePaymentRow[]) => {
    if (!invoice) return;
    const paid = rows.reduce((sum, p) => sum + p.amount, 0);
    const fullyPaid = paid >= invoice.totalAmount - 0.005;
    const methods = Array.from(new Set(rows.map(p => p.method).filter(Boolean))) as string[];
    if (fullyPaid && invoice.status !== 'paid') {
      await supabase.from('invoices')
        .update({ status: 'paid', paid_at: new Date().toISOString(), payment_method: methods.join(', ') || null })
        .eq('id', id);
      setInvoice(prev => (prev ? { ...prev, status: 'paid' } : prev));
    } else if (!fullyPaid && invoice.status === 'paid') {
      await supabase.from('invoices')
        .update({ status: 'sent', paid_at: null, payment_method: methods.join(', ') || null })
        .eq('id', id);
      setInvoice(prev => (prev ? { ...prev, status: 'sent' } : prev));
    } else {
      await supabase.from('invoices').update({ payment_method: methods.join(', ') || null }).eq('id', id);
    }
  };

  const submitPayment = async () => {
    if (!business || !invoice) return;
    const amount = parseFloat(payAmount);
    if (!Number.isFinite(amount) || amount < 0) return;
    setPayBusy(true);
    const method = (payMethodKey === 'other' ? payMethodOther.trim() : tInv.payments.methods[payMethodKey]) || null;
    // Upload a newly-picked photo (keep the existing path when editing untouched).
    let photoPath: string | null = payPhotoPath;
    if (payPhotoUri) {
      try {
        const uid = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        const path = paymentPhotoPath(business.id, uid);
        const blob = await (await fetch(payPhotoUri)).blob();
        const arrayBuffer = await new Response(blob).arrayBuffer();
        const { error: upErr } = await supabase.storage.from(INVOICE_PAYMENT_BUCKET).upload(path, arrayBuffer, { upsert: false, contentType: 'image/jpeg' });
        if (!upErr) photoPath = path;
        else Alert.alert('', `No se pudo subir la foto (el pago se guarda sin ella): ${upErr.message}`);
      } catch {
        // The payment still records — but say so, or a broken upload path can
        // silently eat every check photo (exactly what happened pre-190).
        Alert.alert('', 'No se pudo subir la foto (el pago se guarda sin ella).');
      }
    }
    // Only touch photo_path when a photo was added or removed this session, so
    // payments still save where migration 174 isn't applied yet.
    const writePhoto = !!payPhotoUri || payPhotoRemoved;
    if (payEditId) {
      // Previous photo from the ROW (the remove handler nulls payPhotoPath).
      const prevPath = payments.find((pp) => pp.id === payEditId)?.photoPath ?? null;
      const { error } = await supabase.from('invoice_payments')
        .update({ amount, method, paid_on: payDate || todayLocalISO(), ...(writePhoto ? { photo_path: photoPath } : {}) })
        .eq('id', payEditId);
      if (error) {
        // Row write failed after a successful upload → don't strand the file.
        if (photoPath && photoPath !== prevPath) removePaymentPhotos([photoPath]);
        setPayBusy(false); return;
      }
      if (writePhoto && prevPath && prevPath !== photoPath) removePaymentPhotos([prevPath]);
      await syncInvoiceToPayments(payments.map(p => (p.id === payEditId ? { ...p, amount, method, paidOn: payDate } : p)));
      void logAudit(supabase, business.id, 'invoice.payment_edited', 'invoice', id, {
        invoice_number: invoice.invoiceNumber, amount, method,
      });
      await loadPayments();
      setPayOpen(false);
      setPayEditId(null);
      setPayBusy(false);
      return;
    }
    const { error } = await supabase.from('invoice_payments').insert({
      business_id: business.id,
      invoice_id: id,
      amount,
      method,
      paid_on: payDate || todayLocalISO(),
      ...(writePhoto ? { photo_path: photoPath } : {}),
    });
    if (error) { setPayBusy(false); return; }
    const next = [...payments, { id: 'tmp', amount, method, paidOn: payDate }];
    const paid = next.reduce((sum, p) => sum + p.amount, 0);
    // Half-cent tolerance absorbs float drift on split payments.
    const fullyPaid = paid >= invoice.totalAmount - 0.005;
    if (fullyPaid) {
      const methods = Array.from(new Set(next.map(p => p.method).filter(Boolean))) as string[];
      await supabase.from('invoices')
        .update({ status: 'paid', paid_at: new Date().toISOString(), payment_method: methods.join(', ') || null })
        .eq('id', id);
      setInvoice(prev => (prev ? { ...prev, status: 'paid' } : prev));
    }
    void logAudit(supabase, business.id, 'invoice.payment', 'invoice', id, {
      invoice_number: invoice.invoiceNumber, amount, method, paid_in_full: fullyPaid,
    });
    haptics.success();
    await loadPayments();
    setPayOpen(false);
    setPayBusy(false);
  };

  // Paid → sent: undoing "paid" means the recorded payments were a mistake,
  // so they're removed too (a single wrong partial has its own row delete).
  const undoPaid = () => {
    confirm({
      title: tInv.payments.undoPaid,
      body: tInv.payments.undoPaidConfirm,
      confirmText: tInv.payments.undoPaid,
      destructive: true,
      onConfirm: async () => {
        if (!business || !invoice) return;
        await supabase.from('invoice_payments').delete().eq('invoice_id', id);
        removePaymentPhotos(payments.map((p) => p.photoPath));
        await supabase.from('invoices')
          .update({ status: 'sent', paid_at: null, payment_method: null })
          .eq('id', id);
        setInvoice(prev => (prev ? { ...prev, status: 'sent' } : prev));
        void logAudit(supabase, business.id, 'invoice.unpaid', 'invoice', id, {
          invoice_number: invoice.invoiceNumber,
        });
        setPayments([]);
      },
    });
  };

  const deletePayment = (p: InvoicePaymentRow) => {
    confirm({
      title: tInv.payments.deleteConfirm,
      confirmText: tc.buttons.delete,
      destructive: true,
      onConfirm: async () => {
        if (!business || !invoice) return;
        await supabase.from('invoice_payments').delete().eq('id', p.id);
        removePaymentPhotos([p.photoPath]);
        const rest = payments.filter(x => x.id !== p.id);
        const paid = rest.reduce((sum, x) => sum + x.amount, 0);
        const methods = Array.from(new Set(rest.map(x => x.method).filter(Boolean))) as string[];
        if (invoice.status === 'paid' && paid < invoice.totalAmount - 0.005) {
          // No longer covered — drop back to 'sent' so the balance is visible.
          await supabase.from('invoices')
            .update({ status: 'sent', paid_at: null, payment_method: methods.join(', ') || null })
            .eq('id', id);
          setInvoice(prev => (prev ? { ...prev, status: 'sent' } : prev));
        } else {
          await supabase.from('invoices').update({ payment_method: methods.join(', ') || null }).eq('id', id);
        }
        void logAudit(supabase, business.id, 'invoice.payment_deleted', 'invoice', id, {
          invoice_number: invoice.invoiceNumber, amount: p.amount, method: p.method,
        });
        await loadPayments();
      },
    });
  };

  const mapInvoice = (raw: RawInvoice, tpls: InvoiceFieldTemplate[]): InvoiceDetail => {
    // Embedded client rows can be NULL under RLS (roles without full Clients
    // access still see the invoice) — drop unresolved joins.
    const clientList: RawClient[] = raw.invoice_clients?.length
      ? raw.invoice_clients.map(ic => ic.clients).filter((c): c is RawClient => !!c)
      : raw.clients
        ? [raw.clients]
        : [];
    // Resolve custom fields into ordered, label-mapped, non-empty entries.
    const cf = raw.custom_fields ?? {};
    const customFields = tpls
      .map(tpl => {
        const v = cf[tpl.field_key];
        if (v == null || v === '') return null;
        const value = tpl.field_type === 'boolean'
          ? (v === 'true' ? tc.states.yes : tc.states.no)
          : tpl.field_type === 'number'
            ? formatNumberGrouped(v as string)
            : v;
        return { key: tpl.field_key, label: tpl.field_label, value };
      })
      .filter((e): e is { key: string; label: string; value: string } => e !== null);
    return {
      id: raw.id,
      invoiceNumber: raw.invoice_number,
      status: raw.status,
      issueDate: raw.issue_date,
      dueDate: raw.due_date,
      sentAt: (raw as { sent_at?: string | null }).sent_at ?? null,
      paidAt: (raw as { paid_at?: string | null }).paid_at ?? null,
      paymentMethod: (raw as { payment_method?: string | null }).payment_method ?? null,
      lineItems: raw.line_items ?? [],
      subtotalAmount: raw.subtotal_amount,
      taxRate: raw.tax_rate,
      taxAmount: raw.tax_amount,
      totalAmount: raw.total_amount,
      notes: raw.notes,
      internalNotes: (raw as { internal_notes?: string | null }).internal_notes ?? null,
      passthroughAmount: Number((raw as { passthrough_amount?: number | null }).passthrough_amount) || 0,
      billedThrough: (raw as { billed_through?: InvoiceDetail['billedThrough'] | null }).billed_through ?? [],
      language: raw.language ?? 'es',
      createdAt: raw.created_at,
      updatedAt: raw.updated_at,
      createdBy: (raw as { created_by?: string | null }).created_by ?? null,
      updatedBy: (raw as { updated_by?: string | null }).updated_by ?? null,
      customFields,
      clients: clientList.map(c => ({
        id: c.id,
        firstName: c.first_name,
        lastName: c.last_name,
        email: c.email_office ?? c.email_home ?? c.email,
        emailHome: c.email_home ?? null,
        phoneCell: c.phone_cell,
        company: c.company,
        address: c.address,
        city: c.city,
        state: c.state,
        zip: c.zip_code,
      })),
    };
  };

  // True once any snapshot (cached or live) painted.
  const hasDataRef = useRef(false);
  useEffect(() => {
    if (!business) return;
    void (async () => {
      // Cache-first: paint the last snapshot BEFORE the line-item rebuild
      // below — that's a WRITE round trip that used to block first paint.
      if (!hasDataRef.current) {
        const cached = await swrRead<{ invoice: NonNullable<typeof invoice>; shareToken: string | null; invClientId: string | null }>(`invoice_detail_${id}`);
        if (cached?.data && !hasDataRef.current) {
          hasDataRef.current = true;
          setInvoice(cached.data.invoice);
          setShareToken(cached.data.shareToken);
          setInvClientId(cached.data.invClientId);
          setLoading(false);
        }
      }
      // Sync a draft invoice's line items with its jobs' current items first.
      await rebuildInvoiceLineItems(supabase, { invoiceId: id, itemTypeLabels, hideItemTypes: business?.job_item_types_enabled === false, qtyField: business?.invoice_qty_field });
      const [{ data }, { data: tpls }] = await Promise.all([
        supabase
          .from('invoices')
          .select(
            '*, clients(id, first_name, last_name, email, email_office, email_home, phone_cell, company, address, city, state, zip_code), invoice_clients(clients(id, first_name, last_name, email, email_office, email_home, phone_cell, company, address, city, state, zip_code))',
          )
          .eq('id', id)
          .single(),
        supabase
          .from('invoice_field_templates')
          .select('field_key, field_label, field_label_es, field_label_en, field_type')
          .eq('business_id', business.id)
          .order('sort_order'),
      ]);
      const templateList = localizeTemplates((tpls ?? []) as InvoiceFieldTemplate[], locale);
      if (data) {
        setInvoice(mapInvoice(data as unknown as RawInvoice, templateList));
        const raw = data as unknown as { share_token: string | null; template_config: Record<string, unknown> | null; client_id: string | null };
        setShareToken(raw.share_token ?? null);
        setInvoiceConfigRaw(raw.template_config ?? null);
        setInvClientId(raw.client_id ?? null);
        hasDataRef.current = true;
        // Persist for the next instant open (mapped snapshot; signed photo
        // URLs are NOT cached — payments re-sign on load).
        void swrWrite(`invoice_detail_${id}`, {
          invoice: mapInvoice(data as unknown as RawInvoice, templateList),
          shareToken: raw.share_token ?? null,
          invClientId: raw.client_id ?? null,
        });
        void loadJobs();
        void loadPayments();
      }
      setLoading(false);
    })();
  }, [id, business, locale]);

  // "Mark as sent" from a draft asks for the date it actually went out
  // (default: the date it had before a "Mark as unsent", else today).
  const [markSentDate, setMarkSentDate] = useState<string | null>(null);
  const localDay = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  // Sending / marking sent with a $0 line is usually a forgotten price — ask first.
  const okUnpriced = async () => {
    const n = invoice ? unpricedLineCount(invoice.lineItems as InvoiceLineItem[]) : 0;
    return n === 0 || confirmDialog({ message: tInv.jobsSection.unpricedConfirm.replace('{{n}}', String(n)), confirmText: tInv.jobsSection.unpricedContinue });
  };
  const onScreenStatus = async (status: 'sent' | 'paid' | 'draft' | 'total_loss') => {
    if (status === 'sent' && invoice?.status === 'draft') {
      if (!(await okUnpriced())) return;
      setMarkSentDate(invoice.sentAt ? localDay(invoice.sentAt) : todayLocalISO()); return;
    }
    void updateStatus(status);
  };
  const updateStatus = async (status: 'sent' | 'paid' | 'draft' | 'total_loss', sentOn?: string) => {
    // Write-off (→ total_loss) and reinstate (total_loss → sent) are a
    // deletion-class action, gated on deleteInvoice; ordinary sent/paid/draft
    // transitions need editInvoice. The shared screen renders these buttons by
    // invoice.status (not prop presence), so the permission split lives here.
    const writeOffPath = status === 'total_loss' || invoice?.status === 'total_loss';
    if (writeOffPath ? !can.deleteInvoice(currentRole) : !can.editInvoice(currentRole)) return;
    // Writing an invoice off drops it from owed/overdue — confirm first.
    if (status === 'total_loss' && !(await confirmDialog({
      title: tInv.markTotalLoss,
      message: tInv.totalLossConfirm.replace('{{number}}', invoice?.invoiceNumber ?? ''),
      confirmText: tInv.markTotalLoss,
      destructive: true,
    }))) return;
    setUpdating(true);
    const update: any = { status };
    if (status === 'paid') update.paid_at = new Date().toISOString();
    // A picked past date (Mark as sent dialog) is stored at local noon so it
    // never slips a day across timezones; otherwise "now".
    const sentIso = sentOn && sentOn < todayLocalISO() ? new Date(`${sentOn}T12:00:00`).toISOString() : new Date().toISOString();
    if (status === 'sent') update.sent_at = sentIso;
    // "Mark as unsent" keeps sent_at (only read while status is 'sent'), so
    // re-marking after a misclick starts from the original date.
    await supabase.from('invoices').update(update).eq('id', id);
    if (status === 'paid') haptics.success();
    if (business) {
      void logAudit(supabase, business.id, status === 'paid' ? 'invoice.paid' : status === 'sent' ? 'invoice.sent' : 'invoice.unsent', 'invoice', id, {
        invoice_number: invoice?.invoiceNumber,
      });
    }
    setInvoice(prev => (prev ? { ...prev, status, ...(status === 'sent' ? { sentAt: sentIso } : {}) } : prev));
    setUpdating(false);
  };

  const confirmDelete = () => {
    if (!invoice || !business) return;
    confirm({
      title: tInv.deleteTitle,
      body: tInv.deleteConfirm
        .replace('{{number}}', invoice.invoiceNumber)
        .replace(/<\/?strong>/g, ''),
      confirmText: tc.buttons.delete,
      destructive: true,
      onConfirm: () => void (async () => {
        void logAudit(supabase, business.id, 'invoice.deleted', 'invoice', id, {
          invoice_number: invoice.invoiceNumber,
          total_amount: invoice.totalAmount,
          status: invoice.status,
        });
        // Detach related jobs AND revert them to "completed" (otherwise
        // they'd be stuck in the "invoiced" step with no invoice).
        await supabase.from('jobs').update({ status: 'completed', invoice_id: null, invoiced_at: null }).eq('invoice_id', id);
        await supabase.from('invoice_clients').delete().eq('invoice_id', id);
        const { error } = await supabase.from('invoices').delete().eq('id', id);
        if (error) {
          Alert.alert('', tInv.errorDelete);
          return;
        }
        // Payments cascade with the invoice — clear their photos too.
        removePaymentPhotos(payments.map((p) => p.photoPath));
        leaveAfterDelete();
      })(),
    });
  };

  const branding: InvoiceBranding = {
    name: business?.name ?? '',
    logoUrl: business?.logo_url ?? null,
    city: business?.city ?? null,
    state: business?.state ?? null,
    address: business?.address ?? null,
    postalCode: business?.postal_code ?? null,
    taxId: business?.tax_id ?? null,
    licenseNumber: business?.license_number ?? null,
    email: business?.email ?? null,
    phone: business?.phone ?? null,
    website: business?.website ?? null,
  };
  const templateConfig = resolveConfig(invoiceConfigRaw, business?.invoice_template ?? null);

  // Generate (once) + persist the public share token, freezing the resolved
  // config onto the invoice so restyling the default never changes a shared one.
  // While the invoice is a DRAFT, (re)capture the CURRENT design on every
  // print/share/send so the emailed PDF matches what the owner sees now — a
  // draft hasn't been delivered, so a stale earlier snapshot must not stick.
  // Once sent, the snapshot is frozen so a later restyle can't change it.
  const ensureShareToken = async (): Promise<string> => {
    const isDraft = invoice?.status === 'draft';
    const freezeConfig = isDraft
      ? resolveConfig(null, business?.invoice_template ?? null)
      : (invoiceConfigRaw ?? templateConfig);
    if (shareToken) {
      if (isDraft) {
        await supabase.from('invoices').update({ template_config: freezeConfig }).eq('id', id);
        setInvoiceConfigRaw(freezeConfig as Record<string, unknown>);
      }
      return shareToken;
    }
    const token = genToken();
    await supabase
      .from('invoices')
      .update({ share_token: token, template_config: freezeConfig })
      .eq('id', id);
    setInvoiceConfigRaw(freezeConfig as Record<string, unknown>);
    setShareToken(token);
    return token;
  };

  // PDF config matches web print semantics: a DRAFT renders with the CURRENT
  // business design (web re-captures on every print); a sent/paid invoice
  // keeps its frozen snapshot so restyling never changes a delivered document.
  const pdfConfig = () =>
    invoice?.status === 'draft'
      ? resolveConfig(null, business?.invoice_template ?? null)
      : templateConfig;

  // Document data for the PDF: carries the linked jobs' current titles so a
  // single-line job prints under its job name, exactly as the screen shows it.
  const docData = () =>
    invoice ? { ...invoice, jobTitles: Object.fromEntries(attachedJobs.map(j => [j.id, j.title])) } : null;

  // "View invoice": the document exactly as the client receives it, in an
  // in-app browser — check it before sending (the Gmail preview only shows
  // the PDF's name).
  // "View invoice": the exact PDF that gets attached, in a full-screen viewer
  // (iOS renders PDFs natively in a WebView). Android's WebView can't show a
  // PDF, so there it opens in the phone's PDF app via the share sheet.
  const viewInvoice = async () => {
    const data = docData();
    if (!invoice || !data) return;
    try {
      const vm = buildInvoiceViewModel(pdfConfig(), data, branding);
      const uri = await renderInvoicePdf(buildInvoiceHtml(vm), invoice.invoiceNumber);
      if (Platform.OS === 'ios') setPdfPreview(uri);
      else await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    } catch {
      // Couldn't render — fall back to the online invoice page.
      const token = await ensureShareToken();
      await WebBrowser.openBrowserAsync(`${WEB_APP_URL}/${locale === 'en' ? 'invoice' : 'factura'}/${token}`);
    }
  };

  const exportPdf = async () => {
    const data = docData();
    if (!invoice || !data) return;
    const vm = buildInvoiceViewModel(pdfConfig(), data, branding);
    const uri = await renderInvoicePdf(buildInvoiceHtml(vm), invoice.invoiceNumber);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    }
  };

  const shareLink = async () => {
    const token = await ensureShareToken();
    const base = WEB_APP_URL;
    const url = `${base}/${locale === 'en' ? 'invoice' : 'factura'}/${token}`;
    await Share.share({ message: url, url });
  };

  // Email the invoice: open the mail composer pre-filled with the client's
  // address, subject/body, AND the invoice PDF attached, then mark sent.
  // Falls back to a mailto link (body only — mailto can't carry attachments)
  // when the native mail composer isn't available.
  // A resend of an open invoice IS chasing the client, so it lands in the
  // reminder log (same card as "Mark as reminded"). Best-effort: on a database
  // without migration 228 the insert just fails and the resend still stands.
  const [remindersToken, setRemindersToken] = useState(0);
  const afterResend = async () => {
    if (!business || !invoice) return;
    if (invoice.status === 'sent' || invoice.status === 'overdue') {
      try {
        await addInvoiceReminder(supabase, {
          businessId: business.id,
          invoiceId: id,
          remindedOn: todayLocalISO(),
          method: 'email',
        });
        setRemindersToken(t => t + 1);
      } catch { /* migration not run / offline — the email still went out */ }
    }
    void logAudit(supabase, business.id, 'invoice.sent', 'invoice', id, {
      invoice_number: invoice.invoiceNumber, resend: true,
    });
  };

  // resend = email an already-sent invoice again. Status and sent_at stay
  // exactly as they are (Undo sent → Send used to be the only way, and that
  // wipes sent_at); instead the resend is logged as an email reminder.
  // reminder: the reminders card's "Send reminder email" — a resend with the
  // reminder wording (logged as an email reminder by afterResend).
  const sendInvoice = async (opts?: { resend?: boolean; reminder?: boolean }) => {
    if (opts?.reminder) opts = { ...opts, resend: true };
    if (!invoice) return;
    if (!opts?.resend && !(await okUnpriced())) return;
    // Billed through another company: the client pays it on THAT company's
    // invoice — emailing this one too invites a double payment. Ask first.
    const via = activeBillThrough(invoice.billedThrough);
    if (via) {
      const fill = (s: string) => s.split('{{company}}').join(via.business_name).replace('{{number}}', `#${via.invoice_number}`);
      const go = await confirmDialog({
        title: fill(tInv.billedThroughSendTitle),
        message: fill(tInv.billedThroughSendMsg),
        confirmText: tInv.billedThroughSendAnyway,
        cancelText: full.common.buttons.cancel,
        destructive: true,
      });
      if (!go) return;
    }
    // Issue date isn't today → offer to move it (and the due date) before the
    // client sees it. Not on a resend: the invoice already went out.
    const moved = opts?.resend ? null : await offerIssueDateToday(supabase, id, tInv, full.dashboard.dateLocale);
    // The attached PDF and the email's {{dueDate}} must show the new dates.
    const datesNow = moved ? { issueDate: moved.issue_date, dueDate: moved.due_date } : {};
    // Refresh now — the dates already changed even if the mail is then cancelled.
    if (moved) void reloadInvoice();
    const email = invoice.clients[0]?.email ?? '';
    // Resolve recipients BEFORE deciding there is nobody to send to: a client
    // with no email of their own is still reachable through a contact flagged
    // receives_email (migration 220). Guarding on the client's address alone
    // blocked exactly the case the flag exists for.
    // Recipients come from the shared resolver: a contact flagged
    // receives_email is addressed INSTEAD of the client (migration 220), and CC
    // excludes anyone already in To.
    const clientId = invoice.clients[0]?.id ?? null;
    // The client's own addresses, honouring the per-address "include in
    // emails" switches (migration 231) and read fresh at send time. A contact
    // flagged receives_email still replaces them (220); a CC contact does not
    // — which is what made an invoice go only to purchasing@.
    const fetched = await fetchClientOwnEmails(supabase, clientId);
    const clientEmails = fetched.length ? fetched : [email, invoice.clients[0]?.emailHome ?? null];
    const recipients = await resolveClientRecipients(supabase, clientId, clientEmails, { kind: 'invoice' });
    const toList = recipients.to;
    const ccList = recipients.cc;
    if (!toList.length) { Alert.alert('', tInv.sendNoEmail); return; }
    const token = await ensureShareToken();
    const base = WEB_APP_URL;
    const url = `${base}/${locale === 'en' ? 'invoice' : 'factura'}/${token}`;
    // Delivery mode (Ajustes → Facturas → Email delivery). Default = attach PDF.
    const delivery = business?.invoice_email_delivery || 'pdf';
    const includeLink = delivery === 'link' || delivery === 'both';
    const includePdf = delivery === 'pdf' || delivery === 'both';
    // Business's custom templates (Ajustes → Facturas → Email) win; blank
    // falls back to the localized default. {{tokens}} substituted here.
    const cl = invoice.clients[0];
    const reminderOverdue = !!invoice?.dueDate && invoice.dueDate < todayLocalISO();
    // Custom wording from Ajustes → Correos (blank = the defaults below).
    const custom = opts?.reminder
      ? customEmail(reminderOverdue ? 'reminder_overdue' : 'reminder', business ? await fetchEmailTemplates(supabase, business.id) : {})
      : customEmail('invoice', {}, business);
    const { subject, body } = renderInvoiceEmail({
      subjectTemplate: custom.subject,
      bodyTemplate: custom.body,
      // Past the due date → the "past due" reminder wording.
      defaultSubject: opts?.reminder ? (reminderOverdue ? tInv.reminders.emailSubjectOverdue : tInv.reminders.emailSubject) : tInv.emailSubject,
      defaultBody: opts?.reminder ? (reminderOverdue ? tInv.reminders.emailBodyOverdue : tInv.reminders.emailBody) : tInv.emailBody,
      vars: {
        number: invoice.invoiceNumber,
        link: includeLink ? url : '',
        client: cl ? `${cl.firstName} ${cl.lastName}`.trim() : '',
        firstName: cl?.firstName ?? '',
        lastName: cl?.lastName ?? '',
        company: cl?.company ?? '',
        business: business?.name ?? '',
        // Same formatter as the PDF — toFixed rounds 2.675 to 2.67, Intl to 2.68.
        total: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(invoice.totalAmount),
        dueDate: (moved ? moved.due_date : invoice.dueDate) ?? '',
      },
    });

    // Gmail connected → editable preview, sent from the user's own address with
    // the PDF attached (shared/src/lib/gmailSend.ts). 'mailapp' → composer below.
    if (business) {
      const via = await trySendViaGmail({ apiBaseUrl: getApiBaseUrl(), getJwt }, {
        businessId: business.id, to: toList, cc: ccList, subject, body,
        attachment: includePdf ? {
          filename: invoice.invoiceNumber,
          html: () => buildInvoiceHtml(buildInvoiceViewModel(pdfConfig(), { ...(docData() ?? invoice), ...datesNow }, branding)),
        } : null,
      });
      if (via === 'cancel') return;
      if (via === 'sent') { if (opts?.resend) await afterResend(); else await updateStatus('sent'); return; }
    }

    // Preferred path: native mail composer with the PDF attached.
    // Lazily require expo-mail-composer so a dev client that doesn't have the
    // native module compiled in doesn't crash this screen at import time — it
    // just falls back to the mailto link below until the app is rebuilt.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let MailComposer: any = null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
      MailComposer = require('expo-mail-composer');
    } catch {
      MailComposer = null;
    }
    let composerAvailable = false;
    if (MailComposer) {
      try {
        composerAvailable = await MailComposer.isAvailableAsync();
      } catch {
        composerAvailable = false;
      }
    }
    if (MailComposer && composerAvailable) {
      try {
        // Attach the invoice PDF only when the delivery mode includes it (same
        // renderer as the "Export PDF" action). Link-only skips PDF generation.
        let attachments: string[] = [];
        if (includePdf) {
          const vm = buildInvoiceViewModel(pdfConfig(), { ...(docData() ?? invoice), ...datesNow }, branding);
          const uri = await renderInvoicePdf(buildInvoiceHtml(vm), invoice.invoiceNumber);
          attachments = [uri];
        }
        const result = await MailComposer.composeAsync({
          recipients: toList,
          ...(ccList.length ? { ccRecipients: ccList } : {}),
          subject,
          body,
          attachments,
        });
        // Cancelled → nothing was sent, so change nothing.
        if (result.status !== MailComposer.MailComposerStatus?.CANCELLED) {
          if (opts?.resend) await afterResend();
          else await updateStatus('sent');
        }
        return;
      } catch {
        // Fall through to the mailto fallback below.
      }
    }

    // Fallback: mailto link (body carries the public link; no attachment).
    const ccParam = ccList.length ? `&cc=${encodeURIComponent(ccList.join(','))}` : '';
    const mailto = `mailto:${encodeURIComponent(joinRecipients(toList))}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}${ccParam}`;
    try {
      await Linking.openURL(mailto);
      // Only act when a mail composer actually opened — previously a device
      // with no mail app flipped the status with nothing sent.
      if (opts?.resend) await afterResend();
      else await updateStatus('sent');
    } catch {
      Alert.alert('', full.dashboard.settings.support.noMailApp.replace('{{email}}', email));
    }
  };

  const canDelete = can.deleteInvoice(currentRole);
  const canEdit = can.editInvoice(currentRole);
  const billTargets = billThroughTargets(businesses, rolesByBusiness, business?.id);

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* "View invoice" — the generated PDF, full screen, pinch to zoom. */}
      <RNModal visible={!!pdfPreview} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPdfPreview(null)}>
        <View className="flex-1 bg-surface">
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-border-soft">
            <Pressable onPress={() => setPdfPreview(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel={full.common.buttons.close} className="p-1">
              <X size={22} color={c.ink} />
            </Pressable>
            <Text className="text-base font-semibold text-ink" numberOfLines={1}>{invoice?.invoiceNumber ?? ''}</Text>
            <Pressable
              onPress={() => { if (pdfPreview) void Sharing.shareAsync(pdfPreview, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' }); }}
              hitSlop={10} accessibilityRole="button" accessibilityLabel="Share PDF" className="p-1">
              <Share2 size={20} color={c.ink} />
            </Pressable>
          </View>
          {pdfPreview ? (
            <WebView
              source={{ uri: pdfPreview }}
              originWhitelist={['*']}
              allowFileAccess
              allowingReadAccessToURL={pdfPreview}
              style={{ flex: 1, backgroundColor: c.surface }}
            />
          ) : null}
        </View>
      </RNModal>
      <InvoiceDetailScreen
        refreshControl={pull.control}
        loading={loading}
        invoice={invoice && {
          ...invoice,
          createdByName: invoice.createdBy ? nameById[invoice.createdBy] ?? null : null,
          updatedByName: invoice.updatedBy ? nameById[invoice.updatedBy] ?? null : null,
        }}
        branding={branding}
        templateConfig={templateConfig}
        canEdit={canEdit}
        canWriteOff={canDelete}
        updating={updating}
        onBack={embedded ? undefined : goBack}
        onUpdateStatus={onScreenStatus}
        onPrint={invoice ? exportPdf : undefined}
        onViewInvoice={invoice ? () => void viewInvoice() : undefined}
        onShareLink={invoice ? shareLink : undefined}
        onEdit={invoice && canEdit ? () => (onEditInPane ? onEditInPane() : (embedded ? router.push : router.replace)(`${sectionBase}/nueva?edit=${id}` as never)) : undefined}
        onDuplicate={invoice && can.createInvoice(currentRole) ? () => setTimeout(() => router.push(`${sectionBase}/nueva?copy=${id}` as never), 300) : undefined}
        onDelete={invoice && canDelete ? confirmDelete : undefined}
        onAutoprice={invoice && canEdit && invoice.status === 'draft' && priceItems.length > 0 ? runAutoprice : undefined}
        // Delay past the more-actions sheet's dismissal — iOS refuses to
        // present a modal while another is still animating out.
        onViewPrices={priceItems.some(p => p.active) ? () => setTimeout(() => setPricesOpen(true), 400) : undefined}
        onAutoname={autonameEnabled(business?.id) && canEdit ? runAutoname : undefined}
        onViewBilledThrough={(bizId, invId) => { setActiveBusiness(bizId); (embedded ? router.push : router.replace)(`${sectionBase}/${invId}` as never); }}
        onClearPrices={invoice && canEdit && invoice.status === 'draft' && priceItems.length > 0 ? clearPrices : undefined}
        autopriceVerify={showInvVerify}
        onMoveJob={canEdit ? openMove : undefined}
        onRemoveJob={canEdit ? removeJob : undefined}
        onAddJob={canEdit ? openAdd : undefined}
        onRemoveManualItem={canEdit ? removeManual : undefined}
        onEditManualItem={canEdit ? editManual : undefined}
        onLinkLine={canEdit ? openLink : undefined}
        onToggleLineExcluded={canEdit ? toggleLineExcluded : undefined}
        onSortLines={canEdit ? sortLines : undefined}
        sortLinesDir={sortLinesDir}
        onJobPress={(jobId) => setPreviewJobId(jobId)}
        jobBusy={jobBusy}
        onSendInvoice={canEdit ? () => void sendInvoice() : undefined}
        onResendInvoice={canEdit && invoice && invoice.status !== 'draft' ? () => void sendInvoice({ resend: true }) : undefined}
        payments={payments}
        onRecordPayment={canEdit ? openRecordPayment : undefined}
        onEditPayment={canEdit ? openEditPayment : undefined}
        onDeletePayment={canEdit ? deletePayment : undefined}
        onViewPaymentPhoto={(p) => { if (p.photoUrl) setViewPhoto({ id: p.id, url: p.photoUrl, rotation: p.photoRotation ?? 0 }); }}
        onUndoPaid={canEdit ? undoPaid : undefined}
        onClientPress={(clientId) => router.push(`/dashboard/clientes/${clientId}?from=invoice&invoice=${id}` as never)}
        jobTitles={Object.fromEntries(attachedJobs.map(j => [j.id, j.title]))}
        jobStates={Object.fromEntries(attachedJobs.filter(j => j.job_state).map(j => [j.id, j.job_state as string]))}
        jobDates={Object.fromEntries(attachedJobs.filter(j => j.scheduled_date).map(j => [j.id, j.scheduled_date as string]))}
        businessName={business?.name}
        onBillThrough={invoice && canEdit && billTargets.length > 0 ? () => setTimeout(() => setBillThroughOpen(true), 400) : undefined}
        // Pair with an invoice the other company already billed by hand —
        // only while this one isn't linked yet.
        onLinkExisting={invoice && canEdit && billTargets.length > 0 && !activeBillThrough(invoice.billedThrough)
          ? () => setTimeout(() => setLinkExistingOpen(true), 400) : undefined}
        commissionSlot={business && invoice ? (
          <InvoiceCommissionCard supabase={supabase} businessId={business.id} invoiceId={id} refreshKey={`${invoice.status}`} />
        ) : null}
        remindersSlot={business && invoice ? (
          <InvoiceRemindersCard supabase={supabase} businessId={business.id} invoiceId={id} canEdit={canEdit} nameById={nameById} refreshToken={remindersToken} onSendReminder={() => sendInvoice({ reminder: true })} />
        ) : null}
      />

      {business && invoice ? (
        <LinkExistingSheet
          open={linkExistingOpen}
          onClose={() => setLinkExistingOpen(false)}
          sourceInvoiceId={id}
          targets={billTargets}
          onLinked={() => { void reloadInvoice(); }}
        />
      ) : null}

      {business && invoice ? (
        <BillThroughSheet
          open={billThroughOpen}
          onClose={() => { setBillThroughOpen(false); void reloadInvoice(); }}
          supabase={supabase}
          sourceBusinessId={business.id}
          sourceInvoiceId={id}
          sourceClientId={invClientId}
          lines={(() => {
            const names = resolveLineDescriptions(invoice.lineItems, Object.fromEntries(attachedJobs.map(j => [j.id, j.title])));
            return invoice.lineItems.map((li, i) => ({ name: names[i], qty: Number(li.qty) || 0, rate: Number(li.rate) || 0, excluded: li.excluded }));
          })()}
          targets={billTargets}
          existingLink={activeBillThrough(invoice?.billedThrough)}
          onOpenTarget={(bizId, invId) => {
            setBillThroughOpen(false);
            setActiveBusiness(bizId);
            (embedded ? router.push : router.replace)(`${sectionBase}/${invId}` as never);
          }}
        />
      ) : null}

      <JobPreviewSheet
        supabase={supabase}
        jobId={previewJobId}
        onClose={() => setPreviewJobId(null)}
        onOpenFull={(jid) => { setPreviewJobId(null); markSectionVisitor('trabajos'); router.push(`/dashboard/trabajos/${jid}?from=invoice&invoice=${id}` as never); }}
      />

      {/* Move-to-another-invoice picker */}
      <RNModal visible={moveJobId !== null} transparent animationType="fade" onRequestClose={() => setMoveJobId(null)}>
        {/* Backdrop is an absolute FIRST child and the card a plain sibling,
            per the sheet contract in CLAUDE.md: nesting the card inside the
            backdrop Pressable stops its ScrollView receiving drags. */}
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setMoveJobId(null)}
            style={SHEET_BACKDROP}
          />
          <View className="bg-card rounded-t-3xl px-5 pt-5 pb-10" style={sheetSides}>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-bold text-ink">{jobsT.moveTitle}</Text>
              <Pressable onPress={() => setMoveJobId(null)} hitSlop={8} className="p-1 -mr-1 active:opacity-60">
                <X size={22} color={c.faint} />
              </Pressable>
            </View>
            {moveTargets.length === 0 ? (
              <Text className="text-sm text-faint pb-4">{jobsT.moveEmpty}</Text>
            ) : (
              moveTargets.map(inv => (
                <Pressable key={inv.id} onPress={() => doMove(inv.id)} disabled={jobBusy} className="py-3 border-b border-border-soft">
                  <Text className="text-sm font-mono text-ink">{inv.invoice_number}</Text>
                </Pressable>
              ))
            )}
          </View>
        </View>
      </RNModal>

      {/* Add-completed-jobs picker */}
      <RNModal visible={addOpen} transparent animationType="fade" onRequestClose={closeAdd}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <View className="flex-1 justify-end">
          <View pointerEvents="none" style={SHEET_BACKDROP} />
          {/* flexShrink: when the keyboard opens, the avoider pads the
              bottom by its height — without shrinking, a sheet full of
              completed jobs overflowed the TOP of the screen and the line
              item name field (first in the scroll) went out of sight. */}
          <View
            className="bg-card rounded-t-3xl px-5 pt-5 pb-10"
            style={[{ maxHeight: photoScreenH - insets.top - 24, flexShrink: 1 }, sheetSides]}
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-bold text-ink">{linkIndex !== null ? jobsT.linkTitle : jobsT.addTitle}</Text>
              <Pressable onPress={closeAdd} hitSlop={8} className="p-1 -mr-1 active:opacity-60">
                <X size={22} color={c.faint} />
              </Pressable>
            </View>
            {/* Tapping empty space inside the sheet dismisses the keyboard. */}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
            >
            <Pressable onPress={Keyboard.dismiss}>

            {/* Manual line item — hidden in link mode (associating a line). */}
            {linkIndex === null ? (<>
            <Text className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-2">{jobsT.manualHeading}</Text>
            <View className="bg-surface rounded-2xl p-3 mb-5 gap-2">
            <TextInput
              value={manualDesc}
              onChangeText={setManualDesc}
              placeholder={jobsT.manualDescPlaceholder}
              placeholderTextColor={c.faint}
              className="bg-card border border-border rounded-xl px-3 py-2.5 text-ink" style={{ fontSize: 14 }} />
            <View className="flex-row gap-2">
              <TextInput
                value={formatNumberGrouped(manualQty)}
                onChangeText={v => setManualQty(v.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder={tj.new.colQty}
                placeholderTextColor={c.faint}
                className="w-20 bg-card border border-border rounded-xl px-3 py-2.5 text-center text-ink" style={{ fontSize: 14 }} />
              <Pressable
                onPress={() => setManualRate(toggleSign(manualRate))}
                className={`w-11 items-center justify-center rounded-xl border active:opacity-80 ${
                  manualRate.startsWith('-') ? 'bg-primary border-primary' : 'bg-card border-border'
                }`}
              >
                <Text className={`text-base font-bold ${manualRate.startsWith('-') ? 'text-white' : 'text-muted'}`}>±</Text>
              </Pressable>
              <View className="flex-1 relative justify-center">
                <Text className="absolute left-3 z-10 text-faint">$</Text>
                <TextInput
                  value={formatMoneyInput(manualRate)} onBlur={() => setManualRate(v => padMoney(v))}
                  onChangeText={v => setManualRate(cleanAmount(v))}
                  keyboardType="decimal-pad"
                  placeholder={tj.new.colUnitPrice}
                  placeholderTextColor={c.faint}
                  className="bg-card border border-border rounded-xl pl-6 pr-3 py-2.5 text-ink" style={{ fontSize: 14 }} />
              </View>
            </View>
            <DatePicker label={jobsT.serviceDateLabel} value={manualDate} onChange={setManualDate} />
            </View>
            </>) : null}

            {/* Completed jobs — searchable across clients, same client first. */}
            <Text className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-2">{jobsT.jobsHeading}</Text>
            <TextInput
              value={addSearch}
              onChangeText={setAddSearch}
              placeholder={jobsT.addSearchPlaceholder}
              placeholderTextColor={c.faint}
              className="rounded-xl border border-border bg-card px-3 py-2.5 text-ink mb-2" style={{ fontSize: 14 }} />
            {addCandidates.length === 0 ? (
              <Text className="text-sm text-faint pb-2">{jobsT.addEmpty}</Text>
            ) : (
              <View className="gap-1.5">
                {addCandidates.map(j => {
                  const picked = addPicked.has(j.id);
                  const otherClient = j.client_id !== invClientId && !!j.clientName;
                  return (
                    <Pressable
                      key={j.id}
                      onPress={() => setAddPicked(prev => {
                        if (linkIndex !== null) return new Set(prev.has(j.id) ? [] : [j.id]);
                        const n = new Set(prev); n.has(j.id) ? n.delete(j.id) : n.add(j.id); return n;
                      })}
                      className={`flex-row items-center gap-3 px-3 py-3 rounded-xl border ${picked ? 'bg-primary/10 border-primary/40' : 'border-border-soft active:bg-surface'}`}
                    >
                      <View className={`w-6 h-6 rounded-md border items-center justify-center ${picked ? 'bg-primary border-primary' : 'border-border'}`}>
                        {picked ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                      </View>
                      <View className="flex-1">
                        <Text className="text-sm text-ink" numberOfLines={1}>{j.title}</Text>
                        <Text className="text-xs text-faint mt-0.5" numberOfLines={1}>
                          {j.externalRef ? <Text className="font-mono">{j.externalRef}</Text> : null}
                          {j.externalRef && (otherClient || j.scheduled_date) ? ' · ' : ''}
                          {otherClient ? <Text className="text-amber-500 font-medium">{j.clientName}</Text> : null}
                          {otherClient && j.scheduled_date ? ' · ' : ''}
                          {j.scheduled_date ? formatDateLong(j.scheduled_date, full.dashboard.dateLocale) : ''}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
            </Pressable>
            </ScrollView>
            {/* Outside the scroller so it stays reachable with a long list. */}
            <PressableScale scaleTo={0.97} onPress={doAdd} disabled={jobBusy} className="mt-4 py-3.5 rounded-2xl bg-primary items-center active:opacity-90">
              <Text className="text-sm font-semibold text-white">{linkIndex !== null ? jobsT.linkBtn : `${jobsT.addConfirm}${addCount > 0 ? ` · ${addCount}` : ''}`}</Text>
            </PressableScale>
          </View>
        </View>
        </KeyboardAvoidingView>
      </RNModal>

      {/* Edit a manual line item */}
      <RNModal visible={editOpen} transparent animationType="fade" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <View className="flex-1 justify-end">
          <View pointerEvents="none" style={SHEET_BACKDROP} />
          <Pressable className="bg-card rounded-t-3xl px-5 pt-5 pb-10" onPress={Keyboard.dismiss} style={sheetSides}>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-bold text-ink">{jobsT.editItemTitle}</Text>
              <Pressable onPress={() => setEditOpen(false)} hitSlop={8} className="p-1 -mr-1 active:opacity-60">
                <X size={22} color={c.faint} />
              </Pressable>
            </View>
            <TextInput
              value={editDesc}
              onChangeText={v => setEditDesc(v.replace(/\n/g, ' '))}
              placeholder={jobsT.manualDescPlaceholder}
              placeholderTextColor={c.faint}
              // Wraps long names and grows to ~6 lines, then scrolls (web parity).
              multiline
              blurOnSubmit
              className="bg-card border border-border rounded-xl px-3 py-2.5 text-ink mb-2" style={{ fontSize: 14, maxHeight: 130, textAlignVertical: 'top' }} />
            <View className="flex-row gap-2 mb-4">
              <TextInput
                value={formatNumberGrouped(editQty)}
                onChangeText={v => setEditQty(v.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder={tj.new.colQty}
                placeholderTextColor={c.faint}
                className="flex-1 bg-card border border-border rounded-xl px-3 py-2.5 text-center text-ink" style={{ fontSize: 14 }} />
              <Pressable
                onPress={() => setEditRate(toggleSign(editRate))}
                className={`w-11 items-center justify-center rounded-xl border active:opacity-80 ${
                  editRate.startsWith('-') ? 'bg-primary border-primary' : 'bg-card border-border'
                }`}
              >
                <Text className={`text-base font-bold ${editRate.startsWith('-') ? 'text-white' : 'text-muted'}`}>±</Text>
              </Pressable>
              <View className="flex-1 relative justify-center">
                <Text className="absolute left-3 z-10 text-faint">$</Text>
                <TextInput
                  value={formatMoneyInput(editRate)}
                  onChangeText={v => setEditRate(cleanAmount(v))}
                  onBlur={() => setEditRate(r => padMoney(r))}
                  keyboardType="decimal-pad"
                  placeholder={tj.detail.colUnitPriceShort}
                  placeholderTextColor={c.faint}
                  className="bg-card border border-border rounded-xl pl-6 pr-3 py-2.5 text-ink" style={{ fontSize: 14 }} />
              </View>
            </View>
            {editIsManual ? (
              <View className="mb-4">
                <DatePicker label={jobsT.serviceDateLabel} value={editDate} onChange={setEditDate} />
              </View>
            ) : null}
            {editChoices.length ? (
              <View className="mb-4">
                <Text className="text-xs font-medium text-muted">{jobsT.addonsLabel}</Text>
                <Text className="text-[11px] text-faint mb-1.5">{jobsT.addonsHint}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {editChoices.map(a => {
                    const on = editAddonIds.includes(a.id);
                    return (
                      // Highlight via style, not swapped classNames (NativeWind toggle rule).
                      <Pressable key={a.id} onPress={() => toggleEditAddon(a)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                        className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl border active:opacity-70"
                        style={{ borderColor: on ? c.primary : c.border, backgroundColor: on ? `${c.primary}1A` : 'transparent' }}>
                        {on ? <Check size={14} color={c.primary} /> : <Plus size={14} color={c.muted} />}
                        <Text className="text-sm" style={{ color: on ? c.primary : c.muted, fontWeight: on ? '600' : '400' }}>
                          {a.name} · {priceItemLabel({ ...a, rate: applicableRate(a, editCtx) }, tInv.clientPrices.flatWord)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
            <PressableScale scaleTo={0.97} onPress={doEditSave} disabled={jobBusy || !editDesc.trim()} className="py-3.5 rounded-2xl bg-primary items-center active:opacity-90 disabled:opacity-50">
              <Text className="text-sm font-semibold text-white">{tc.buttons.save}</Text>
            </PressableScale>
          </Pressable>
        </View>
        </KeyboardAvoidingView>
      </RNModal>

      {/* Record payment — amount defaults to the remaining balance */}
      <RNModal visible={payOpen} transparent animationType="fade" onRequestClose={() => setPayOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        {/* Backdrop is an absolute FIRST child and the card a plain sibling —
            the card renders on top, so its ScrollView drags natively. */}
        <View className="flex-1 justify-end">
          <View pointerEvents="none" style={SHEET_BACKDROP} />
          <View className="bg-card rounded-t-3xl pt-3 pb-10" style={[{ maxHeight: '92%' }, sheetSides]}>
            <View className="items-center pb-2"><View className="w-10 h-1 bg-border rounded-full" /></View>
            <View className="flex-row items-center justify-between px-5 pb-3 border-b border-border-soft">
              <Text className="text-xl font-bold text-ink">{payEditId ? tInv.payments.editTitle : tInv.payments.recordTitle}</Text>
              <Pressable onPress={() => setPayOpen(false)} hitSlop={10} className="p-1 -mr-1 active:opacity-60">
                <X size={24} color={c.faint} />
              </Pressable>
            </View>

            {/* Scrolls ONLY when the form is taller than the screen (small
               phones / keyboard up): no bounce when it fits, and no automatic
               iOS inset, which pushed the form down and cut off the bottom. */}
            <ScrollView
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4 }}
              keyboardShouldPersistTaps="handled"
              alwaysBounceVertical={false}
              contentInsetAdjustmentBehavior="never"
              automaticallyAdjustContentInsets={false}
            >
            {(() => {
              // Balance still owed excluding the payment being edited — drives
              // the context line, the "Full amount" chip and the paid-in-full
              // hint, so all three agree.
              const otherPaid = payments.filter(p => p.id !== payEditId).reduce((sum, p) => sum + p.amount, 0);
              const remaining = invoice ? Math.max(0, invoice.totalAmount - otherPaid) : 0;
              const entered = parseFloat(payAmount);
              const settlesInFull = !!invoice && entered > 0 && entered >= remaining - 0.005;
              return (
                <>
                  <View className="flex-row items-baseline justify-between mb-2">
                    <Text className="text-base font-semibold text-ink">{tInv.payments.amountLabel}</Text>
                    {invoice ? (
                      <Text className="text-sm text-muted">
                        {tInv.payments.remaining}: <Text className="font-semibold text-ink">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(remaining)}</Text>
                      </Text>
                    ) : null}
                  </View>
                  {/* Big money field — this is the number the user is checking. */}
                  <View className="flex-row items-center bg-surface border border-border rounded-2xl px-4 py-3">
                    <Text className="text-2xl font-semibold text-faint mr-1.5">$</Text>
                    <TextInput
                      value={formatMoneyInput(payAmount)} onBlur={() => setPayAmount(v => padMoney(v))}
                      onChangeText={v => setPayAmount(v.replace(/[^0-9.]/g, ''))}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={c.faint}
                      className="flex-1 text-3xl font-bold text-ink p-0"
                      style={{ paddingVertical: 2 }}
                    />
                    <Pressable
                      onPress={() => setPayAmount(String(Math.round(remaining * 100) / 100))}
                      className="rounded-full bg-primary/10 px-3.5 py-2 active:opacity-70"
                    >
                      <Text className="text-sm font-semibold text-primary">{tInv.payments.fullAmountBtn}</Text>
                    </Pressable>
                  </View>
                  <View style={{ minHeight: 22 }} className="justify-center">
                    {settlesInFull ? (
                      <Text className="text-sm font-medium text-emerald-600 mt-1.5">{tInv.payments.paidInFullHint}</Text>
                    ) : null}
                  </View>
                </>
              );
            })()}

            {/* Methods as tappable pills, NOT a Select: Select opens its own
                RNModal, and iOS refuses to present a second modal over this
                sheet. Pills are also one-tap and bigger. Check is first. */}
            <View className="mt-3">
              <Text className="text-sm font-semibold text-ink mb-2">{tInv.payments.methodLabel}</Text>
              <View className="flex-row flex-wrap gap-2">
                {PAY_METHODS.map(k => {
                  const on = payMethodKey === k;
                  return (
                    <Pressable
                      key={k}
                      onPress={() => setPayMethodKey(k)}
                      className={`rounded-full px-4 py-2.5 border ${on ? 'bg-primary border-primary' : 'bg-surface border-border'} active:opacity-70`}
                    >
                      <Text className={`text-base font-semibold ${on ? 'text-white' : 'text-ink'}`}>{tInv.payments.methods[k]}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {payMethodKey === 'other' ? (
              <TextInput
                value={payMethodOther}
                onChangeText={setPayMethodOther}
                placeholder={tInv.payments.otherPlaceholder}
                placeholderTextColor={c.faint}
                className="bg-card border border-border rounded-2xl px-4 py-3.5 text-ink mt-2" style={{ fontSize: 16 }} />
            ) : null}

            <View className="mt-4">
              <DatePicker label={tInv.payments.dateLabel} value={payDate} onChange={setPayDate} />
            </View>

            {/* Optional payment photo (e.g. a picture of the check) — a tall
                dashed drop tile, since a check photo is the point of it. */}
            <View className="mt-4">
              <Text className="text-sm font-semibold text-ink mb-2">{tInv.payments.photoLabel}</Text>
              {payPhotoUri || payPhotoExistingUrl ? (
                <View className="flex-row items-center gap-4 bg-surface border border-border rounded-2xl p-3">
                  <Image source={{ uri: payPhotoUri ?? payPhotoExistingUrl ?? '' }} style={{ width: 72, height: 72, borderRadius: 12 }} />
                  <View className="flex-1 gap-2">
                    <Pressable onPress={openPayPhotoChooser} className="active:opacity-60"><Text className="text-base text-primary font-semibold">{tInv.payments.changePhoto}</Text></Pressable>
                    <Pressable onPress={() => { setPayPhotoUri(null); setPayPhotoPath(null); setPayPhotoExistingUrl(null); setPayPhotoRemoved(true); }} className="active:opacity-60"><Text className="text-base text-red-600 font-semibold">{tInv.payments.removePhoto}</Text></Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={openPayPhotoChooser}
                  className="items-center justify-center gap-2 bg-surface border border-dashed border-border rounded-2xl py-7 px-4 active:opacity-80"
                >
                  <Camera size={26} color={c.muted} />
                  <Text className="text-base text-muted font-medium">{tInv.payments.addPhoto}</Text>
                </Pressable>
              )}
            </View>

            <Pressable
              onPress={submitPayment}
              disabled={payBusy || !(parseFloat(payAmount) >= 0)}
              className="mt-6 py-4 rounded-2xl bg-primary items-center active:opacity-90 disabled:opacity-50"
            >
              <Text className="text-base font-bold text-white">{payEditId ? tc.buttons.save : tInv.payments.recordBtn}</Text>
            </Pressable>
            </ScrollView>
          </View>
        </View>

        {/* Camera / library chooser — an in-modal absolute overlay, NOT a
            nested RNModal (iOS silently refuses to present a second one). */}
        {payPhotoChooserOpen ? (
          <View className="justify-end" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
            <Pressable onPress={() => setPayPhotoChooserOpen(false)} style={SHEET_BACKDROP} />
            <View className="bg-card rounded-t-3xl px-4 pb-8 pt-4" style={sheetSides}>
              <View className="items-center mb-3">
                <View className="w-10 h-1 bg-border rounded-full" />
              </View>
              <View className="bg-surface rounded-2xl overflow-hidden">
                <Pressable
                  onPress={() => pickPaymentPhoto('camera')}
                  className="flex-row items-center gap-4 px-5 py-5 active:bg-border-soft border-b border-border-soft"
                >
                  <Camera size={24} color={c.primary} />
                  <Text className="text-lg font-semibold text-ink">{tj.detail.photos.takePhoto}</Text>
                </Pressable>
                <Pressable
                  onPress={() => pickPaymentPhoto('library')}
                  className={`flex-row items-center gap-4 px-5 py-5 active:bg-border-soft${payCanPaste ? ' border-b border-border-soft' : ''}`}
                >
                  <ImagePlus size={24} color={c.primary} />
                  <Text className="text-lg font-semibold text-ink">{tj.detail.photos.chooseFromLibrary}</Text>
                </Pressable>
                {payCanPaste ? (
                  <Pressable
                    onPress={pastePaymentPhoto}
                    className="flex-row items-center gap-4 px-5 py-5 active:bg-border-soft"
                  >
                    <ClipboardPaste size={24} color={c.primary} />
                    <Text className="text-lg font-semibold text-ink">{tj.detail.photos.pastePhoto}</Text>
                  </Pressable>
                ) : null}
              </View>
              <Pressable
                onPress={() => setPayPhotoChooserOpen(false)}
                className="mt-3 items-center py-4 rounded-2xl bg-border-soft active:bg-border"
              >
                <Text className="text-lg font-semibold text-ink">{tc.buttons.cancel}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        </KeyboardAvoidingView>
      </RNModal>

      {/* Read-only price list resolved for THIS client (tier > state > base). */}
      {/* Mark as sent — pick the date it actually went out. */}
      <RNModal visible={markSentDate !== null} transparent animationType="fade" onRequestClose={() => setMarkSentDate(null)}>
        <View className="flex-1 justify-end">
          <Pressable onPress={() => setMarkSentDate(null)} style={SHEET_BACKDROP} />
          <View className="bg-card rounded-t-3xl pt-3 pb-10 px-5 gap-4" style={sheetSides}>
            <View className="items-center"><View className="w-10 h-1 bg-border rounded-full" /></View>
            <View className="flex-row items-center justify-between">
              <Text className="text-xl font-bold text-ink">{tInv.markSent}</Text>
              <Pressable onPress={() => setMarkSentDate(null)} hitSlop={10} className="p-1 -mr-1 active:opacity-60">
                <X size={24} color={c.faint} />
              </Pressable>
            </View>
            <Text className="text-sm text-muted">{tInv.markSentDateHint}</Text>
            <DatePicker label={tInv.markSentDateLabel} value={markSentDate ?? ''} onChange={setMarkSentDate} max={todayLocalISO()} />
            <Pressable onPress={() => { const d = markSentDate || todayLocalISO(); setMarkSentDate(null); void updateStatus('sent', d); }}
              className="bg-primary rounded-xl py-3.5 items-center active:opacity-80">
              <Text className="text-white font-semibold text-base">{tInv.markSent}</Text>
            </Pressable>
          </View>
        </View>
      </RNModal>

      <RNModal visible={pricesOpen} transparent animationType="fade" onRequestClose={() => setPricesOpen(false)}>
        <View className="flex-1 justify-end">
          <Pressable onPress={() => setPricesOpen(false)} style={SHEET_BACKDROP} />
          <View className="bg-card rounded-t-3xl pt-3 pb-8" style={[{ maxHeight: '80%' }, sheetSides]}>
            <View className="items-center mb-2"><View className="w-10 h-1 bg-border rounded-full" /></View>
            <View className="flex-row items-center justify-between px-5 pb-3 border-b border-border-soft">
              <Text className="text-lg font-bold text-ink">{tInv.clientPrices.title}</Text>
              <Pressable onPress={() => setPricesOpen(false)} hitSlop={8}><X size={20} color={c.faint} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }}>
              {(() => {
                const items = priceItems.filter(p => p.active);
                // Same helper the price sheet uses, so the order here is the
                // order the user dragged into (migration 215). These two used
                // to disagree: one sorted alphabetically, this one used
                // whatever order the query happened to return.
                const ordered = groupPriceItemsByCategory(items, business?.price_section_order);
                let anyTier = false;
                const blocks = ordered.map(({ category: cat, items: arr }) => (
                  <View key={cat || '__none'} className="mb-4">
                    {cat ? (
                      <Text className="text-[11px] font-bold text-faint uppercase tracking-wide mb-1.5">{cat}</Text>
                    ) : null}
                    <View className="rounded-xl border border-border-soft overflow-hidden">
                      {arr.map((it, i) => {
                        const rate = applicableRate(it, { clientId: invClientId, state: clientState });
                        const tierHit = !!(invClientId && it.clientRates && Number.isFinite(it.clientRates[invClientId]));
                        if (tierHit) anyTier = true;
                        return (
                          <View key={it.id} className={`flex-row items-center justify-between gap-3 px-3 py-2.5 ${i > 0 ? 'border-t border-border-soft' : ''}`}>
                            <Text className="text-sm text-ink flex-1" numberOfLines={1}>{it.isAddon ? '+ ' : ''}{it.name}</Text>
                            <Text className={`text-sm font-semibold ${tierHit ? 'text-primary' : 'text-ink'}`}>
                              ${formatNumberGrouped(rate)}
                              <Text className="text-xs font-normal text-muted">
                                {it.pricingMode === 'per_unit' ? `/${it.unitLabel || 'u'}` : ` (${tInv.clientPrices.flatWord})`}
                              </Text>
                              {tierHit ? ' *' : ''}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ));
                return (
                  <>
                    {blocks}
                    {anyTier ? <Text className="text-[11px] text-primary">* {tInv.clientPrices.tierNote}</Text> : null}
                  </>
                );
              })()}
            </ScrollView>
          </View>
        </View>
      </RNModal>

      {/* Payment photo viewer */}
      <RNModal visible={!!viewPhoto} transparent animationType="fade" onRequestClose={() => setViewPhoto(null)}>
        {/* Gesture handlers inside an RN Modal need their own root view. */}
        <GestureHandlerRootView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.95)', paddingLeft: insets.left, paddingRight: insets.right }}>
          {/* Tap-to-close lives on an absolute sibling BEHIND the image rather
              than wrapping it: wrapping would swallow the pinch and pan the
              zoomable view needs. Taps in the margins still close. */}
          <Pressable
            onPress={() => setViewPhoto(null)}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
          {viewPhoto ? (() => {
            // ZoomableView, same as the job-photos viewer: pinch to zoom, pan
            // while zoomed, double-tap. The old version
            // toggled a fixed 2.2x scale with no panning, so a check number in
            // a corner was unreachable — the whole reason to zoom a photo of a
            // cheque.
            //
            // Rotation-aware sizing: at 90/270 the on-screen footprint is the
            // box's swapped dimensions, so the box is sized swapped to keep the
            // rotated image inside the viewport.
            const r = viewPhoto.rotation % 360;
            const swap = r === 90 || r === 270;
            return (
              <ZoomableView width={photoViewW} height={photoViewH}>
                <Image
                  source={{ uri: viewPhoto.url }}
                  resizeMode="contain"
                  style={{
                    width: swap ? photoViewH : photoViewW,
                    height: swap ? photoViewW : photoViewH,
                    transform: [{ rotate: `${r}deg` }],
                  }}
                />
              </ZoomableView>
            );
          })() : null}
          {/* Solid dark pills (not see-through) so they show on a white check.
              Rotate stays at the bottom for the thumb; X goes top-right where people look for it. */}
          <View className="absolute bottom-12 flex-row justify-center" style={{ left: insets.left, right: insets.right }}>
            <Pressable
              onPress={() => void rotateViewPhoto()}
              className="flex-row items-center gap-2 px-5 py-3 rounded-full active:opacity-80"
              // Lighter than the backdrop + hairline border, so the bar reads on black too (pinch zooms on phones).
              style={{ backgroundColor: 'rgba(45,45,48,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' }}
            >
              <RotateCw size={18} color="#FFFFFF" />
              <Text className="text-white text-sm font-semibold">90°</Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => setViewPhoto(null)}
            hitSlop={8}
            accessibilityLabel="Close"
            className="w-11 h-11 items-center justify-center rounded-full active:opacity-80"
            style={{ position: 'absolute', top: insets.top + 8, right: insets.right + 16, backgroundColor: 'rgba(45,45,48,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' }}
          >
            <X size={20} color="#FFFFFF" />
          </Pressable>
        </GestureHandlerRootView>
      </RNModal>

      {/* Autoname: "reading photos" pill, then the old → new names sheet (RNModal contract: backdrop first, card sibling). */}
      {autoReading ? (
        <View pointerEvents="none" className="absolute left-0 right-0 items-center" style={{ bottom: insets.bottom + 90 }}>
          <View className="flex-row items-center gap-2 px-4 py-2.5 rounded-full"
            style={{ backgroundColor: 'rgba(45,45,48,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' }}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text className="text-white text-sm font-medium">{tInv.autonameReading}</Text>
          </View>
        </View>
      ) : null}
      <RNModal visible={!!autoProps} transparent animationType="fade" onRequestClose={() => setAutoProps(null)}>
        <View className="flex-1 justify-end">
          <Pressable onPress={() => setAutoProps(null)} style={SHEET_BACKDROP} />
          <View className="bg-card rounded-t-3xl px-5 pt-3" style={[autoSides, { maxHeight: '85%', paddingBottom: insets.bottom + 16 }]}>
            <View className="items-center mb-3"><View className="w-10 h-1 bg-border rounded-full" /></View>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-bold text-ink">{tInv.autonamePreviewTitle}</Text>
              <Pressable onPress={() => setAutoProps(null)} hitSlop={8} className="p-1.5 rounded-lg active:bg-border-soft">
                <X size={20} color={c.muted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>
              {(autoProps ?? []).map((p) => {
                const on = autoPick.has(p.jobId);
                return (
                  <Pressable key={p.jobId}
                    onPress={() => setAutoPick((prev) => { const n = new Set(prev); if (n.has(p.jobId)) n.delete(p.jobId); else n.add(p.jobId); return n; })}
                    className="flex-row items-start gap-3 p-3 rounded-xl border active:opacity-80"
                    style={{ borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primary + '12' : 'transparent' }}>
                    <View className="w-5 h-5 mt-0.5 rounded-md items-center justify-center border"
                      style={{ borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primary : 'transparent' }}>
                      {on ? <Check size={14} color="#FFFFFF" /> : null}
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text className="text-xs text-faint line-through" numberOfLines={1}>{p.from || '—'}</Text>
                      <Text className="text-sm font-semibold text-ink mt-0.5">{p.to}</Text>
                      {p.fromPhoto ? (
                        <View className="flex-row items-center gap-1 mt-1">
                          <Camera size={11} color={c.primary} />
                          <Text className="text-[11px] font-semibold" style={{ color: c.primary }}>{tInv.autonameFromPhoto}</Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            <PressableScale scaleTo={0.97} onPress={() => void applyAutoname()} disabled={autoPick.size === 0}
              className="mt-4 py-3.5 rounded-2xl items-center bg-primary" style={{ opacity: autoPick.size === 0 ? 0.5 : 1 }}>
              <Text className="text-base font-semibold text-white">{tInv.autonameApply.replace('{{count}}', String(autoPick.size))}</Text>
            </PressableScale>
          </View>
        </View>
      </RNModal>

      {confirmSheet}
    </SafeAreaView>
  );
}
