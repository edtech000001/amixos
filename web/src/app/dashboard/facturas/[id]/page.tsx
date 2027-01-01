'use client';

export const dynamic = 'force-dynamic';

import { InvoiceCommissionCard } from '@/components/invoices/InvoiceCommissionCard';
import { customEmail, fetchEmailTemplates } from '@amixos/shared/lib/emailTemplates';
import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { buildInvoiceHtml, buildInvoiceViewModel } from '@amixos/shared/lib/invoiceTemplate';
import { trySendViaGmail } from '@amixos/shared/lib/gmailSend';
import { useDataChanged } from '@/lib/dataChanged';
import { ZoomControls } from '@/components/ui/ZoomControls';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createSupabaseClient } from '@/lib/supabase';
import { useMarkEntityNotificationsRead } from '@amixos/shared/lib/notifications';
import { useApp } from '@/lib/AppContext';
import { swrRead, swrWrite } from '@amixos/shared/lib/swrCache';
import { Camera, Check, Plus, RotateCw, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useLang } from '@/i18n/LangProvider';
import { memberNameMap } from '@amixos/shared/lib/memberNames';
import { confirm, alertMessage } from '@amixos/shared/ui/confirmBus';
import { localizeTemplates } from '@amixos/shared/lib/fieldTemplates';
import {
  InvoiceDetailScreen,
  type InvoiceDetail,
  type InvoicePaymentRow,
} from '@amixos/shared/screens/dashboard/InvoiceDetailScreen';
import type { InvoiceLang } from '@amixos/shared';
import { logAudit } from '@amixos/shared/lib/audit';
import { renderInvoiceEmail } from '@amixos/shared/lib/invoiceEmail';
import { can } from '@amixos/shared/lib/permissions';
import { activeBillThrough, billThroughTargets } from '@amixos/shared/lib/invoiceBillThrough';
import { resolveLineDescriptions } from '@amixos/shared/lib/invoiceTemplate';
import { BillThroughModal } from '@/components/invoices/BillThroughModal';
import { LinkExistingModal } from '@/components/invoices/LinkExistingModal';
import { resolveConfig, type InvoiceBranding } from '@amixos/shared/lib/invoiceTemplate';
import { signedUrl } from '@amixos/shared/lib/storageUrls';
import { INVOICE_PAYMENT_BUCKET, paymentPhotoPath } from '@amixos/shared/lib/invoicePayments';
import { autonameEnabled, buildAutonameProposals, fetchBuildSheetReads, applyAutonameRenames, type AutonameJob, type AutonameProposal } from '@amixos/shared/lib/autoname';
import { sortInvoiceLinesByDate, unpricedLineCount, detectLineSortDirection, setLineItemExcluded, removeJobFromInvoice, moveJobToInvoice, addJobsToInvoice, rebuildInvoiceLineItems, addManualLineItem, removeLineItemAt, updateLineItemAt, linkLineToJob, autopriceInvoice, AUTOPRICE_SKIP, normStateCode, type AutopriceAmbiguous, type InvoiceLineItem } from '@amixos/shared/lib/invoicing';
import { addonChoices, currentAddonIds, toggledRate, toggleInlineFlat, foldedFlat, addonSave } from '@amixos/shared/lib/lineAddons';
import { applicableRate, priceItemLabel, rowToPriceSheetItem, groupPriceItemsByCategory, type PriceSheetItem, type PriceSheetRow } from '@amixos/shared/lib/priceSheet';
import { fetchClientOwnEmails, resolveClientRecipients, joinRecipients } from '@amixos/shared/lib/clientRecipients';
import { offerIssueDateToday } from '@amixos/shared/lib/invoiceIssueDate';
import { JobPreviewSheet } from '@amixos/shared/screens/dashboard/JobPreviewSheet';
import { InvoiceRemindersCard } from '@amixos/shared/screens/dashboard/InvoiceRemindersCard';
import { addInvoiceReminder } from '@amixos/shared/lib/invoiceReminders';
import { formatDateLong, formatNumberGrouped, formatMoneyInput, padMoney, todayLocalISO } from '@amixos/shared/lib/format';
import { usePasteImage } from '@/lib/usePasteImage';
import { PasteHint } from '@/components/ui/PasteHint';
import { secureShareToken } from '@amixos/shared/lib/shareToken';
import { normalizeImageFile } from '@/lib/imageFile';
import { resizeToJpeg } from '@/lib/photoUpload';

// Check first — the default and most common method for these businesses.
const PAY_METHODS = ['check', 'cash', 'card', 'transfer', 'zelle', 'cashapp', 'venmo', 'paypal', 'moneyOrder', 'other'] as const;
const DEFAULT_PAY_METHOD = 'check';
type PayMethodKey = (typeof PAY_METHODS)[number];

const genToken = () => secureShareToken();

// Escape user-controlled text before it goes into an innerHTML template, so a
// value like an invoice number can't inject markup. The surrounding template
// (translation string with static <strong>) stays trusted.
const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string),
  );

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

export default function FacturaDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const router = useRouter();
  // Seeing the invoice clears its unread alerts, however you got here.
  useMarkEntityNotificationsRead(createSupabaseClient(), 'invoice', id);
  const searchParams = useSearchParams();
  // ?from=job&job=… or ?from=client&client=… → back returns to that job/client
  // instead of the invoice list.
  const fromParam = searchParams.get('from');
  const fromJobId = fromParam === 'job' ? searchParams.get('job') : null;
  const fromClientId = fromParam === 'client' ? searchParams.get('client') : null;
  const goBack = () => router.push(
    fromJobId ? `/dashboard/trabajos/${fromJobId}`
      : fromClientId ? `/dashboard/clientes/${fromClientId}`
      : '/dashboard/facturas',
  );
  const supabase = createSupabaseClient();
  const { business, currentRole, businesses, roles, setActiveBusiness } = useApp();
  // "Bill through another company" modal (migration 240).
  const [billThroughOpen, setBillThroughOpen] = useState(false);
  const [linkExistingOpen, setLinkExistingOpen] = useState(false);
  const { t: full, locale } = useLang();
  const tInv = full.dashboard.invoices;
  const tc = full.common;
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  // user_id → display name, for the "created by / edited by" lines
  // (migration 150 stamps created_by/updated_by at the DB level).
  const [nameById, setNameById] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!business) return;
    void memberNameMap(supabase, business.id).then(setNameById);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [invoiceConfigRaw, setInvoiceConfigRaw] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  // Payment ledger (invoice_payments): "Mark paid" opens a dialog recording
  // amount + method + date; partial amounts keep status 'sent' with a balance.
  const [payments, setPayments] = useState<InvoicePaymentRow[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethodKey, setPayMethodKey] = useState<PayMethodKey>(DEFAULT_PAY_METHOD);
  const [payMethodOther, setPayMethodOther] = useState('');
  const [payDate, setPayDate] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [delPayment, setDelPayment] = useState<InvoicePaymentRow | null>(null);
  // Set → the payment sheet edits this row instead of inserting a new one.
  const [payEditId, setPayEditId] = useState<string | null>(null);
  const [undoPaidOpen, setUndoPaidOpen] = useState(false);
  // Optional payment photo (e.g. a check picture). `payPhotoFile` = a newly
  // chosen file (pending upload); `payPhotoPath` = the stored path when editing;
  // `payPhotoExistingUrl` = the signed URL to preview it. Viewer = tapped photo.

  // Best-effort Storage cleanup. SQL triggers can no longer delete storage
  // objects (storage.protect_delete), so every point where a payment photo
  // loses its last reference removes the file via the Storage API instead.
  const removePaymentPhotos = (paths: Array<string | null | undefined>) => {
    const clean = paths.filter((p): p is string => !!p);
    if (clean.length) void supabase.storage.from(INVOICE_PAYMENT_BUCKET).remove(clean).then(() => {}, () => {});
  };
  const [payPhotoFile, setPayPhotoFile] = useState<File | null>(null);
  const [payPhotoPath, setPayPhotoPath] = useState<string | null>(null);
  const [payPhotoExistingUrl, setPayPhotoExistingUrl] = useState<string | null>(null);
  // True once an existing photo is removed — otherwise we OMIT photo_path so
  // payments still record where migration 174 hasn't been applied yet.
  const [payPhotoRemoved, setPayPhotoRemoved] = useState(false);
  // Ctrl/Cmd+V while the payment sheet is open attaches a copied image — a
  // check someone texted you never has to be saved to disk first.
  usePasteImage(payOpen, files =>
    void normalizeImageFile(files[0]).then(f => { setPayPhotoFile(f); setPayPhotoRemoved(false); }));
  // Full-screen payment-photo viewer: id + rotation ride along so the rotate
  // button can persist (invoice_payments.photo_rotation, migration 190).
  const [viewPhoto, setViewPhoto] = useState<{ id: string; url: string; rotation: number } | null>(null);
  useEscapeKey(!!viewPhoto, () => setViewPhoto(null));
  const [viewZoom, setViewZoom] = useState(1);
  const rotateViewPhoto = async () => {
    if (!viewPhoto) return;
    const next = (viewPhoto.rotation + 90) % 360;
    setViewPhoto({ ...viewPhoto, rotation: next });
    setPayments(prev => prev.map(p => (p.id === viewPhoto.id ? { ...p, photoRotation: next } : p)));
    await supabase.from('invoice_payments').update({ photo_rotation: next }).eq('id', viewPhoto.id);
  };

  // ── Jobs attached to this invoice (Phase 2 management) ──────────────
  const tj = full.dashboard.jobs;
  const itemTypeLabels = {
    labor: tj.new.itemTypeLabor,
    material: tj.new.itemTypeMaterial,
    equipment: tj.new.itemTypeEquipment,
    other: tj.new.itemTypeOther,
  };
  const [attachedJobs, setAttachedJobs] = useState<{ id: string; title: string; status: string; job_state?: string | null; scheduled_date?: string | null }[]>([]);
  const [invClientId, setInvClientId] = useState<string | null>(null);
  // Autoprice: active price-sheet items + the invoice client's tier.
  const [priceItems, setPriceItems] = useState<PriceSheetItem[]>([]);
  const [clientState, setClientState] = useState<string | null>(null);
  // Read-only "prices for this client" sheet (tier + state resolved rates).
  const [pricesOpen, setPricesOpen] = useState(false);
  // lg breakpoint: prices dock beside the invoice instead of a modal.
  const [pricesDocked, setPricesDocked] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setPricesDocked(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  const [showInvVerify, setShowInvVerify] = useState(false);
  // Autoprice tie picker: lines that matched 2+ prices, + the user's choices.
  const [ambiguous, setAmbiguous] = useState<AutopriceAmbiguous[] | null>(null);
  const [linePicks, setLinePicks] = useState<Record<number, string>>({});
  const [previewJobId, setPreviewJobId] = useState<string | null>(null);
  const [jobBusy, setJobBusy] = useState(false);
  const [moveJobId, setMoveJobId] = useState<string | null>(null);
  const [moveTargets, setMoveTargets] = useState<{ id: string; invoice_number: string }[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  // When set, the job picker is in "link" mode for this line index (associate an
  // imported/manual line with a job) instead of adding new job lines.
  const [linkIndex, setLinkIndex] = useState<number | null>(null);
  const [addCandidates, setAddCandidates] = useState<{ id: string; title: string; externalRef: string | null; scheduled_date: string | null; client_id: string | null; clientName: string }[]>([]);
  const [addSearch, setAddSearch] = useState('');
  const [addPicked, setAddPicked] = useState<Set<string>>(new Set());
  const [manualDesc, setManualDesc] = useState('');
  const [manualQty, setManualQty] = useState('1');
  const [manualRate, setManualRate] = useState('');
  // Optional "date performed" for manual lines (YYYY-MM-DD).
  const [manualDate, setManualDate] = useState('');

  // Amount input filter: digits + decimals + one optional leading minus, so a
  // manual line can be a deduction (e.g. "-500" to reduce the total).
  const cleanAmount = (v: string) => v.replace(/[^0-9.-]/g, '').replace(/(?!^)-/g, '');

  // Edit-a-manual-line state.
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

  const removeManual = async (index: number) => {
    if (!(await confirm({ message: tInv.jobsSection.removeItemConfirm, destructive: true }))) return;
    setJobBusy(true);
    await removeLineItemAt(supabase, { invoiceId: id, index });
    await reloadInvoice();
    setJobBusy(false);
  };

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
    setEditIndex(null);
    await reloadInvoice();
    setJobBusy(false);
  };

  const loadJobs = useCallback(async () => {
    const { data } = await supabase
      .from('jobs')
      .select('id, title, status, job_state, scheduled_date')
      .eq('invoice_id', id)
      .order('created_at');
    setAttachedJobs((data ?? []) as { id: string; title: string; status: string; job_state?: string | null; scheduled_date?: string | null }[]);
  }, [id, supabase]);

  // Re-fetch the invoice row (after a job add/remove/move changes totals).

  // Autoname (gated pilot): normalize the linked jobs' titles from their
  // description/repair-type keywords, then keep the stored line-item
  // descriptions (the printed document) in step.
  // Autoname: read build sheets in the job photos (AI, server-side), then
  // show old → new names; nothing is renamed until the user applies.
  const [autoProps, setAutoProps] = useState<AutonameProposal[] | null>(null);
  const [autoPick, setAutoPick] = useState<Set<string>>(new Set());
  const [autoReading, setAutoReading] = useState(false);
  const runAutoname = async () => {
    if (!invoice || !business) return;
    setJobBusy(true);
    setAutoReading(true);
    try {
      const jobIds = Array.from(new Set(invoice.lineItems.map(li => li.job_id).filter((x): x is string => !!x)));
      const [{ data }, sheets] = await Promise.all([
        jobIds.length ? supabase.from('jobs').select('id, title, description, custom_fields').in('id', jobIds) : Promise.resolve({ data: [] }),
        fetchBuildSheetReads(getApiBaseUrl(), await getJwt(), business.id, jobIds),
      ]);
      const proposals = buildAutonameProposals((data ?? []) as AutonameJob[], sheets.reads);
      if (sheets.consent) void alertMessage({ message: tInv.autonameConsent });
      if (proposals.length === 0) { if (!sheets.consent) void alertMessage({ message: tInv.autonameNone }); return; }
      setAutoPick(new Set(proposals.map(p => p.jobId)));
      setAutoProps(proposals);
    } finally {
      setAutoReading(false);
      setJobBusy(false);
    }
  };
  const applyAutoname = async () => {
    if (!autoProps || !business || !invoice) return;
    const renames = new Map(autoProps.filter(p => autoPick.has(p.jobId)).map(p => [p.jobId, p.to]));
    setAutoProps(null);
    if (renames.size === 0) return;
    setJobBusy(true);
    try {
      await applyAutonameRenames(supabase, id, renames);
      void logAudit(supabase, business.id, 'invoice.autoname', 'invoice', id, { invoice_number: invoice.invoiceNumber, renamed: renames.size });
      await reloadInvoice();
      void alertMessage({ message: tInv.autonameDone.replace('{{count}}', String(renames.size)) });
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
  const jobDates = useMemo(
    () => new Map(attachedJobs.filter(j => j.scheduled_date).map(j => [j.id, j.scheduled_date as string])),
    [attachedJobs],
  );
  const sortLinesDir = useMemo(
    () => (invoice ? detectLineSortDirection(invoice.lineItems, jobDates) : null),
    [invoice, jobDates],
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
  }, [id, supabase, loadJobs]);
  // Ami saved something (e.g. edited this invoice) — reload it.
  useDataChanged(['ami'], () => { void reloadInvoice(); }, true);

  // Load active price-sheet items (for the Autoprice button).
  useEffect(() => {
    if (!business) return;
    void supabase.from('price_sheet_items')
      .select('id, name, category, pricing_mode, unit_label, rate, state_rates, client_rates, match_terms, is_addon, addon_inline, sort_order, active')
      .eq('business_id', business.id).eq('active', true)
      .then(({ data }: { data: PriceSheetRow[] | null }) => setPriceItems((data ?? []).map(rowToPriceSheetItem)));
  }, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // The invoice client's price tier (for tier-aware autopricing).
  useEffect(() => {
    if (!invClientId) { setClientState(null); return; }
    void supabase.from('clients').select('state').eq('id', invClientId).single()
      .then(({ data }: { data: { state: string | null } | null }) => setClientState(data?.state ?? null));
  }, [invClientId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset every line to unpriced ($0) so Autoprice can re-run clean — e.g. after
  // adding a state-specific price. Autoprice skips already-priced lines, so this
  // is the "clear the units first" step.
  const clearPrices = async () => {
    if (!(await confirm({ message: tInv.jobsSection.clearPricesConfirm, destructive: true }))) return;
    await rebuildInvoiceLineItems(supabase, { invoiceId: id, itemTypeLabels, hideItemTypes: business?.job_item_types_enabled === false, qtyField: business?.invoice_qty_field, force: true });
    await reloadInvoice();
  };

  const runAutoprice = async (picks?: Record<number, string>) => {
    if (!priceItems.length) return;
    const res = await autopriceInvoice(supabase, { invoiceId: id, items: priceItems, clientId: invClientId, qtyField: business?.invoice_qty_field, picks });
    if (res.matched) { setShowInvVerify(true); await reloadInvoice(); }
    // Lines that tied between 2+ prices → let the user pick which one.
    if (res.ambiguous.length) { setAmbiguous(res.ambiguous); setLinePicks({}); return; }
    setAmbiguous(null);
    if (res.matched) return;
    // Everything ambiguous was deliberately skipped — nothing to report.
    if (res.skipped > 0) return;
    if (res.alreadyPriced > 0) void alertMessage({ message: tj.detail.autopriceAlreadyPriced });
    // Show the exact text we searched so the user can see which word to add a
    // match term for (and it reveals whether the job's description reached us).
    else void alertMessage({ message: `${tj.detail.autopriceNoMatch}\n\n(${priceItems.length} price items loaded)${res.unmatched.length ? `\n${res.unmatched.map(u => `• ${u}`).join('\n')}` : ''}` });
  };

  const fetchInvoiceRow = async () => {
    const { data } = await supabase
      .from('invoices')
      .select('id, status, line_items, tax_rate, discount, invoice_number, client_id')
      .eq('id', id)
      .single();
    return data as { id: string; status: string; line_items: unknown; tax_rate: number; discount: number; invoice_number: string; client_id: string | null } | null;
  };

  const removeJob = async (jobId: string) => {
    const inv = await fetchInvoiceRow();
    if (!inv) return;
    const sentOrPaid = ['sent', 'paid', 'overdue'].includes(inv.status);
    if (!(await confirm({ message: sentOrPaid ? tj.detail.unInvoiceSentWarning : tj.detail.unInvoiceConfirm, destructive: true }))) return;
    setJobBusy(true);
    const { remaining } = await removeJobFromInvoice(supabase, {
      jobId,
      invoice: { id: inv.id, line_items: inv.line_items as never, tax_rate: inv.tax_rate, discount: inv.discount },
    });
    if (remaining === 0 && (await confirm({ message: tj.detail.unInvoiceDeleteEmpty.replace('{{number}}', inv.invoice_number), destructive: true }))) {
      await supabase.from('invoices').delete().eq('id', inv.id);
      setJobBusy(false);
      router.push('/dashboard/facturas');
      return;
    }
    await reloadInvoice();
    setJobBusy(false);
  };

  const openMove = async (jobId: string) => {
    const { data } = await supabase
      .from('invoices')
      .select('id, invoice_number')
      .eq('business_id', business!.id)
      .eq('status', 'draft')
      .eq('client_id', invClientId)
      .neq('id', id);
    setMoveTargets((data ?? []) as { id: string; invoice_number: string }[]);
    setMoveJobId(jobId);
  };

  const doMove = async (targetId: string) => {
    if (!moveJobId) return;
    setJobBusy(true);
    const [from, to] = await Promise.all([
      fetchInvoiceRow(),
      supabase.from('invoices').select('id, line_items, tax_rate, discount').eq('id', targetId).single().then(r => r.data),
    ]);
    if (from && to) {
      await moveJobToInvoice(supabase, {
        jobId: moveJobId,
        from: { id: from.id, line_items: from.line_items as never, tax_rate: from.tax_rate, discount: from.discount },
        to: { id: (to as { id: string }).id, line_items: (to as { line_items: unknown }).line_items as never, tax_rate: (to as { tax_rate: number }).tax_rate, discount: (to as { discount: number }).discount },
      });
    }
    setMoveJobId(null);
    await reloadInvoice();
    setJobBusy(false);
  };

  // Load addable jobs (completed + not yet on an invoice). With no search, show
  // this invoice's client only (the common case). When searching, span ALL
  // clients by title so any job is findable — sorted same-client first, then
  // most recent. Capped at 50 to stay light.
  const loadAddCandidates = async (term: string) => {
    let q = supabase
      .from('jobs')
      .select('id, title, external_ref, scheduled_date, client_id, clients(first_name, last_name, company)')
      .eq('business_id', business!.id)
      .eq('status', 'completed')
      .is('invoice_id', null);
    const t = term.trim();
    if (t) {
      // Match the job title OR the imported Project ID (external_ref, e.g.
      // "Proyecto-614e1cef"). Strip chars that would break PostgREST's or-filter.
      const safe = t.replace(/[,()*]/g, ' ').trim();
      q = q.or(`title.ilike.*${safe}*,external_ref.ilike.*${safe}*`);
    } else if (invClientId) q = q.eq('client_id', invClientId);
    const { data } = await q.order('scheduled_date', { ascending: false }).limit(50);
    const rows = ((data ?? []) as { id: string; title: string; external_ref: string | null; scheduled_date: string | null; client_id: string | null; clients: { first_name: string | null; last_name: string | null; company: string | null } | null }[]).map(j => ({
      id: j.id,
      title: j.title,
      externalRef: j.external_ref,
      scheduled_date: j.scheduled_date,
      client_id: j.client_id,
      clientName: (j.clients?.company || `${j.clients?.first_name ?? ''} ${j.clients?.last_name ?? ''}`.trim()) || '',
    }));
    // Same-client first (stable sort keeps the date-desc order within a group).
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

  // Link an imported/manual line (by index) to an existing job — opens the same
  // job picker in single-select "link" mode.
  const openLink = async (index: number) => {
    setLinkIndex(index);
    setAddSearch('');
    await loadAddCandidates('');
    setAddPicked(new Set());
    setAddOpen(true);
  };

  const closeAdd = () => { setAddOpen(false); setLinkIndex(null); setManualDate(''); };

  // Re-query as the search term changes (debounced) while the picker is open.
  useEffect(() => {
    if (!addOpen) return;
    const h = setTimeout(() => { void loadAddCandidates(addSearch); }, 250);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addSearch, addOpen]);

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

  const loadPayments = async () => {
    const { data } = await supabase
      .from('invoice_payments')
      .select('id, amount, method, paid_on, photo_path, photo_rotation')
      .eq('invoice_id', id)
      .order('paid_on')
      .order('created_at');
    const rows = (data ?? []) as { id: string; amount: number; method: string | null; paid_on: string; photo_path: string | null; photo_rotation: number | null }[];
    const signed = await Promise.all(
      rows.map(r => (r.photo_path ? signedUrl(supabase, r.photo_path).catch(() => null) : Promise.resolve(null))),
    );
    setPayments(rows.map((r, i) => ({ id: r.id, amount: r.amount, method: r.method, paidOn: r.paid_on, photoPath: r.photo_path, photoUrl: signed[i], photoRotation: r.photo_rotation ?? 0 })));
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
      // Sync a draft invoice's line items with its jobs' current items first,
      // so amounts reflect items added after the invoice was created.
      await rebuildInvoiceLineItems(supabase, { invoiceId: id, itemTypeLabels, hideItemTypes: business?.job_item_types_enabled === false, qtyField: business?.invoice_qty_field });
      const [{ data }, { data: tpls }] = await Promise.all([
        supabase.from('invoices')
          .select('*, clients(id, first_name, last_name, email, email_office, email_home, phone_cell, company, address, city, state, zip_code), invoice_clients(clients(id, first_name, last_name, email, email_office, email_home, phone_cell, company, address, city, state, zip_code))')
          .eq('id', id)
          .single(),
        supabase.from('invoice_field_templates')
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
    return n === 0 || confirm({ message: tInv.jobsSection.unpricedConfirm.replace('{{n}}', String(n)), confirmText: tInv.jobsSection.unpricedContinue });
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
    if (status === 'total_loss' && !(await confirm({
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
    if (business) {
      void logAudit(supabase, business.id, status === 'paid' ? 'invoice.paid' : status === 'sent' ? 'invoice.sent' : 'invoice.unsent', 'invoice', id, {
        invoice_number: invoice?.invoiceNumber,
      });
    }
    setInvoice(prev => prev ? { ...prev, status, ...(status === 'sent' ? { sentAt: sentIso } : {}) } : prev);
    setUpdating(false);
  };

  const paymentMethodLabel = () =>
    payMethodKey === 'other' ? payMethodOther.trim() : tInv.payments.methods[payMethodKey];

  const openRecordPayment = () => {
    if (!invoice) return;
    const paid = payments.reduce((sum, p) => sum + p.amount, 0);
    const remaining = Math.max(0, invoice.totalAmount - paid);
    setPayEditId(null);
    setPayAmount(remaining > 0 ? String(Math.round(remaining * 100) / 100) : '');
    setPayMethodKey(DEFAULT_PAY_METHOD);
    setPayMethodOther('');
    setPayDate(todayLocalISO());
    setPayPhotoFile(null);
    setPayPhotoPath(null);
    setPayPhotoExistingUrl(null);
    setPayPhotoRemoved(false);
    setPayOpen(true);
  };

  const openEditPayment = (p: InvoicePaymentRow) => {
    const key = PAY_METHODS.find(k => tInv.payments.methods[k] === p.method);
    setPayEditId(p.id);
    setPayAmount(String(p.amount));
    setPayMethodKey(key ?? (p.method ? 'other' : DEFAULT_PAY_METHOD));
    setPayMethodOther(key || !p.method ? '' : p.method);
    setPayDate(p.paidOn);
    setPayPhotoFile(null);
    setPayPhotoPath(p.photoPath ?? null);
    setPayPhotoExistingUrl(p.photoUrl ?? null);
    setPayPhotoRemoved(false);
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
      setInvoice(prev => prev ? { ...prev, status: 'paid' } : prev);
    } else if (!fullyPaid && invoice.status === 'paid') {
      await supabase.from('invoices')
        .update({ status: 'sent', paid_at: null, payment_method: methods.join(', ') || null })
        .eq('id', id);
      setInvoice(prev => prev ? { ...prev, status: 'sent' } : prev);
    } else {
      await supabase.from('invoices').update({ payment_method: methods.join(', ') || null }).eq('id', id);
    }
  };

  const submitPayment = async () => {
    if (!business || !invoice) return;
    const amount = parseFloat(payAmount);
    if (!Number.isFinite(amount) || amount < 0) return;
    setPayBusy(true);
    const method = paymentMethodLabel() || null;
    // Upload a newly-chosen photo; keep the existing path otherwise.
    let photoPath: string | null = payPhotoPath;
    if (payPhotoFile) {
      try {
        const uid = crypto.randomUUID();
        const path = paymentPhotoPath(business.id, uid);
        // Pasted images arrive as full-size PNGs (10-30 MB) — shrink like mobile does, still sharp enough to read a check.
        const body = payPhotoFile.size > 1_500_000 ? (await resizeToJpeg(payPhotoFile, 2400, 0.85)) ?? payPhotoFile : payPhotoFile;
        const { error: upErr } = await supabase.storage.from(INVOICE_PAYMENT_BUCKET).upload(path, body, { upsert: false, contentType: body.type || 'image/jpeg' });
        if (!upErr) photoPath = path;
        else void alertMessage({ message: `No se pudo subir la foto (el pago se guarda sin ella): ${upErr.message}` });
      } catch {
        // The payment still records — but say so, or a broken upload path can
        // silently eat every check photo (exactly what happened pre-190).
        void alertMessage({ message: 'No se pudo subir la foto (el pago se guarda sin ella).' });
      }
    }
    // Only touch photo_path when a photo was added or removed this session, so
    // payments still save where migration 174 isn't applied yet.
    const writePhoto = !!payPhotoFile || payPhotoRemoved;
    if (payEditId) {
      // Previous photo from the ROW (the remove handler nulls payPhotoPath).
      const prevPath = payments.find(pp => pp.id === payEditId)?.photoPath ?? null;
      const { error } = await supabase.from('invoice_payments')
        .update({ amount, method, paid_on: payDate || todayLocalISO(), ...(writePhoto ? { photo_path: photoPath } : {}) })
        .eq('id', payEditId);
      if (error) {
        // Row write failed after a successful upload → don't strand the file.
        if (photoPath && photoPath !== prevPath) removePaymentPhotos([photoPath]);
        setPayBusy(false); return;
      }
      if (writePhoto && prevPath && prevPath !== photoPath) removePaymentPhotos([prevPath]);
      await syncInvoiceToPayments(payments.map(p => p.id === payEditId ? { ...p, amount, method, paidOn: payDate } : p));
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
      setInvoice(prev => prev ? { ...prev, status: 'paid' } : prev);
    }
    void logAudit(supabase, business.id, 'invoice.payment', 'invoice', id, {
      invoice_number: invoice.invoiceNumber, amount, method, paid_in_full: fullyPaid,
    });
    await loadPayments();
    setPayOpen(false);
    setPayBusy(false);
  };

  const doDeletePayment = async () => {
    if (!business || !invoice || !delPayment) return;
    setPayBusy(true);
    await supabase.from('invoice_payments').delete().eq('id', delPayment.id);
    removePaymentPhotos([delPayment.photoPath]);
    const rest = payments.filter(p => p.id !== delPayment.id);
    const paid = rest.reduce((sum, p) => sum + p.amount, 0);
    const methods = Array.from(new Set(rest.map(p => p.method).filter(Boolean))) as string[];
    if (invoice.status === 'paid' && paid < invoice.totalAmount - 0.005) {
      // No longer covered — drop back to 'sent' so the balance is visible.
      await supabase.from('invoices')
        .update({ status: 'sent', paid_at: null, payment_method: methods.join(', ') || null })
        .eq('id', id);
      setInvoice(prev => prev ? { ...prev, status: 'sent' } : prev);
    } else {
      await supabase.from('invoices').update({ payment_method: methods.join(', ') || null }).eq('id', id);
    }
    void logAudit(supabase, business.id, 'invoice.payment_deleted', 'invoice', id, {
      invoice_number: invoice.invoiceNumber, amount: delPayment.amount, method: delPayment.method,
    });
    await loadPayments();
    setDelPayment(null);
    setPayBusy(false);
  };

  // Paid → sent: undoing "paid" means the recorded payments were a mistake,
  // so they're removed too (a single wrong partial has its own row delete).
  const undoPaid = async () => {
    if (!business || !invoice) return;
    setPayBusy(true);
    await supabase.from('invoice_payments').delete().eq('invoice_id', id);
    removePaymentPhotos(payments.map(p => p.photoPath));
    await supabase.from('invoices')
      .update({ status: 'sent', paid_at: null, payment_method: null })
      .eq('id', id);
    setInvoice(prev => prev ? { ...prev, status: 'sent' } : prev);
    void logAudit(supabase, business.id, 'invoice.unpaid', 'invoice', id, {
      invoice_number: invoice.invoiceNumber,
    });
    setPayments([]);
    setUndoPaidOpen(false);
    setPayBusy(false);
  };

  const deleteInvoice = async () => {
    if (!business || !invoice) return;
    setDeleting(true);
    setDeleteError('');
    void logAudit(supabase, business.id, 'invoice.deleted', 'invoice', id, {
      invoice_number: invoice.invoiceNumber,
      total_amount: invoice.totalAmount,
      status: invoice.status,
    });
    // Detach related jobs first (so the invoice can be deleted) AND revert them
    // to "completed" — otherwise they'd be stranded in the "invoiced" step with
    // no invoice. They reappear in the active list and can be re-invoiced.
    await supabase.from('jobs').update({ status: 'completed', invoice_id: null, invoiced_at: null }).eq('invoice_id', id);
    await supabase.from('invoice_clients').delete().eq('invoice_id', id);
    const { error } = await supabase.from('invoices').delete().eq('id', id);
    if (error) {
      setDeleteError(tInv.errorDelete);
      setDeleting(false);
      return;
    }
    // Payments cascade with the invoice — clear their photos too.
    removePaymentPhotos(payments.map(p => p.photoPath));
    router.push('/dashboard/facturas');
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
  // template config onto the invoice so restyling the default later never
  // changes an already-SENT invoice.
  //
  // While the invoice is still a DRAFT, (re)capture the CURRENT design every
  // time it's printed/shared/sent — a draft hasn't been delivered, so a stale
  // earlier snapshot (old theme, no logo-invert) must not stick: the emailed
  // PDF has to match what the owner sees now. Once sent, the snapshot is frozen
  // for good so a later restyle can't change a delivered invoice.
  const ensureShareToken = async (): Promise<string> => {
    const isDraft = invoice?.status === 'draft';
    const freezeConfig = isDraft
      ? resolveConfig(null, business?.invoice_template ?? null) // current live design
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

  const onPrint = async () => {
    const token = await ensureShareToken();
    window.open(`/${locale === 'en' ? 'invoice' : 'factura'}/${token}?print=1`, '_blank');
  };
  // "View invoice": the document exactly as the client receives it (also the
  // PDF's source) — check it before sending.
  const onViewInvoice = async () => {
    const token = await ensureShareToken();
    window.open(`/${locale === 'en' ? 'invoice' : 'factura'}/${token}`, '_blank');
  };
  const onShareLink = async () => {
    const token = await ensureShareToken();
    const url = `${window.location.origin}/${locale === 'en' ? 'invoice' : 'factura'}/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      void alertMessage({ message: tInv.linkCopied });
    } catch {
      window.prompt(tInv.linkCopied, url);
    }
  };

  // Email the invoice: open the mail client pre-filled with the client's
  // address + public link, then mark sent.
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
      const go = await confirm({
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
    const email = invoice.clients[0]?.email ?? '';
    // Auto-CC the client's contacts flagged "CC on invoices" (deduped, and
    // never the To address itself).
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
    if (!recipients.to.length) { void alertMessage({ message: tInv.sendNoEmail, destructive: true }); return; }
    const toParam = joinRecipients(recipients.to);
    const ccParam = recipients.cc.length ? `&cc=${encodeURIComponent(joinRecipients(recipients.cc))}` : '';
    const token = await ensureShareToken();
    const url = `${window.location.origin}/${locale === 'en' ? 'invoice' : 'factura'}/${token}`;
    // Delivery mode (Ajustes → Facturas → Email delivery). Default = PDF.
    // The browser's mailto can't carry attachments, so for PDF we open the
    // print/save-as-PDF view alongside the email for the user to attach.
    const delivery = business?.invoice_email_delivery || 'pdf';
    const includeLink = delivery === 'link' || delivery === 'both';
    const includePdf = delivery === 'pdf' || delivery === 'both';
    // Business's custom templates (Ajustes → Facturas → Email) win; blank
    // falls back to the localized default. {{tokens}} substituted here.
    const c = invoice.clients[0];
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
        client: c ? `${c.firstName} ${c.lastName}`.trim() : '',
        firstName: c?.firstName ?? '',
        lastName: c?.lastName ?? '',
        company: c?.company ?? '',
        business: business?.name ?? '',
        // Same formatter as the PDF — toFixed rounds 2.675 to 2.67, Intl to 2.68.
        total: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(invoice.totalAmount),
        dueDate: (moved ? moved.due_date : invoice.dueDate) ?? '',
      },
    });
    // Gmail connected → editable preview, sent from the user's own address with
    // the PDF attached (shared/src/lib/gmailSend.ts). 'mailapp' → old path below.
    if (business) {
      const datesNow = moved ? { issueDate: moved.issue_date, dueDate: moved.due_date } : {};
      const via = await trySendViaGmail({ apiBaseUrl: getApiBaseUrl(), getJwt }, {
        businessId: business.id, to: recipients.to, cc: recipients.cc, subject, body,
        attachment: includePdf ? {
          filename: invoice.invoiceNumber,
          html: () => buildInvoiceHtml(buildInvoiceViewModel(
            invoice.status === 'draft' ? resolveConfig(null, business.invoice_template ?? null) : templateConfig,
            { ...invoice, jobTitles: Object.fromEntries(attachedJobs.map(j => [j.id, j.title])), ...datesNow },
            branding,
          )),
        } : null,
      });
      if (via === 'cancel') { if (moved) await reloadInvoice(); return; }
      if (via === 'sent') {
        if (opts?.resend) await afterResend(); else await updateStatus('sent');
        if (moved) await reloadInvoice();
        return;
      }
    }
    // PDF (or both): open the printable view in a new tab so the user can save
    // the PDF and attach it (mailto can't attach files itself).
    if (includePdf) window.open(`/${locale === 'en' ? 'invoice' : 'factura'}/${token}?print=1`, '_blank');
    window.location.href = `mailto:${encodeURIComponent(toParam)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}${ccParam}`;
    if (opts?.resend) await afterResend();
    else await updateStatus('sent');
    if (moved) await reloadInvoice();
  };

  const canDelete = can.deleteInvoice(currentRole);
  const canEdit = can.editInvoice(currentRole);
  const billTargets = billThroughTargets(businesses, roles, business?.id);

  // "Ver precios" body — shared by the docked desktop panel and the small-
  // screen modal.
  const clientPricesBody = (
    <div className="flex flex-col gap-4">
      {(() => {
            const items = priceItems.filter(p => p.active);
            // Same helper the price sheet uses, so the order here is the order
            // the user dragged into (migration 215). These two used to
            // disagree: one sorted alphabetically, this one used whatever
            // order the query happened to return.
            const ordered = groupPriceItemsByCategory(items, business?.price_section_order);
            let anyTier = false;
            const blocks = ordered.map(({ category: cat, items: arr }) => (
              <div key={cat || '__none'}>
                {cat ? <p className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-1.5">{cat}</p> : null}
                <div className="rounded-xl border border-border-soft divide-y divide-border-soft">
                  {arr.map(it => {
                    const rate = applicableRate(it, { clientId: invClientId, state: clientState });
                    const tierHit = !!(invClientId && it.clientRates && Number.isFinite(it.clientRates[invClientId]));
                    if (tierHit) anyTier = true;
                    return (
                      <div key={it.id} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="text-sm text-ink truncate">{it.isAddon ? '+ ' : ''}{it.name}</span>
                        <span className={`text-sm font-semibold shrink-0 ${tierHit ? 'text-primary' : 'text-ink'}`}>
                          ${formatNumberGrouped(rate)}
                          <span className="text-xs font-normal text-muted">
                            {it.pricingMode === 'per_unit' ? `/${it.unitLabel || 'u'}` : ` (${tInv.clientPrices.flatWord})`}
                          </span>
                          {tierHit ? ' *' : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ));
            return (
              <>
                {blocks}
                {anyTier ? <p className="text-[11px] text-primary">* {tInv.clientPrices.tierNote}</p> : null}
              </>
            );
          })()}
    </div>
  );

  return (
    <div className="flex items-start">
    <div className="flex-1 min-w-0">
    <>
      <InvoiceDetailScreen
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
        onBack={goBack}
        onUpdateStatus={onScreenStatus}
        onPrint={onPrint}
        onViewInvoice={onViewInvoice}
        onShareLink={onShareLink}
        onEdit={invoice && canEdit ? () => router.push(`/dashboard/facturas/nueva?edit=${id}`) : undefined}
        onDuplicate={invoice && can.createInvoice(currentRole) ? () => router.push(`/dashboard/facturas/nueva?copy=${id}`) : undefined}
        onDelete={invoice && canDelete ? () => setDeleteOpen(true) : undefined}
        onAutoprice={invoice && canEdit && invoice.status === 'draft' && priceItems.length > 0 ? runAutoprice : undefined}
        onViewPrices={priceItems.some(p => p.active) ? () => setPricesOpen(true) : undefined}
        pricesPanelOpen={pricesOpen}
        onAutoname={autonameEnabled(business?.id) && canEdit ? runAutoname : undefined}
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
        onDeletePayment={canEdit ? setDelPayment : undefined}
        onViewPaymentPhoto={(p) => { if (p.photoUrl) { setViewZoom(1); setViewPhoto({ id: p.id, url: p.photoUrl, rotation: p.photoRotation ?? 0 }); } }}
        onUndoPaid={canEdit ? () => setUndoPaidOpen(true) : undefined}
        onClientPress={(clientId) => router.push(`/dashboard/clientes/${clientId}?from=invoice&invoice=${id}`)}
        jobTitles={Object.fromEntries(attachedJobs.map(j => [j.id, j.title]))}
        jobStates={Object.fromEntries(attachedJobs.filter(j => j.job_state).map(j => [j.id, j.job_state as string]))}
        jobDates={Object.fromEntries(attachedJobs.filter(j => j.scheduled_date).map(j => [j.id, j.scheduled_date as string]))}
        commissionSlot={business && invoice ? (
          <InvoiceCommissionCard supabase={supabase} businessId={business.id} invoiceId={id} refreshKey={`${invoice.status}`} />
        ) : null}
        remindersSlot={business && invoice ? (
          <InvoiceRemindersCard supabase={supabase} businessId={business.id} invoiceId={id} canEdit={canEdit} nameById={nameById} refreshToken={remindersToken} onSendReminder={() => sendInvoice({ reminder: true })} />
        ) : null}
        businessName={business?.name}
        onBillThrough={invoice && canEdit && billTargets.length > 0 ? () => setBillThroughOpen(true) : undefined}
        // Pair with an invoice the other company already billed by hand —
        // only while this one isn't linked yet.
        onLinkExisting={invoice && canEdit && billTargets.length > 0 && !activeBillThrough(invoice.billedThrough)
          ? () => setLinkExistingOpen(true) : undefined}
        onViewBilledThrough={(bizId, invId) => { setActiveBusiness(bizId); router.push(`/dashboard/facturas/${invId}`); }}
      />

      {business && invoice ? (
        <LinkExistingModal
          open={linkExistingOpen}
          onClose={() => setLinkExistingOpen(false)}
          sourceInvoiceId={id}
          targets={billTargets}
          onLinked={() => { void reloadInvoice(); }}
        />
      ) : null}

      {business && invoice ? (
        <BillThroughModal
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
          existingLink={activeBillThrough(invoice.billedThrough)}
          onOpenTarget={(bizId, invId) => {
            setBillThroughOpen(false);
            setActiveBusiness(bizId);
            router.push(`/dashboard/facturas/${invId}`);
          }}
        />
      ) : null}

      <JobPreviewSheet
        supabase={supabase}
        jobId={previewJobId}
        onClose={() => setPreviewJobId(null)}
        onOpenFull={(jid) => { setPreviewJobId(null); router.push(`/dashboard/trabajos/${jid}?from=invoice&invoice=${id}`); }}
      />

      {/* Autoprice tie picker — a line matched 2+ prices; the user picks one. */}
      <Modal open={!!ambiguous} onClose={() => setAmbiguous(null)} title={tj.detail.autopricePickTitle} size="sm">
        {ambiguous ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted">{tj.detail.autopricePickSubtitle}</p>
            {ambiguous.map(a => (
              <div key={a.index}>
                <p className="text-sm font-semibold text-ink mb-1.5">{a.description}</p>
                <div className="flex flex-col gap-1.5">
                  {a.options.map(o => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setLinePicks(p => ({ ...p, [a.index]: o.id }))}
                      className={`text-left px-3 py-2.5 rounded-xl text-sm border transition-colors ${
                        linePicks[a.index] === o.id ? 'bg-primary/10 border-primary text-primary font-semibold' : 'border-border text-ink hover:bg-surface'
                      }`}
                    >
                      {o.name}
                    </button>
                  ))}
                  {/* "Leave unpriced" is just another choice — so one line you
                      can't decide on doesn't block pricing the whole invoice. */}
                  <button
                    type="button"
                    onClick={() => setLinePicks(p => ({ ...p, [a.index]: AUTOPRICE_SKIP }))}
                    className={`text-left px-3 py-2.5 rounded-xl text-sm border border-dashed transition-colors ${
                      linePicks[a.index] === AUTOPRICE_SKIP ? 'bg-surface border-muted text-ink font-semibold' : 'border-border text-muted hover:bg-surface'
                    }`}
                  >
                    {tj.detail.autopricePickSkip}
                  </button>
                </div>
              </div>
            ))}
            <div className="flex gap-3 pt-1">
              <Button variant="secondary" onClick={() => setAmbiguous(null)} fullWidth>{tc.buttons.cancel}</Button>
              <Button onClick={() => { const picks = linePicks; setAmbiguous(null); void runAutoprice(picks); }} disabled={Object.keys(linePicks).length < ambiguous.length} fullWidth>
                {tj.detail.autopricePickApply}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Move-to-another-invoice picker */}
      <Modal open={moveJobId !== null} onClose={() => setMoveJobId(null)} title={tInv.jobsSection.moveTitle} size="sm">
        {moveTargets.length === 0 ? (
          <p className="text-sm text-faint">{tInv.jobsSection.moveEmpty}</p>
        ) : (
          <div className="flex flex-col gap-1">
            {moveTargets.map(inv => (
              <button key={inv.id} onClick={() => doMove(inv.id)} disabled={jobBusy} className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-surface text-sm text-ink disabled:opacity-40">
                <span className="font-mono text-muted">{inv.invoice_number}</span>
              </button>
            ))}
          </div>
        )}
      </Modal>

      {/* Add to invoice — manual item + completed jobs */}
      <Modal open={addOpen} onClose={closeAdd} title={linkIndex !== null ? tInv.jobsSection.linkTitle : tInv.jobsSection.addTitle} size="sm">
        <div className="flex flex-col gap-5">
          {/* Manual line item — hidden in link mode (we're associating a line). */}
          {linkIndex === null ? (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-2">{tInv.jobsSection.manualHeading}</p>
            <div className="flex flex-col gap-2">
              <input
                value={manualDesc}
                onChange={e => setManualDesc(e.target.value)}
                placeholder={tInv.jobsSection.manualDescPlaceholder}
                className="rounded-xl border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
              />
              <div className="flex gap-2">
                <input
                  value={formatNumberGrouped(manualQty)}
                  inputMode="decimal"
                  onChange={e => setManualQty(e.target.value.replace(/[^0-9.]/g, ''))}
                  placeholder={tj.new.colQty}
                  className="w-20 rounded-xl border border-border bg-card px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                />
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-faint text-sm">$</span>
                  <input
                    value={formatMoneyInput(manualRate)} onBlur={() => setManualRate(v => padMoney(v))}
                    inputMode="decimal"
                    onChange={e => setManualRate(cleanAmount(e.target.value))}
                    placeholder={tj.new.colUnitPrice}
                    className="w-full rounded-xl border border-border bg-card pl-6 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">{tInv.jobsSection.serviceDateLabel}</label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={e => setManualDate(e.target.value)}
                  className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                />
              </div>
            </div>
          </div>
          ) : null}

          {/* Completed jobs — searchable across clients, same client first. */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-2">{tInv.jobsSection.jobsHeading}</p>
            <input
              value={addSearch}
              onChange={e => setAddSearch(e.target.value)}
              placeholder={tInv.jobsSection.addSearchPlaceholder}
              className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
            />
            {addCandidates.length === 0 ? (
              <p className="text-sm text-faint">{tInv.jobsSection.addEmpty}</p>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto">
                {addCandidates.map(j => {
                  const picked = addPicked.has(j.id);
                  const otherClient = j.client_id !== invClientId && !!j.clientName;
                  return (
                    <button
                      key={j.id}
                      onClick={() => setAddPicked(prev => {
                        // Link mode: single-select (one job per line). Add mode: toggle.
                        if (linkIndex !== null) return new Set(prev.has(j.id) ? [] : [j.id]);
                        const n = new Set(prev); n.has(j.id) ? n.delete(j.id) : n.add(j.id); return n;
                      })}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-sm text-left ${picked ? 'bg-primary/10 border-primary/40' : 'border-border-soft hover:bg-surface'}`}
                    >
                      <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${picked ? 'bg-primary border-primary text-white' : 'border-border'}`}>
                        {picked ? '✓' : ''}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block truncate text-ink">{j.title}</span>
                        <span className="block text-xs text-faint truncate">
                          {j.externalRef ? <span className="font-mono">{j.externalRef}</span> : null}
                          {j.externalRef && (otherClient || j.scheduled_date) ? ' · ' : ''}
                          {otherClient ? <span className="text-amber-500 font-medium">{j.clientName}</span> : null}
                          {otherClient && j.scheduled_date ? ' · ' : ''}
                          {j.scheduled_date ? formatDateLong(j.scheduled_date, full.dashboard.dateLocale) : ''}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Button onClick={doAdd} loading={jobBusy} fullWidth>{linkIndex !== null ? tInv.jobsSection.linkBtn : `${tInv.jobsSection.addConfirm}${addPicked.size + (manualDesc.trim() ? 1 : 0) > 0 ? ` · ${addPicked.size + (manualDesc.trim() ? 1 : 0)}` : ''}`}</Button>
        </div>
      </Modal>

      {/* Edit a manual line item */}
      <Modal open={editIndex !== null} onClose={() => setEditIndex(null)} title={tInv.jobsSection.editItemTitle} size="lg">
        <div className="flex flex-col gap-3">
          {/* Textarea so long names wrap instead of scrolling out of view;
              Enter is blocked — a line description stays one line. */}
          <textarea
            value={editDesc}
            rows={2}
            // Grows with the text up to ~8 lines (max-h below), then scrolls.
            ref={el => { if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; } }}
            onInput={e => { const el = e.currentTarget; el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; }}
            onChange={e => setEditDesc(e.target.value.replace(/\n/g, ' '))}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}
            placeholder={tInv.jobsSection.manualDescPlaceholder}
            className="resize-none max-h-48 overflow-y-auto rounded-xl border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={formatNumberGrouped(editQty)}
              inputMode="decimal"
              onChange={e => setEditQty(e.target.value.replace(/[^0-9.]/g, ''))}
              placeholder={tj.new.colQty}
              className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
            />
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-faint text-sm">$</span>
              <input
                value={formatMoneyInput(editRate)}
                inputMode="decimal"
                onChange={e => setEditRate(cleanAmount(e.target.value))}
                onBlur={() => setEditRate(r => padMoney(r))}
                placeholder={tj.detail.colUnitPriceShort}
                className="w-full rounded-xl border border-border bg-card pl-6 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
              />
            </div>
          </div>
          {editIsManual ? (
            <div>
              <label className="block text-xs font-medium text-muted mb-1">{tInv.jobsSection.serviceDateLabel}</label>
              <input
                type="date"
                value={editDate}
                onChange={e => setEditDate(e.target.value)}
                className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
              />
            </div>
          ) : null}
          {editChoices.length ? (
            <div>
              <p className="text-xs font-medium text-muted">{tInv.jobsSection.addonsLabel}</p>
              <p className="text-[11px] text-faint mb-1.5">{tInv.jobsSection.addonsHint}</p>
              <div className="flex flex-wrap gap-2">
                {editChoices.map(a => {
                  const on = editAddonIds.includes(a.id);
                  return (
                    <button key={a.id} type="button" onClick={() => toggleEditAddon(a)} aria-pressed={on}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm transition-colors ${on ? 'border-primary bg-primary/10 text-primary font-semibold' : 'border-border text-muted hover:bg-surface'}`}>
                      {on ? <Check size={14} /> : <Plus size={14} />}
                      {a.name} · {priceItemLabel({ ...a, rate: applicableRate(a, editCtx) }, tInv.clientPrices.flatWord)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          <Button onClick={doEditSave} loading={jobBusy} disabled={!editDesc.trim()} fullWidth>{tc.buttons.save}</Button>
        </div>
      </Modal>

      {/* Record payment — amount defaults to the remaining balance */}
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title={payEditId ? tInv.payments.editTitle : tInv.payments.recordTitle} size="md">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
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
                  <div className="flex items-baseline justify-between">
                    <label className="text-sm font-semibold text-ink">{tInv.payments.amountLabel}</label>
                    {invoice ? (
                      <span className="text-sm text-muted">
                        {tInv.payments.remaining}: <span className="font-semibold text-ink">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(remaining)}</span>
                      </span>
                    ) : null}
                  </div>
                  {/* Big money field — this is the number the user is checking. */}
                  <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3 focus-within:ring-2 focus-within:ring-primary">
                    <span className="text-2xl font-semibold text-faint">$</span>
                    <input
                      value={formatMoneyInput(payAmount)} onBlur={() => setPayAmount(v => padMoney(v))}
                      inputMode="decimal"
                      placeholder="0"
                      onChange={e => setPayAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                      className="min-w-0 flex-1 bg-transparent text-3xl font-bold text-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setPayAmount(String(Math.round(remaining * 100) / 100))}
                      className="shrink-0 rounded-full bg-primary/10 text-primary hover:bg-primary/20 px-3.5 py-2 text-sm font-semibold transition"
                    >
                      {tInv.payments.fullAmountBtn}
                    </button>
                  </div>
                  <div className="min-h-[20px]">
                    {settlesInFull ? <p className="text-sm font-medium text-emerald-600">{tInv.payments.paidInFullHint}</p> : null}
                  </div>
                </>
              );
            })()}
          </div>
          {/* Methods as one-click pills (Check first) instead of a dropdown —
              the common case is one tap, and the choice stays visible. */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-ink">{tInv.payments.methodLabel}</label>
            <div className="flex flex-wrap gap-2">
              {PAY_METHODS.map(k => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPayMethodKey(k)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    payMethodKey === k
                      ? 'bg-primary border-primary text-white'
                      : 'bg-surface border-border text-ink hover:bg-border-soft'
                  }`}
                >
                  {tInv.payments.methods[k]}
                </button>
              ))}
            </div>
            {payMethodKey === 'other' ? (
              <input
                value={payMethodOther}
                onChange={e => setPayMethodOther(e.target.value)}
                placeholder={tInv.payments.otherPlaceholder}
                className="rounded-xl border border-border bg-card px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
              />
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-ink">{tInv.payments.dateLabel}</label>
            <input
              type="date"
              value={payDate}
              onChange={e => setPayDate(e.target.value)}
              className="rounded-xl border border-border bg-card px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
            />
          </div>
          {/* Optional payment photo (e.g. a picture of the check) — a tall
              dashed drop tile, since a check photo is the point of it. */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-ink">{tInv.payments.photoLabel}</label>
            {payPhotoFile || payPhotoExistingUrl ? (
              <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={payPhotoFile ? URL.createObjectURL(payPhotoFile) : payPhotoExistingUrl!} alt="" className="w-20 h-20 rounded-xl object-cover border border-border" />
                <div className="flex flex-col items-start gap-2">
                  <label className="text-sm text-primary font-semibold cursor-pointer hover:underline">
                    {tInv.payments.changePhoto}
                    <input type="file" accept="image/*" className="hidden" onChange={async e => { const f = e.target.files?.[0]; setPayPhotoFile(f ? await normalizeImageFile(f) : null); }} />
                  </label>
                  <button type="button" onClick={() => { setPayPhotoFile(null); setPayPhotoPath(null); setPayPhotoExistingUrl(null); setPayPhotoRemoved(true); }} className="text-sm text-red-600 font-semibold hover:underline">
                    {tInv.payments.removePhoto}
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface px-4 py-8 text-base text-muted font-medium cursor-pointer hover:bg-border-soft transition">
                <Camera size={26} className="text-muted" />
                {tInv.payments.addPhoto}
                <PasteHint className="font-normal" />
                <input type="file" accept="image/*" className="hidden" onChange={async e => { const f = e.target.files?.[0]; setPayPhotoFile(f ? await normalizeImageFile(f) : null); }} />
              </label>
            )}
          </div>
          <Button onClick={submitPayment} loading={payBusy} disabled={!(parseFloat(payAmount) >= 0)} fullWidth>
            {payEditId ? tc.buttons.save : tInv.payments.recordBtn}
          </Button>
        </div>
      </Modal>

      {/* Payment photo viewer (lightbox) */}
      {viewPhoto ? (
        <div onClick={() => setViewPhoto(null)} className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 cursor-zoom-out">
          {/* Clicking the PHOTO toggles zoom — only the backdrop/X close. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={viewPhoto.url} alt=""
            onClick={e => { e.stopPropagation(); setViewZoom(z => (z > 1 ? 1 : 2.2)); }}
            className={`max-w-full max-h-full object-contain transition-transform ${viewZoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
            style={{ transform: `rotate(${viewPhoto.rotation}deg) scale(${viewZoom})` }} />
          {/* One bar for every photo action: zoom + rotate. X stays alone top-right where people look for it. */}
          <ZoomControls zoom={viewZoom} onChange={setViewZoom}>
            <button type="button" onClick={() => void rotateViewPhoto()} aria-label="Rotate" title="Rotate 90°"
              className="h-10 px-3 rounded-full flex items-center gap-1.5 text-sm font-semibold text-white hover:bg-white/20">
              <RotateCw size={16} /> 90°
            </button>
          </ZoomControls>
          <button
            type="button"
            onClick={() => setViewPhoto(null)}
            aria-label="Close"
            className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-[rgba(45,45,48,0.92)] border border-white/15 shadow-lg hover:bg-[rgba(60,60,64,0.95)] text-white"
          >
            <X size={18} />
          </button>
        </div>
      ) : null}

      {/* Autoname — reading photos, then the old → new names to apply. */}
      {autoReading ? (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-[rgba(45,45,48,0.92)] border border-white/15 shadow-lg text-white text-sm font-medium">
          <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> {tInv.autonameReading}
        </div>
      ) : null}
      <Modal open={!!autoProps} onClose={() => setAutoProps(null)} title={tInv.autonamePreviewTitle} size="lg">
        <div className="flex flex-col gap-2 max-h-[60vh] overflow-y-auto -mx-1 px-1">
          {(autoProps ?? []).map(p => {
            const on = autoPick.has(p.jobId);
            return (
              <label key={p.jobId} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${on ? 'border-primary/40 bg-primary/5' : 'border-border-soft'}`}>
                <input type="checkbox" checked={on} className="mt-1 accent-[var(--color-primary,#4f7cff)]"
                  onChange={() => setAutoPick(prev => { const n = new Set(prev); if (n.has(p.jobId)) n.delete(p.jobId); else n.add(p.jobId); return n; })} />
                <span className="flex-1 min-w-0">
                  <span className="block text-xs text-faint line-through truncate">{p.from || '—'}</span>
                  <span className="block text-sm font-semibold text-ink">{p.to}</span>
                  {p.fromPhoto ? (
                    <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-primary"><Camera size={11} /> {tInv.autonameFromPhoto}</span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" onClick={() => setAutoProps(null)} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-muted hover:bg-surface">{tc.buttons.cancel}</button>
          <button type="button" onClick={() => void applyAutoname()} disabled={autoPick.size === 0}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50">
            {tInv.autonameApply.replace('{{count}}', String(autoPick.size))}
          </button>
        </div>
      </Modal>

      {/* Delete a recorded payment */}
      <Modal open={delPayment !== null} onClose={() => setDelPayment(null)} title={tInv.payments.title} size="sm">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">{tInv.payments.deleteConfirm}</p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setDelPayment(null)} fullWidth>
              {tc.buttons.cancel}
            </Button>
            <button
              onClick={doDeletePayment}
              disabled={payBusy}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 transition-colors"
            >
              {tc.buttons.delete}
            </button>
          </div>
        </div>
      </Modal>

      {/* Undo paid — reverts to sent and clears recorded payments */}
      <Modal open={undoPaidOpen} onClose={() => setUndoPaidOpen(false)} title={tInv.payments.undoPaid} size="sm">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">{tInv.payments.undoPaidConfirm}</p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setUndoPaidOpen(false)} fullWidth>
              {tc.buttons.cancel}
            </Button>
            <button
              onClick={undoPaid}
              disabled={payBusy}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 transition-colors"
            >
              {tInv.payments.undoPaid}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={markSentDate !== null} onClose={() => setMarkSentDate(null)} title={tInv.markSent} size="sm">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-ink">{tInv.markSentDateLabel}</label>
            <p className="text-xs text-muted -mt-1">{tInv.markSentDateHint}</p>
            <input type="date" value={markSentDate ?? ''} max={todayLocalISO()} onChange={e => setMarkSentDate(e.target.value)}
              className="rounded-xl border border-border bg-card px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary" />
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setMarkSentDate(null)} fullWidth>{tc.buttons.cancel}</Button>
            <Button onClick={() => { const d = markSentDate || todayLocalISO(); setMarkSentDate(null); void updateStatus('sent', d); }} fullWidth>{tInv.markSent}</Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirmation modal */}
      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title={tInv.deleteTitle} size="sm">
        <div className="flex flex-col gap-4">
          <p
            className="text-sm text-muted"
            dangerouslySetInnerHTML={{
              __html: tInv.deleteConfirm.replace('{{number}}', escapeHtml(invoice?.invoiceNumber ?? '')),
            }}
          />
          {deleteError ? <p className="text-sm text-red-500">{deleteError}</p> : null}
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)} fullWidth>
              {tc.buttons.cancel}
            </Button>
            <button
              onClick={deleteInvoice}
              disabled={deleting}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 transition-colors"
            >
              {deleting ? tInv.deleting : tc.buttons.delete}
            </button>
          </div>
        </div>
      </Modal>

      {/* Read-only price list resolved for THIS client (tier > state > base). */}
      {/* Small screens: prices as a modal. */}
      <div className="lg:hidden">
        {/* Only on narrow screens: a Modal locks page scroll even when CSS
            hides it, which froze the invoice behind the docked panel. */}
        <Modal open={pricesOpen && !pricesDocked} onClose={() => setPricesOpen(false)} title={tInv.clientPrices.title}>
          {clientPricesBody}
        </Modal>
      </div>
    </>
    </div>
    {/* Desktop: docked reference panel — the invoice shifts left and stays
        fully editable while the client's prices sit alongside. */}
    {pricesOpen ? (
      <aside className="hidden lg:flex w-80 xl:w-96 shrink-0 flex-col border-l border-border-soft bg-card sticky top-0 h-screen">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border-soft">
          <p className="text-sm font-bold text-ink">{tInv.clientPrices.title}</p>
          <button onClick={() => setPricesOpen(false)} className="p-1.5 rounded-lg hover:bg-border-soft">
            <X size={15} className="text-muted" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {clientPricesBody}
        </div>
      </aside>
    ) : null}
    </div>
  );
}
