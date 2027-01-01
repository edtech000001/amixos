import { useState, type ReactNode } from 'react';
import type { PullRefreshControl } from '../../ui/usePullRefresh';
import { lineBasisText, type PriceBasis } from '../../lib/priceSheet';
import { SkeletonCard, SkeletonDetail } from '../../ui/Skeleton';
import { View, Text, Pressable, ScrollView, Image, Modal as RNModal } from 'react-native';
import { PressableScale } from '../../ui/PressableScale';
import {
  ArrowLeft,
  MoreHorizontal,
  ExternalLink,
  X,
  Eye,
  EyeOff,
  ChevronDown,
  Printer,
  Link2,
  FileSymlink,
  CheckCircle,
  Send,
  DollarSign,
  Eraser,
  Calendar,
  FileText,
  Pencil,
  Copy,
  Trash2,
  Undo2,
  Ban,
  Building2,
} from 'lucide-react-native';
import { useLang } from '../../i18n';
import { useThemeColors } from '../../theme';
import {
  getInvoiceLabels,
  getInvoiceDateLocale,
  type InvoiceLang,
} from '../../i18n/invoice';
import { formatDateLong, formatDateShort, formatDateTimeLong, daysOverdue, daysSince, formatNumberGrouped } from '../../lib/format';
import {
  type InvoiceBranding,
  type InvoiceTemplateConfig,
  resolveLineDescriptions,
} from '../../lib/invoiceTemplate';
import { SHEET_BACKDROP } from '../../ui/sheetBackdrop';
import { useSheetSides } from '../../ui/useSheetSides';

export interface InvoiceDetailClient {
  /** clients.id — enables the name → client detail link. */
  id?: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  /** The client's OTHER address. Both are addressed when sending — the send
   *  used to take email_office alone and silently drop this one. */
  emailHome?: string | null;
  phoneCell: string | null;
  company: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
}

export interface InvoiceDetailLineItem {
  description: string;
  qty: number;
  rate: number;
  /** Source job (job-backed invoices) — drives the inline Move/Remove. */
  job_id?: string | null;
  /** A split-off flat add-on line (loading fee, etc.): shows its own name
   *  rather than the job title, and has no separate Move/Remove of its own. */
  addon?: boolean;
  /** Per-unit add-ons folded into this line's rate, as a small indicator. */
  addonNote?: string | null;
  /** Pre-fee quantity × rate of a bundled line (priceSheet.PriceBasis). */
  priceBasis?: PriceBasis | null;
  /** Temporarily excluded from totals + the printed document (dimmed row). */
  excluded?: boolean;
  /** Date the work was performed (manual lines). */
  service_date?: string | null;
  /** Billed on behalf of another business (migration 240). */
  passthrough?: { business_id: string; business_name: string; invoice_id: string; invoice_number: string } | null;
}

export interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | string;
  issueDate: string;
  dueDate: string | null;
  /** When the invoice was sent (ISO timestamp) — drives "sent N days ago". */
  sentAt: string | null;
  /** When the invoice was marked paid (ISO). Shown on the payment summary. */
  paidAt: string | null;
  /** Rolled-up payment-method summary (invoices.payment_method). */
  paymentMethod: string | null;
  lineItems: InvoiceDetailLineItem[];
  subtotalAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  notes: string | null;
  /** Private to the business — never rendered on the client-facing document. */
  internalNotes: string | null;
  /** Part of totalAmount billed for OTHER businesses (migration 240) — the
   *  client pays it, but it isn't this business's money. 0 when none. */
  passthroughAmount?: number;
  /** This invoice's lines were billed through another business's invoice. */
  billedThrough?: { business_id: string; business_name: string; invoice_id: string; invoice_number: string; at?: string; client_paid_at?: string }[];
  language: InvoiceLang;
  /** Row audit timestamps (ISO). createdAt → header; updatedAt → footer. */
  createdAt: string;
  updatedAt: string | null;
  /** Auditing user ids (migration 150) + their resolved display names. */
  createdBy?: string | null;
  updatedBy?: string | null;
  createdByName?: string | null;
  updatedByName?: string | null;
  clients: InvoiceDetailClient[];
  /** Resolved custom fields (label + display value), already ordered and
   *  filtered to non-empty entries by the caller. */
  customFields?: { label: string; value: string; key?: string }[];
}

export interface InvoicePaymentRow {
  id: string;
  amount: number;
  method: string | null;
  /** ISO date (YYYY-MM-DD). */
  paidOn: string;
  /** Storage path of an optional payment photo (e.g. a check picture). */
  photoPath?: string | null;
  /** Signed URL for the photo, resolved by the caller for display. */
  photoUrl?: string | null;
  /** Display rotation in degrees (0/90/180/270), migration 190. */
  photoRotation?: number;
}

export interface InvoiceDetailScreenProps {
  /** Pull-to-refresh (mobile passes usePullRefresh().control). */
  refreshControl?: PullRefreshControl;
  loading: boolean;
  invoice: InvoiceDetail | null;
  /** Business branding for the invoice document header (logo, contact, tax id). */
  branding: InvoiceBranding;
  /** Resolved template config (per-invoice override → business default → app default). */
  templateConfig: InvoiceTemplateConfig;
  /** Gate the edit-class write actions (Edit, Send, Record/Edit/Delete payment,
   *  Undo, Autoprice, add/remove/edit jobs & line items, and the ordinary
   *  Mark-sent / Mark-paid / Undo-sent status buttons). Defaults to true. */
  canEdit?: boolean;
  /** Gate the write-off / total-loss / reinstate status buttons. Defaults to true. */
  canWriteOff?: boolean;
  updating: boolean;
  /** Omit to hide the back arrow (split view: the list beside it is the way back). */
  onBack?: () => void;
  onUpdateStatus: (status: 'sent' | 'paid' | 'draft' | 'total_loss') => Promise<void> | void;
  /** Print / export PDF (mobile: share sheet). Hidden if not provided. */
  onPrint?: () => void;
  /** Copy/share the public invoice link. Hidden if not provided. */
  onShareLink?: () => void;
  /** Optional: open the edit form. Pencil icon hidden when not provided. */
  onEdit?: () => void;
  /** Optional: open the new-invoice form prefilled from this one. */
  onDuplicate?: () => void;
  /** Optional: trigger delete (caller handles confirm). Trash hidden when not provided. */
  onDelete?: () => void;
  /** Autoprice: fill in unpriced ($0) lines from the price sheet. Hidden when
   *  not provided (no price-sheet items or a sent/paid invoice). */
  onAutoprice?: () => void;
  /** Opens the read-only "prices for this client" sheet (platform-owned). */
  onViewPrices?: () => void;
  /** Web only (docked prices panel open) — native shows prices in a sheet. */
  pricesPanelOpen?: boolean;
  /** Autoname (gated pilot): normalize the linked jobs' titles. */
  onAutoname?: () => void;
  /** Reset all lines to unpriced ($0) so Autoprice can re-run clean. */
  onClearPrices?: () => void;
  /** Show the amber "please verify pricing" note after an autoprice run. */
  autopriceVerify?: boolean;
  /** Optional content rendered at the bottom of the scroll (e.g. jobs-on-invoice management). */
  footerSlot?: ReactNode;
  // Inline job management — Move / Remove appear on each job-backed line item,
  // Add job below the items. Wrapper owns the pickers + the actual mutations.
  onMoveJob?: (jobId: string) => void;
  onRemoveJob?: (jobId: string) => void;
  onAddJob?: () => void;
  /** Reorder the stored lines by date. Repeated presses flip the direction. */
  onSortLines?: () => void;
  /** Last applied direction — renders the ↓/↑ hint on the button. */
  sortLinesDir?: 'asc' | 'desc' | null;
  /** Remove a hand-entered (manual) line item by its index. */
  onRemoveManualItem?: (index: number) => void;
  /** Edit a hand-entered (manual) line item by its index. */
  onEditManualItem?: (index: number) => void;
  /** Toggle a line's temporary exclusion (eye icon): kept on the invoice but
   *  omitted from totals + the printed document until re-enabled. */
  onToggleLineExcluded?: (index: number, excluded: boolean) => void;
  /** Link an imported/manual line (no job) to an existing job. */
  onLinkLine?: (index: number) => void;
  /** Open a job's detail (line-item title becomes tappable). */
  onJobPress?: (jobId: string) => void;
  jobBusy?: boolean;
  /** Email the invoice out (draft → opens the mail client + marks sent). */
  onSendInvoice?: () => void;
  /** Re-send an ALREADY-sent invoice: same email, but the status and the
   *  original sent date stay put. Without it the only way to email again was
   *  Undo sent → Send, which wipes sent_at (the "sent 31d ago" history). */
  onResendInvoice?: () => void;
  /** Opens the generated invoice (as the client receives it). */
  onViewInvoice?: () => void;
  /** Recorded payments (partial or full). Rendered under the totals. */
  payments?: InvoicePaymentRow[];
  /** Open the record-payment sheet. Falls back to onUpdateStatus('paid'). */
  onRecordPayment?: () => void;
  /** Edit a recorded payment (opens the record sheet pre-filled). */
  onEditPayment?: (payment: InvoicePaymentRow) => void;
  /** Delete a recorded payment (caller confirms + reverts status if needed). */
  onDeletePayment?: (payment: InvoicePaymentRow) => void;
  /** View a payment's photo full-size (thumbnail tapped in the ledger). */
  onViewPaymentPhoto?: (payment: InvoicePaymentRow) => void;
  /** Revert a paid invoice to sent (caller confirms + clears payments). */
  onUndoPaid?: () => void;
  /** Open a client's detail (the billed name becomes a link). */
  onClientPress?: (clientId: string) => void;
  /** jobId → job title. Job-backed lines display the JOB NAME instead of the
   *  stored line description (imports can glue description+name together);
   *  the printed document still uses the stored description. */
  jobTitles?: Record<string, string>;
  /** jobId → US state (jobs.job_state) — shown inline on job-backed lines so
   *  multi-state invoices read at a glance. */
  jobStates?: Record<string, string>;
  /** jobId → the job's date (scheduled/performed) — shown inline on
   *  job-backed lines, read-only (the job owns its date). */
  jobDates?: Record<string, string>;
  /** Payment-reminder log card (InvoiceRemindersCard) — rendered under the
   *  dates while the invoice is open (sent / overdue). Platform-owned. */
  remindersSlot?: ReactNode;
  /** Commission on this invoice's jobs (migration 291) — platform-owned card,
   *  renders nothing when there is none. */
  commissionSlot?: ReactNode;
  /** This business's name — labels its own share when the invoice carries
   *  lines billed for another business. */
  businessName?: string;
  /** Bill this invoice's lines through another company (⋯ menu). Hidden when
   *  not provided (user isn't in another company that can invoice). */
  onBillThrough?: () => void;
  /** Link this invoice to one another company ALREADY billed by hand (before
   *  bill-through). Only passed while the invoice has no link yet. */
  onLinkExisting?: () => void;
  /** Open the invoice this one is billed through, at the other business. */
  onViewBilledThrough?: (businessId: string, invoiceId: string) => void;
}

const STATUS_PILL_BG: Record<string, string> = {
  draft: 'bg-border-soft',
  sent: 'bg-blue-100',
  paid: 'bg-emerald-100',
  overdue: 'bg-red-100',
  cancelled: 'bg-border-soft',
  total_loss: 'bg-border-soft',
};
const STATUS_PILL_TEXT: Record<string, string> = {
  draft: 'text-muted',
  sent: 'text-blue-600',
  paid: 'text-emerald-700',
  overdue: 'text-red-600',
  cancelled: 'text-faint',
  total_loss: 'text-muted',
};

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

export function InvoiceDetailScreen({
  refreshControl,
  loading,
  invoice,
  canEdit = true,
  canWriteOff = true,
  updating,
  onBack,
  onUpdateStatus,
  onPrint,
  onShareLink,
  onAutoprice,
  onViewPrices,
  onAutoname,
  onClearPrices,
  autopriceVerify,
  onEdit,
  onDuplicate,
  onDelete,
  footerSlot,
  onMoveJob,
  onRemoveJob,
  onAddJob,
  onSortLines,
  sortLinesDir,
  onRemoveManualItem,
  onEditManualItem,
  onLinkLine,
  onToggleLineExcluded,
  onJobPress,
  jobBusy,
  onSendInvoice,
  onResendInvoice,
  onViewInvoice,
  payments = [],
  onRecordPayment,
  onEditPayment,
  onDeletePayment,
  onViewPaymentPhoto,
  onUndoPaid,
  onClientPress,
  jobTitles,
  jobStates,
  jobDates,
  remindersSlot,
  commissionSlot,
  businessName,
  onBillThrough,
  onLinkExisting,
  onViewBilledThrough,
}: InvoiceDetailScreenProps) {
  const sheetSides = useSheetSides();
  const { t: ui, locale } = useLang();
  const c = useThemeColors();
  const tInv = ui.dashboard.invoices;
  const tBt = tInv.billThrough;
  // Overflow actions sheet — the header keeps only print/edit/delete; the
  // occasional actions (autoprice / clear prices / share link) live here so
  // six cramped icons stop squeezing the invoice number onto two lines.
  const [moreOpen, setMoreOpen] = useState(false);
  const tStatus = ui.dashboard.invoiceStatus;
  // Hooks must run before the early returns below (Rules of Hooks).
  // null = auto (expand short lists, collapse 3+); a tap pins the choice.

  if (loading) {
    // Header block, then the document card and its line items / totals.
    return (
      <ScrollView className="flex-1 bg-surface" contentContainerStyle={{ padding: 24 }}>
        <SkeletonDetail>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={8} />
        </SkeletonDetail>
      </ScrollView>
    );
  }

  if (!invoice) {
    return (
      <View className="p-6">
        <Text className="text-faint">{tInv.notFound}</Text>
      </View>
    );
  }

  // SCREEN labels/dates follow the APP language. invoice.language is the
  // PRINTED document's language (client-facing PDF / public link) and only
  // applies there — mixing it into the screen made an English app show
  // "Fecha de emisión" on imported Spanish-language invoices.
  const uiLang: InvoiceLang = locale === 'en' ? 'en' : 'es';
  const t = getInvoiceLabels(uiLang);
  const dateLoc = getInvoiceDateLocale(uiLang);
  const statusKey = invoice.status as keyof typeof tStatus;
  const statusLabel = tStatus[statusKey] ?? invoice.status;
  const pillBg = STATUS_PILL_BG[invoice.status] ?? 'bg-border-soft';
  const pillText = STATUS_PILL_TEXT[invoice.status] ?? 'text-muted';
  // Elapsed note shown next to the due date (not in the pill): "overdue by Nd"
  // for overdue, "sent Nd ago" for still-open sent invoices.
  const dateNote = invoice.status === 'overdue' && daysOverdue(invoice.dueDate) > 0
    ? tInv.overdueAgo.replace('{{n}}', String(daysOverdue(invoice.dueDate)))
    : null;
  // Own "Date sent" row whenever the invoice has gone out; "sent Nd ago" rides
  // on it while the invoice is still open.
  const showSent = !!invoice.sentAt && invoice.status !== 'draft';
  const sentNote = invoice.status === 'sent' && invoice.sentAt
    ? (daysSince(invoice.sentAt) === 0 ? tInv.sentToday : tInv.sentAgo.replace('{{n}}', String(daysSince(invoice.sentAt))))
    : null;
  const paidSoFar = payments.reduce((sum, p) => sum + p.amount, 0);
  const balanceDue = Math.max(0, invoice.totalAmount - paidSoFar);
  // Overdue = a sent invoice past due; keep the Mark paid / Undo actions + partial UI.
  const sentLike = invoice.status === 'sent' || invoice.status === 'overdue';
  const isPartial = sentLike && paidSoFar > 0;
  // Line items are editable only while Draft; frozen once sent/paid (Undo sent re-opens).
  const editable = invoice.status === 'draft';

  // All invoice dates render as "Mayo 24, 2026" for consistency with the
  // rest of the app. Locale comes from the invoice's printed-language
  // setting (es-MX / en-US) so the PDF view matches.
  const formatDate = (iso: string) => formatDateLong(iso, dateLoc);

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="px-6 pt-6 pb-44" refreshControl={refreshControl}>
      {/* Header — title left, utility actions top-right (jobs/equipment pattern) */}
      <View className="flex-row items-start justify-between mb-4 gap-3">
        <View className="flex-row items-center gap-3 flex-1 min-w-0">
          {onBack ? (
            <Pressable onPress={onBack} className="p-2 -ml-2 rounded-xl active:bg-border-soft">
              <ArrowLeft size={18} color={c.muted} />
            </Pressable>
          ) : null}
          <View className="flex-1 min-w-0">
            <Text className="text-xl font-bold text-ink">{invoice.invoiceNumber}</Text>
            {/* Pills on their own row — inline they collide with the header
               action icons on narrow screens. */}
            <View className="flex-row items-center gap-2 flex-wrap mt-1">
              <View className={`px-3.5 py-1.5 rounded-full ${pillBg}`}>
                <Text className={`text-sm font-bold ${pillText}`}>
                  {statusLabel}
                </Text>
              </View>
              {isPartial ? (
                <View className="px-3.5 py-1.5 rounded-full bg-amber-100">
                  <Text className="text-sm font-bold text-amber-700">{tInv.payments.partialPill}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
        <View className="flex-row items-center gap-1 shrink-0">
          {onPrint ? (
            <Pressable onPress={onPrint} className="p-2 rounded-xl active:bg-border-soft"><Printer size={18} color={c.muted} /></Pressable>
          ) : null}
          {onEdit && canEdit ? (
            <Pressable onPress={onEdit} className="p-2 rounded-xl active:bg-border-soft"><Pencil size={18} color={c.muted} /></Pressable>
          ) : null}
          {onDelete ? (
            <Pressable onPress={onDelete} className="p-2 rounded-xl active:bg-red-500/10"><Trash2 size={18} color={c.danger} /></Pressable>
          ) : null}
          {((onAutoprice || onAutoname || onClearPrices || onBillThrough || onLinkExisting) && canEdit) || onShareLink || onViewPrices || onDuplicate ? (
            <Pressable onPress={() => setMoreOpen(true)} className="p-2 rounded-xl active:bg-border-soft" accessibilityLabel={tInv.moreActionsTitle}>
              <MoreHorizontal size={18} color={c.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Created — full width so it stays on ONE line (inside the header
         column it wrapped between the time and the author). */}
      <Text className="text-xs text-faint -mt-2 mb-4" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {tInv.createdLabel}: {formatDateTimeLong(invoice.createdAt, dateLoc)}
        {invoice.createdByName ? ` · ${tInv.byUser.replace('{{name}}', invoice.createdByName)}` : ''}
      </Text>

      {/* Quick total. With lines billed for another company (240) the
         headline is THIS business's share; the client-facing amount sits
         underneath, since that's what the client pays and payments track. */}
      <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 flex-row items-center gap-3 mb-4">
        <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center">
          <DollarSign size={18} className="text-primary" />
        </View>
        {(invoice.passthroughAmount ?? 0) > 0 ? (
          <View className="flex-1 min-w-0">
            <Text className="text-xs text-faint font-medium">
              {businessName ? tBt.ownShare.replace('{{company}}', businessName) : t.total}
            </Text>
            <Text className="text-xl font-bold text-ink tabular-nums">{fmt(invoice.totalAmount - (invoice.passthroughAmount ?? 0))}</Text>
            <Text className="text-xs text-muted mt-0.5">
              {tBt.clientPays.replace('{{total}}', fmt(invoice.totalAmount)).replace('{{amount}}', fmt(invoice.passthroughAmount ?? 0))}
            </Text>
          </View>
        ) : (
          <View>
            <Text className="text-xs text-faint font-medium">{t.total}</Text>
            <Text className="text-xl font-bold text-ink tabular-nums">{fmt(invoice.totalAmount)}</Text>
          </View>
        )}
      </View>

      {/* Source side: where this invoice's lines were billed through. Its
         own status/amount are untouched — the other company pays it later. */}
      {invoice.billedThrough?.length ? (
        <View className={`rounded-2xl border shadow-sm p-4 mb-4 gap-1.5 ${
          invoice.status !== 'paid' && invoice.billedThrough.some(b => b.client_paid_at)
            ? 'bg-amber-500/10 border-amber-500/40'
            : 'bg-card border-border-soft'
        }`}>
          {invoice.billedThrough.map(b => {
            // Tapping the banner opens the other company's invoice directly —
            // the obvious thing to want from here, and otherwise several taps
            // away through the more-actions sheet.
            // Once the client has paid the OTHER company (migration 250) and
            // this invoice is still unpaid, the banner becomes the reminder to
            // collect this company's share from them.
            const owed = !!b.client_paid_at && invoice.status !== 'paid';
            const label = owed
              ? tBt.clientPaid
                  .replace('{{company}}', b.business_name)
                  .replace('{{date}}', formatDate(b.client_paid_at as string))
                  .replace('{{amount}}', fmt(balanceDue))
              : tBt.billedVia
                  .replace('{{company}}', b.business_name)
                  .replace('{{invoice}}', b.invoice_number);
            const inner = (
              <>
                <Building2 size={14} color={owed ? '#B45309' : c.muted} />
                <Text className={`text-sm flex-1 ${owed ? 'text-amber-700 font-semibold' : 'text-muted'}`}>{label}</Text>
                {onViewBilledThrough ? <ExternalLink size={14} color={c.faint} /> : null}
              </>
            );
            return onViewBilledThrough ? (
              <Pressable
                key={b.invoice_id}
                onPress={() => onViewBilledThrough(b.business_id, b.invoice_id)}
                className="flex-row items-center gap-2 active:opacity-60"
              >
                {inner}
              </Pressable>
            ) : (
              <View key={b.invoice_id} className="flex-row items-center gap-2">{inner}</View>
            );
          })}
        </View>
      ) : null}

      {/* Client — name, business, address */}
      <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 mb-4">
        <Text className="text-[11px] text-faint font-semibold uppercase tracking-wide mb-1">{t.billTo}</Text>
        {invoice.clients.length ? invoice.clients.map((c, i) => {
          const cityStateZip = [[c.city, c.state].filter(Boolean).join(', '), c.zip].filter(Boolean).join(' ');
          const loc = [c.address, cityStateZip].filter(Boolean).join(' · ');
          return (
            <View key={i} className={i > 0 ? 'mt-2 pt-2 border-t border-border-soft' : ''}>
              {onClientPress && c.id ? (
                  <Pressable onPress={() => onClientPress(c.id!)} hitSlop={4}>
                    <Text className="text-base font-semibold text-primary">{c.firstName} {c.lastName}</Text>
                  </Pressable>
                ) : (
                  <Text className="text-base font-semibold text-ink">{c.firstName} {c.lastName}</Text>
                )}
              {c.company ? <Text className="text-sm text-muted mt-0.5">{c.company}</Text> : null}
              {loc ? <Text className="text-sm text-muted mt-0.5">{loc}</Text> : null}
              {c.phoneCell ? <Text className="text-sm text-muted mt-0.5">{c.phoneCell}</Text> : null}
            </View>
          );
        }) : <Text className="text-sm text-faint">—</Text>}
      </View>

      {/* Dates — combined */}
      <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 mb-4">
        <View className="flex-row items-center gap-3">
          <View className="w-10 h-10 rounded-xl bg-blue-500/10 items-center justify-center">
            <Calendar size={18} className="text-blue-500" />
          </View>
          <View>
            <Text className="text-xs text-faint font-medium">{t.issueDate}</Text>
            <Text className="text-sm font-semibold text-ink">{formatDate(invoice.issueDate)}</Text>
          </View>
        </View>
        {showSent ? (
          <View className="flex-row items-center gap-3 mt-3 pt-3 border-t border-border-soft">
            <View className="w-10 h-10 rounded-xl bg-emerald-500/10 items-center justify-center">
              <Send size={18} className="text-emerald-500" />
            </View>
            <View>
              <Text className="text-xs text-faint font-medium">{tInv.markSentDateLabel}</Text>
              <Text className="text-sm font-semibold text-ink">
                {formatDate(invoice.sentAt!)}
                {sentNote ? <Text className="text-xs font-medium text-muted">{`  ·  ${sentNote}`}</Text> : null}
              </Text>
            </View>
          </View>
        ) : null}
        <View className="flex-row items-center gap-3 mt-3 pt-3 border-t border-border-soft">
          <View className="w-10 h-10 rounded-xl bg-amber-500/10 items-center justify-center">
            <FileText size={18} className="text-amber-500" />
          </View>
          <View>
            <Text className="text-xs text-faint font-medium">{t.dueDate}</Text>
            <Text className="text-sm font-semibold text-ink">
              {invoice.dueDate ? formatDate(invoice.dueDate) : '—'}
              {dateNote ? <Text className="text-xs font-medium text-muted">{`  ·  ${dateNote}`}</Text> : null}
            </Text>
          </View>
        </View>
      </View>

      {/* Payment reminders — only while the invoice is still open. */}
      {sentLike ? remindersSlot : null}

      {/* Notes */}
      {invoice.notes ? (
        <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 mb-4">
          <Text className="text-[11px] text-faint font-semibold uppercase tracking-wide">{t.notes}</Text>
          <Text className="text-sm text-ink mt-1">{invoice.notes}</Text>
        </View>
      ) : null}

      {/* Internal notes — app-only, tinted amber to signal it's private and
         never shown to the client. */}
      {invoice.internalNotes ? (
        <View className="bg-amber-500/10 rounded-2xl border border-amber-500/30 shadow-sm p-4 mb-4">
          <Text className="text-[11px] text-amber-600 font-semibold uppercase tracking-wide">{t.internalNotes}</Text>
          <Text className="text-sm text-ink mt-1">{invoice.internalNotes}</Text>
        </View>
      ) : null}

      {commissionSlot}

      {/* Payment summary for a paid invoice with no itemized ledger rows
         (legacy / imported / simple mark-paid) — the ledger card below already
         covers rows with method/date/photo. */}
      {/* PAYMENTS card — THE payments display: every ledger row with photo /
         edit / delete (the totals card keeps only a one-line summary).
         Pre-backfill legacy invoices (192) fall back to the stamped
         method/date so nothing renders blank. */}
      {payments.length > 0 || (invoice.status === 'paid' && (invoice.paidAt || invoice.paymentMethod)) ? (
        <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 mb-4">
          <Text className="text-[11px] text-emerald-600 font-semibold uppercase tracking-wide mb-1">{tInv.payments.title}</Text>
          {payments.length > 0 ? (
            <View className="gap-3 mt-2">
              {payments.map(p => (
                // Photo · method over date · amount — two lines so nothing truncates.
                <View key={p.id} className="flex-row items-center gap-3">
                  {p.photoUrl && onViewPaymentPhoto ? (
                    <Pressable onPress={() => onViewPaymentPhoto(p)} hitSlop={6} className="active:opacity-60">
                      <Image
                        source={{ uri: p.photoUrl }}
                        style={{ width: 44, height: 44, borderRadius: 10, transform: [{ rotate: `${p.photoRotation ?? 0}deg` }] }}
                      />
                    </Pressable>
                  ) : (
                    <View className="w-11 h-11 rounded-xl bg-emerald-500/10 items-center justify-center"><DollarSign size={18} color="#059669" /></View>
                  )}
                  <View className="flex-1 min-w-0">
                    <Text className="text-sm font-semibold text-ink" numberOfLines={1}>{p.method ?? '—'}</Text>
                    <Text className="text-xs text-faint mt-0.5" numberOfLines={1}>{formatDateShort(p.paidOn, dateLoc)}</Text>
                  </View>
                  <Text className="text-sm font-semibold text-emerald-600 tabular-nums">−{fmt(p.amount)}</Text>
                  {onEditPayment && canEdit ? (
                    <Pressable onPress={() => onEditPayment(p)} disabled={updating} className="p-1 active:opacity-60" hitSlop={8}>
                      <Pencil size={15} color={c.faint} />
                    </Pressable>
                  ) : null}
                  {onDeletePayment && canEdit ? (
                    <Pressable onPress={() => onDeletePayment(p)} disabled={updating} className="p-1 active:opacity-60" hitSlop={8}>
                      <Trash2 size={15} color={c.faint} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
              {invoice.status !== 'paid' ? (
                <View className="flex-row justify-between pt-3 border-t border-border-soft">
                  <Text className="text-sm font-semibold text-amber-700">{tInv.payments.remaining}</Text>
                  <Text className="text-sm font-semibold text-amber-700 tabular-nums">{fmt(balanceDue)}</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <Text className="text-sm text-ink mt-1">
              {[invoice.paymentMethod, invoice.paidAt ? formatDate(invoice.paidAt) : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          )}
        </View>
      ) : null}

      {/* Custom fields (invoice_field_templates) — read-only. */}
      {invoice.customFields && invoice.customFields.length > 0 ? (
        <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 mb-4">
          <Text className="text-[11px] text-faint font-semibold uppercase tracking-wide mb-2">{ui.dashboard.employees.modal.customFieldsHeading}</Text>
          <View className="gap-2">
            {invoice.customFields.map(f => (
              <View key={f.key ?? f.label} className="flex-row justify-between gap-3">
                <Text className="text-xs text-faint flex-1">{f.label}</Text>
                <Text className="text-sm text-ink text-right flex-1">{f.value}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Line items / jobs (inline manage) + totals below. The styled FACTURA
         document is only built for print / share (PDF). */}
      <View className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 mb-4">
        {/* Item count — add-on lines (e.g. a loading fee) ride on their job, so they don't count. */}
        {(() => {
          const n = invoice.lineItems.filter(li => !li.addon).length;
          return n > 0 ? (
            <Text className="text-xs font-semibold uppercase tracking-wide text-faint mb-1">
              {n === 1 ? tInv.jobsSection.itemsCountOne : tInv.jobsSection.itemsCountMany.replace('{{count}}', formatNumberGrouped(n))}
            </Text>
          ) : null;
        })()}
        {(() => {
          const seen = new Set<string>();
          // Display names — the SAME rule the printed document uses, so the
          // screen and the printout/public link always agree.
          const lineNames = resolveLineDescriptions(invoice.lineItems, jobTitles);
          return invoice.lineItems.map((li, idx) => {
            const q = Number(li.qty) || 0;
            const r = Number(li.rate) || 0;
            const jid = li.job_id ?? null;
            // Split-off flat add-on lines (e.g. a loading fee) keep the job_id
            // so they move/remove with the job, but show their own name.
            const isAddon = !!li.addon;
            // The job title stands in for the line name only when the job
            // bills as a SINGLE line (its one line IS the job). An itemized
            // job must show each line's own description — otherwise every
            // row repeats the job name and "4 Tower Assembly" / "Travel Fee"
            // are nowhere to be seen.
            const title = lineNames[idx];
            const showActions = editable && canEdit && !!jid && !isAddon && !!onRemoveJob && !seen.has(jid);
            if (jid) seen.add(jid);
            return (
              <View key={idx} className={`py-2.5 border-b border-border ${li.excluded ? 'opacity-40' : ''}`}>
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    {jid && onJobPress && !isAddon ? (
                      <Pressable onPress={() => onJobPress(jid)} hitSlop={4}>
                        <Text className="text-sm font-medium text-primary">
                          {title}
                          {jobStates?.[jid] ? <Text className="text-xs font-normal text-faint">  {jobStates[jid]}</Text> : null}
                        </Text>
                      </Pressable>
                    ) : (
                      <Text className={isAddon ? 'text-sm text-muted' : 'text-sm text-ink'}>{isAddon ? `+ ${title}` : title}</Text>
                    )}
                    <Text className="text-xs text-faint mt-0.5">
                      {formatNumberGrouped(q)} × {fmt(r)}
                      {(() => {
                        const d = li.service_date ?? (jid && !isAddon ? jobDates?.[jid] : null);
                        return d ? ` · ${formatDate(d)}` : '';
                      })()}
                    </Text>
                    {lineBasisText(li) ? <Text className="text-[11px] text-faint mt-0.5">{lineBasisText(li)}</Text> : null}
                    {li.addonNote ? <Text className="text-[11px] text-faint mt-0.5">{li.addonNote}</Text> : null}
                    {li.passthrough ? (
                      <View className="flex-row items-center gap-1 mt-1">
                        <Building2 size={11} color={c.faint} />
                        <Text className="text-[11px] font-medium text-faint">
                          {tBt.fromTag.replace('{{company}}', li.passthrough.business_name).replace('{{invoice}}', li.passthrough.invoice_number)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View className="flex-row items-center gap-2">
                    {onToggleLineExcluded && canEdit ? (
                      <Pressable onPress={() => onToggleLineExcluded(idx, !li.excluded)} disabled={jobBusy} hitSlop={8} className="p-1 active:opacity-60">
                        {li.excluded ? <EyeOff size={15} color={c.faint} /> : <Eye size={15} color={c.faint} />}
                      </Pressable>
                    ) : null}
                    <Text className={`text-sm font-semibold ${li.excluded ? 'text-faint line-through' : 'text-ink'} tabular-nums`}>{fmt(q * r)}</Text>
                  </View>
                </View>
                {showActions ? (
                  <View className="flex-row justify-end gap-4 mt-1.5">
                    {onEditManualItem ? (
                      <Pressable onPress={() => onEditManualItem(idx)} disabled={jobBusy} hitSlop={6}>
                        <Text className="text-xs font-semibold text-muted">{ui.common.buttons.edit}</Text>
                      </Pressable>
                    ) : null}
                    {onMoveJob ? (
                      <Pressable onPress={() => onMoveJob(jid!)} disabled={jobBusy} hitSlop={6}>
                        <Text className="text-xs font-semibold text-muted">{tInv.jobsSection.moveBtn}</Text>
                      </Pressable>
                    ) : null}
                    <Pressable onPress={() => onRemoveJob!(jid!)} disabled={jobBusy} hitSlop={6}>
                      <Text className="text-xs font-semibold text-red-500">{tInv.jobsSection.removeBtn}</Text>
                    </Pressable>
                  </View>
                ) : canEdit && (!jid || isAddon) && ((onLinkLine && !jid && !isAddon) || (editable && (onEditManualItem || onRemoveManualItem))) ? (
                  // Manual lines AND split-off add-on lines. Link is safe on ANY
                  // status (no total change) so imported paid/sent invoices can be
                  // tied to a job; Edit/Remove stay draft-only.
                  <View className="flex-row justify-end gap-4 mt-1.5">
                    {onLinkLine && !jid && !isAddon ? (
                      <Pressable onPress={() => onLinkLine(idx)} disabled={jobBusy} hitSlop={6}>
                        <Text className="text-xs font-semibold text-muted">{tInv.jobsSection.linkBtn}</Text>
                      </Pressable>
                    ) : null}
                    {editable && onEditManualItem ? (
                      <Pressable onPress={() => onEditManualItem(idx)} disabled={jobBusy} hitSlop={6}>
                        <Text className="text-xs font-semibold text-muted">{ui.common.buttons.edit}</Text>
                      </Pressable>
                    ) : null}
                    {editable && onRemoveManualItem ? (
                      <Pressable onPress={() => onRemoveManualItem(idx)} disabled={jobBusy} hitSlop={6}>
                        <Text className="text-xs font-semibold text-red-500">{tInv.jobsSection.removeBtn}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          });
        })()}

        <View className="flex-row items-center gap-5">
          {editable && onAddJob && canEdit ? (
            <Pressable onPress={onAddJob} disabled={jobBusy} className="self-start py-2 mt-1" hitSlop={6}>
              <Text className="text-sm font-semibold text-primary">+ {tInv.jobsSection.addBtn}</Text>
            </Pressable>
          ) : null}
          {onSortLines && canEdit && invoice.lineItems.length > 1 ? (
            <Pressable onPress={onSortLines} disabled={jobBusy} className="self-start py-2 mt-1" hitSlop={6}>
              <Text className="text-sm font-semibold text-muted">{tInv.jobsSection.sortByDateBtn}{sortLinesDir ? (sortLinesDir === 'desc' ? ' ↓' : ' ↑') : ''}</Text>
            </Pressable>
          ) : null}
        </View>

        {autopriceVerify ? (
          <View className="mt-2 rounded-xl bg-amber-500/10 border border-amber-100 px-3 py-2">
            <Text className="text-xs text-amber-700">{ui.dashboard.jobs.detail.autopriceVerify}</Text>
          </View>
        ) : null}

        {/* Totals — below the items */}
        <View className="mt-3 pt-3 border-t border-border-soft gap-1.5">
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">{t.subtotal}</Text>
            <Text className="text-sm text-ink tabular-nums">{fmt(invoice.subtotalAmount)}</Text>
          </View>
          {/* Shown whenever a rate is set — even if the amount is $0 (e.g.
             no line prices yet), so the configured tax is always visible. */}
          {invoice.taxRate > 0 ? (
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted">{`${t.tax} (${invoice.taxRate}%)`}</Text>
              <Text className="text-sm text-ink tabular-nums">{fmt(invoice.taxAmount)}</Text>
            </View>
          ) : null}
          <View className="flex-row justify-between pt-2 border-t border-border-soft">
            <Text className="text-base font-bold text-ink">{t.total}</Text>
            <Text className="text-base font-bold text-primary tabular-nums">{fmt(invoice.totalAmount)}</Text>
          </View>
          {payments.length > 0 ? (
            <View className="pt-2 border-t border-border-soft gap-1">
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-medium text-muted">{tInv.payments.title} ({payments.length})</Text>
                <Text className="text-sm font-medium text-emerald-700">−{fmt(paidSoFar)}</Text>
              </View>
              {invoice.status !== 'paid' ? (
                <View className="flex-row justify-between">
                  <Text className="text-sm font-semibold text-amber-700">{tInv.payments.remaining}</Text>
                  <Text className="text-sm font-semibold text-amber-700 tabular-nums">{fmt(balanceDue)}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {/* Actions — one full-width primary per status, the rest in a 2-column
         grid (an odd last button grows to the full width). */}
      {(() => {
        type Act = { key: string; label: string; Icon: typeof Send; onPress: () => void; muted?: boolean };
        let primary: Act | null = null;
        const grid: Act[] = [];
        const view: Act | null = onViewInvoice ? { key: 'view', label: tInv.previewBtn, Icon: Eye, onPress: onViewInvoice } : null;
        if (invoice.status === 'draft') {
          if (canEdit && onSendInvoice) primary = { key: 'send', label: tInv.sendInvoice, Icon: Send, onPress: onSendInvoice };
          if (view) grid.push(view);
          if (canEdit) grid.push({ key: 'markSent', label: tInv.markSent, Icon: CheckCircle, onPress: () => onUpdateStatus('sent') });
        } else if (sentLike) {
          if (canEdit) primary = { key: 'paid', label: paidSoFar > 0 ? tInv.payments.recordBtn : tInv.markPaid, Icon: CheckCircle, onPress: () => (onRecordPayment ? onRecordPayment() : onUpdateStatus('paid')) };
          if (canEdit && onResendInvoice) grid.push({ key: 'resend', label: tInv.resendInvoice, Icon: Send, onPress: onResendInvoice });
          if (view) grid.push(view);
          if (canEdit) grid.push({ key: 'unsent', label: tInv.undoSent, Icon: Undo2, onPress: () => onUpdateStatus('draft'), muted: true });
          // Write-off: an invoice the client will never pay. Drops out of overdue.
          if (canWriteOff) grid.push({ key: 'loss', label: tInv.markTotalLoss, Icon: Ban, onPress: () => onUpdateStatus('total_loss'), muted: true });
        } else if (invoice.status === 'total_loss') {
          if (canWriteOff) grid.push({ key: 'reinstate', label: tInv.reinstateInvoice, Icon: Undo2, onPress: () => onUpdateStatus('sent'), muted: true });
          if (view) grid.push(view);
        } else if (invoice.status === 'paid') {
          if (canEdit && onResendInvoice) grid.push({ key: 'resend', label: tInv.resendInvoice, Icon: Send, onPress: onResendInvoice });
          if (view) grid.push(view);
          if (canEdit && onUndoPaid) grid.push({ key: 'undoPaid', label: tInv.payments.undoPaid, Icon: Undo2, onPress: onUndoPaid, muted: true });
        } else if (view) {
          grid.push(view);
        }
        if (!primary && !grid.length) return null;
        return (
          <View className="gap-2.5 mb-4">
            {primary ? (
              <PressableScale scaleTo={0.97} onPress={primary.onPress} disabled={updating} className="flex-row items-center justify-center gap-2 bg-primary py-3.5 rounded-2xl active:opacity-90">
                <primary.Icon size={16} color="#FFFFFF" />
                <Text className="text-white font-semibold">{primary.label}</Text>
              </PressableScale>
            ) : null}
            {grid.length ? (
              <View className="flex-row flex-wrap gap-2.5">
                {grid.map(g => (
                  <Pressable key={g.key} onPress={g.onPress} disabled={updating}
                    className="flex-row items-center justify-center gap-2 border border-border bg-card py-3.5 px-2 rounded-2xl active:bg-surface"
                    style={{ flexBasis: '45%', flexGrow: 1 }}>
                    <g.Icon size={16} color={g.muted ? c.muted : c.ink} />
                    <Text className={`font-semibold ${g.muted ? 'text-muted' : 'text-ink'}`} numberOfLines={1}>{g.label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        );
      })()}

      {footerSlot}

      {/* Overflow actions sheet — canonical bottom-sheet structure (absolute
         backdrop first, card as sibling; see CLAUDE.md). */}
      <RNModal visible={moreOpen} transparent animationType="fade" onRequestClose={() => setMoreOpen(false)}>
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setMoreOpen(false)}
            style={SHEET_BACKDROP}
          />
          <View className="bg-card rounded-t-3xl px-5 pt-3 pb-10" style={sheetSides}>
            <View className="items-center mb-3"><View className="w-10 h-1 bg-border rounded-full" /></View>
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-base font-bold text-ink">{tInv.moreActionsTitle}</Text>
              <Pressable onPress={() => setMoreOpen(false)} hitSlop={8} className="p-1.5 rounded-lg active:bg-border-soft">
                <X size={18} color={c.muted} />
              </Pressable>
            </View>
            {onViewPrices ? (
              <Pressable onPress={() => { setMoreOpen(false); onViewPrices(); }} className="flex-row items-center gap-3 py-3.5 border-b border-border-soft active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-border-soft items-center justify-center"><DollarSign size={18} color={c.muted} /></View>
                <Text className="text-base text-ink font-medium">{tInv.clientPrices.viewBtn}</Text>
              </Pressable>
            ) : null}
            {onDuplicate ? (
              <Pressable onPress={() => { setMoreOpen(false); onDuplicate(); }} className="flex-row items-center gap-3 py-3.5 border-b border-border-soft active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-border-soft items-center justify-center"><Copy size={18} color={c.muted} /></View>
                <Text className="text-base text-ink font-medium">{tInv.duplicateBtn}</Text>
              </Pressable>
            ) : null}
            {onAutoprice && canEdit ? (
              <Pressable onPress={() => { setMoreOpen(false); onAutoprice(); }} className="flex-row items-center gap-3 py-3.5 border-b border-border-soft active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-primary/10 items-center justify-center"><DollarSign size={18} color={c.primary} /></View>
                <Text className="text-base text-ink font-medium">{ui.dashboard.jobs.detail.autopriceBtn}</Text>
              </Pressable>
            ) : null}
            {onAutoname && canEdit ? (
              <Pressable onPress={() => { setMoreOpen(false); onAutoname(); }} className="flex-row items-center gap-3 py-3.5 border-b border-border-soft active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-primary/10 items-center justify-center"><Pencil size={18} color={c.primary} /></View>
                <Text className="text-base text-ink font-medium">{tInv.autonameBtn}</Text>
              </Pressable>
            ) : null}
            {onClearPrices && canEdit ? (
              <Pressable onPress={() => { setMoreOpen(false); onClearPrices(); }} className="flex-row items-center gap-3 py-3.5 border-b border-border-soft active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-border-soft items-center justify-center"><Eraser size={18} color={c.muted} /></View>
                <Text className="text-base text-ink font-medium">{tInv.jobsSection.clearPricesBtn}</Text>
              </Pressable>
            ) : null}
            {onBillThrough && canEdit ? (
              <Pressable onPress={() => { setMoreOpen(false); onBillThrough(); }} className="flex-row items-center gap-3 py-3.5 border-b border-border-soft active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-border-soft items-center justify-center"><Building2 size={18} color={c.muted} /></View>
                {/* Names the state it's in: the sheet it opens shows the
                    existing link with view/remove, not the picker. */}
                <Text className="text-base text-ink font-medium">
                  {invoice.billedThrough?.length ? tBt.linkedAction : tBt.action}
                </Text>
              </Pressable>
            ) : null}
            {onLinkExisting && canEdit ? (
              <Pressable onPress={() => { setMoreOpen(false); onLinkExisting(); }} className="flex-row items-center gap-3 py-3.5 border-b border-border-soft active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-border-soft items-center justify-center"><FileSymlink size={18} color={c.muted} /></View>
                <Text className="text-base text-ink font-medium">{tBt.linkAction}</Text>
              </Pressable>
            ) : null}
            {onShareLink ? (
              <Pressable onPress={() => { setMoreOpen(false); onShareLink(); }} className="flex-row items-center gap-3 py-3.5 active:opacity-60">
                <View className="w-9 h-9 rounded-xl bg-border-soft items-center justify-center"><Link2 size={18} color={c.muted} /></View>
                <Text className="text-base text-ink font-medium">{tInv.shareLinkAction}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </RNModal>

      {/* Last edited — bottom of the page. */}
      {invoice.updatedAt && invoice.updatedAt !== invoice.createdAt ? (
        <Text className="text-xs text-faint text-center mt-2">
          {tInv.lastEditedLabel}: {formatDateTimeLong(invoice.updatedAt, dateLoc)}
          {invoice.updatedByName ? ` · ${tInv.byUser.replace('{{name}}', invoice.updatedByName)}` : ''}
        </Text>
      ) : null}
    </ScrollView>
  );
}
