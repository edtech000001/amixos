'use client';

// Web-only InvoiceDetailScreen — plain HTML + Tailwind. Same exported API as
// InvoiceDetailScreen.tsx so the web page wrapper is untouched and the bundler
// resolves this .web.tsx variant automatically.

import { lineBasisText, type PriceBasis } from '../../lib/priceSheet';
import { useState, type ReactNode } from 'react';
import { SkeletonCard, SkeletonDetail } from '../../ui/Skeleton';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  ChevronDown,
  Printer,
  Link2,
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
  MoreHorizontal,
  ExternalLink,
  FileSymlink,
} from 'lucide-react';
import { useLang } from '../../i18n';
import {
  getInvoiceLabels,
  getInvoiceDateLocale,
  type InvoiceLang,
} from '../../i18n/invoice';
import { formatDateLong, formatDateShort, formatDateTimeLong, daysOverdue, daysSince, formatNumberGrouped } from '../../lib/format';
import { Tooltip } from '../../ui/Tooltip';
import {
  type InvoiceBranding,
  type InvoiceTemplateConfig,
  resolveLineDescriptions,
} from '../../lib/invoiceTemplate';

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
  /** Custom fields (invoice_field_templates), pre-formatted for display. */
  customFields?: { label: string; value: string; key?: string }[];
  /** Row audit timestamps (ISO). createdAt → header; updatedAt → footer. */
  createdAt: string;
  updatedAt: string | null;
  /** Auditing user ids (migration 150) + their resolved display names. */
  createdBy?: string | null;
  updatedBy?: string | null;
  createdByName?: string | null;
  updatedByName?: string | null;
  clients: InvoiceDetailClient[];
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
  onBack: () => void;
  onUpdateStatus: (status: 'sent' | 'paid' | 'draft' | 'total_loss') => Promise<void> | void;
  /** Print / download PDF. Hidden if not provided. */
  onPrint?: () => void;
  /** Copy/share the public invoice link. Hidden if not provided. */
  onShareLink?: () => void;
  /** Optional: open the edit form. Pencil icon hidden when not provided. */
  onEdit?: () => void;
  /** Optional: open the new-invoice form prefilled from this one. */
  onDuplicate?: () => void;
  /** Optional: trigger delete (caller handles confirm). Trash hidden when not provided. */
  onDelete?: () => void;
  /** Autoprice: fill in unpriced ($0) lines from the price sheet. Button hidden
   *  when not provided (e.g. no price-sheet items or a sent/paid invoice). */
  onAutoprice?: () => void;
  /** Opens the read-only "prices for this client" sheet (platform-owned). */
  onViewPrices?: () => void;
  /** The docked prices panel is open (wide screens): hide the summary column
   *  and the View prices button so the line items get the room. */
  pricesPanelOpen?: boolean;
  /** Autoname (gated pilot): normalize the linked jobs' titles. */
  onAutoname?: () => void;
  /** Reset all lines to unpriced ($0) so Autoprice can re-run clean (e.g. after
   *  fixing a state price). Shown next to Autoprice. */
  onClearPrices?: () => void;
  /** Show the amber "please verify pricing" note after an autoprice run. */
  autopriceVerify?: boolean;
  // Inline job management — Move / Remove on each job-backed line, Add job below.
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
  /** Open a job's detail (line-item title becomes a link). */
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
  /** Open the record-payment dialog. Falls back to onUpdateStatus('paid'). */
  onRecordPayment?: () => void;
  /** Edit a recorded payment (opens the record sheet pre-filled). */
  onEditPayment?: (payment: InvoicePaymentRow) => void;
  /** View a payment's photo full-size (thumbnail clicked in the ledger). */
  onViewPaymentPhoto?: (payment: InvoicePaymentRow) => void;
  /** Delete a recorded payment (caller confirms + reverts status if needed). */
  onDeletePayment?: (payment: InvoicePaymentRow) => void;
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
  /** Bill this invoice's lines through another company. Hidden when not
   *  provided (user isn't in another company that can invoice). */
  onBillThrough?: () => void;
  /** Link to an invoice another company ALREADY billed by hand. Only passed
   *  while this invoice has no link yet. */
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
  loading,
  invoice,
  canEdit = true,
  canWriteOff = true,
  updating,
  onBack,
  onUpdateStatus,
  onPrint,
  onShareLink,
  onEdit,
  onDuplicate,
  onDelete,
  onMoveJob,
  onRemoveJob,
  onAddJob,
  onSortLines,
  sortLinesDir,
  onAutoprice,
  onViewPrices,
  pricesPanelOpen = false,
  onAutoname,
  onClearPrices,
  autopriceVerify,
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
  const { t: ui, locale } = useLang();
  const tInv = ui.dashboard.invoices;
  const tBt = tInv.billThrough;
  const tStatus = ui.dashboard.invoiceStatus;
  // Hooks must run before the early returns below (Rules of Hooks).
  // null = auto (expand short lists, collapse 3+); a click pins the choice.

  if (loading) {
    // Back arrow + invoice title, then the document card and its totals block.
    return (
      <SkeletonDetail>
        <SkeletonCard lines={2} />
        <SkeletonCard lines={8} />
      </SkeletonDetail>
    );
  }

  if (!invoice) {
    return (
      <div className="p-6">
        <p className="text-faint">{tInv.notFound}</p>
      </div>
    );
  }

  // SCREEN labels/dates follow the APP language. invoice.language is the
  // PRINTED document's language (client-facing PDF / public link) and only
  // applies there — mixing it into the screen made an English app show
  // "Fecha de emisión" on imported Spanish-language invoices.
  const uiLang: InvoiceLang = locale === 'en' ? 'en' : 'es';
  const t = getInvoiceLabels(uiLang);
  // Occasional header actions (autoname, bill-through) sit behind "…",
  // mirroring the mobile more-actions sheet.
  const [moreOpen, setMoreOpen] = useState(false);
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
  // Overdue is just a sent invoice past its due date — it still needs the
  // Mark paid / Undo actions and the partial-payment UI.
  const sentLike = invoice.status === 'sent' || invoice.status === 'overdue';
  const isPartial = sentLike && paidSoFar > 0;
  // Line items are only editable while the invoice is a Draft. Once sent/paid
  // the document is frozen — hide Edit/Move/Remove/Add job (Undo sent re-opens it).
  const editable = invoice.status === 'draft';

  const formatDate = (iso: string) => formatDateLong(iso, dateLoc);

  return (
    <div className="px-6 lg:px-8 pt-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Tooltip tip="back">
            <button type="button" onClick={onBack}
              className="p-2 rounded-xl hover:bg-border-soft transition-colors">
              <ArrowLeft size={18} className="text-muted" />
            </button>
          </Tooltip>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-ink">{invoice.invoiceNumber}</h1>
              <span className={`px-3.5 py-1.5 rounded-full text-sm font-bold ${pillBg} ${pillText}`}>
                {statusLabel}
              </span>
              {isPartial ? (
                <span className="px-3.5 py-1.5 rounded-full text-sm font-bold bg-amber-100 text-amber-700">
                  {tInv.payments.partialPill}
                </span>
              ) : null}
              {/* Summary column is hidden while pricing; the total stays in
                  view here so each price you set still shows its effect. */}
              {pricesPanelOpen ? (
                <span className="hidden lg:inline ml-2 text-xl font-bold text-ink tabular-nums">
                  {fmt(invoice.totalAmount - (invoice.passthroughAmount ?? 0))}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-faint mt-0.5">
              {tInv.createdLabel}: {formatDateTimeLong(invoice.createdAt, dateLoc)}
              {invoice.createdByName ? ` · ${tInv.byUser.replace('{{name}}', invoice.createdByName)}` : ''}
            </p>
          </div>
        </div>
        {/* nowrap: the header row above wraps this whole group onto its own
           line when space is tight, which reads fine. What looked broken was
           labels splitting INSIDE a button ("Bill through another / company"). */}
        <div className="flex items-center gap-1 flex-nowrap whitespace-nowrap">
          {/* Icons match the mobile more-actions sheet exactly (DollarSign for
             prices, Pencil for autoname) so the two platforms read the same. */}
          {onViewPrices && !pricesPanelOpen ? (
            <button type="button" onClick={onViewPrices} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border hover:bg-surface text-sm font-semibold text-muted transition-colors mr-1">
              <DollarSign size={15} /> {tInv.clientPrices.viewBtn}
            </button>
          ) : null}
          {onAutoprice && canEdit ? (
            <Tooltip tip="autoprice" labelled>
              <button type="button" onClick={onAutoprice} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border hover:bg-surface text-sm font-semibold text-primary transition-colors mr-1">
                <DollarSign size={15} /> {ui.dashboard.jobs.detail.autopriceBtn}
              </button>
            </Tooltip>
          ) : null}
          {onClearPrices && canEdit ? (
            <button type="button" onClick={onClearPrices} className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border hover:bg-surface text-sm font-semibold text-muted transition-colors mr-1">
              <Eraser size={15} /> {tInv.jobsSection.clearPricesBtn}
            </button>
          ) : null}

          {/* The occasional actions live behind "…" the way they already do on
             mobile — the header had five text buttons plus four icons, which
             crowded out the ones used every time. */}
          {((onAutoname || onBillThrough || onLinkExisting) && canEdit) || onDuplicate ? (
            <div className="relative mr-1">
              <Tooltip label={tInv.moreActionsTitle}>
                <button
                  type="button"
                  onClick={() => setMoreOpen(v => !v)}
                  className="p-2 rounded-xl hover:bg-border-soft transition-colors"
                  aria-haspopup="menu"
                  aria-expanded={moreOpen}
                >
                  <MoreHorizontal size={18} className="text-muted" />
                </button>
              </Tooltip>
              {moreOpen ? (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMoreOpen(false)} />
                  <div className="absolute right-0 mt-2 w-max min-w-[16rem] bg-card rounded-2xl border border-border-soft shadow-lg overflow-hidden z-20">
                    {onDuplicate ? (
                      <button
                        type="button"
                        onClick={() => { setMoreOpen(false); onDuplicate(); }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface text-left border-b border-border-soft"
                      >
                        <Copy size={16} className="text-muted shrink-0" />
                        <span className="text-sm font-medium text-ink whitespace-nowrap">{tInv.duplicateBtn}</span>
                      </button>
                    ) : null}
                    {onAutoname && canEdit ? (
                      <button
                        type="button"
                        onClick={() => { setMoreOpen(false); onAutoname(); }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface text-left border-b border-border-soft"
                      >
                        <Pencil size={16} className="text-primary shrink-0" />
                        <span className="text-sm font-medium text-ink whitespace-nowrap">{tInv.autonameBtn}</span>
                      </button>
                    ) : null}
                    {onBillThrough && canEdit ? (
                      <button
                        type="button"
                        onClick={() => { setMoreOpen(false); onBillThrough(); }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface text-left"
                      >
                        <Building2 size={16} className="text-muted shrink-0" />
                        {/* Names the state it's in: the sheet it opens shows
                            the existing link with view/remove, not the picker. */}
                        <span className="text-sm font-medium text-ink whitespace-nowrap">
                          {invoice.billedThrough?.length ? tBt.linkedAction : tBt.action}
                        </span>
                      </button>
                    ) : null}
                    {onLinkExisting && canEdit ? (
                      <button
                        type="button"
                        onClick={() => { setMoreOpen(false); onLinkExisting(); }}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface text-left"
                      >
                        <FileSymlink size={16} className="text-muted shrink-0" />
                        <span className="text-sm font-medium text-ink whitespace-nowrap">{tBt.linkAction}</span>
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          ) : null}
          {onShareLink ? (
            <Tooltip tip="shareLink">
              <button type="button" onClick={onShareLink}
                className="p-2 rounded-xl hover:bg-border-soft transition-colors">
                <Link2 size={18} className="text-muted" />
              </button>
            </Tooltip>
          ) : null}
          {onPrint ? (
            <Tooltip tip="print">
              <button type="button" onClick={onPrint}
                className="p-2 rounded-xl hover:bg-border-soft transition-colors">
                <Printer size={18} className="text-muted" />
              </button>
            </Tooltip>
          ) : null}
          {onEdit && canEdit ? (
            <Tooltip tip="edit">
              <button type="button" onClick={onEdit}
                className="p-2 rounded-xl hover:bg-border-soft transition-colors">
                <Pencil size={18} className="text-muted" />
              </button>
            </Tooltip>
          ) : null}
          {onDelete ? (
            <Tooltip tip="delete">
              <button type="button" onClick={onDelete}
                className="p-2 rounded-xl hover:bg-red-500/10 transition-colors">
                <Trash2 size={18} className="text-red-500" />
              </button>
            </Tooltip>
          ) : null}
        </div>
      </div>

      {/* Two-column grid on wide screens: summary cards left, line items +
         actions right — mirrors the job detail layout. Stacks on small. */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className={`flex flex-col gap-4 ${pricesPanelOpen ? 'lg:hidden' : ''}`}>
        {/* Quick total */}
        <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <DollarSign size={18} className="text-primary" />
          </div>
          {/* With lines billed for another company (240) the headline is
             THIS business's share; the client-facing amount sits underneath,
             since that's what the client pays and payments track. */}
          {(invoice.passthroughAmount ?? 0) > 0 ? (
            <div className="min-w-0">
              <p className="text-xs text-faint font-medium">
                {businessName ? tBt.ownShare.replace('{{company}}', businessName) : t.total}
              </p>
              <p className="text-xl font-bold text-ink tabular-nums">{fmt(invoice.totalAmount - (invoice.passthroughAmount ?? 0))}</p>
              <p className="text-xs text-muted mt-0.5">
                {tBt.clientPays.replace('{{total}}', fmt(invoice.totalAmount)).replace('{{amount}}', fmt(invoice.passthroughAmount ?? 0))}
              </p>
            </div>
          ) : (
            <div>
              <p className="text-xs text-faint font-medium">{t.total}</p>
              <p className="text-xl font-bold text-ink tabular-nums">{fmt(invoice.totalAmount)}</p>
            </div>
          )}
        </div>

        {/* Source side: where this invoice's lines were billed through. Its
           own status/amount are untouched — the other company pays it later. */}
        {invoice.billedThrough?.length ? (
          <div className={`rounded-2xl border shadow-sm p-4 flex flex-col gap-1.5 ${
            invoice.status !== 'paid' && invoice.billedThrough.some(b => b.client_paid_at)
              ? 'bg-amber-500/10 border-amber-500/40'
              : 'bg-card border-border-soft'
          }`}>
            {invoice.billedThrough.map(b => {
              // The banner opens the other company's invoice directly — the
              // obvious thing to want from here, and otherwise three clicks
              // away through the "…" menu.
              // Once the client has paid the OTHER company (migration 250) and
              // this invoice is still unpaid, it's the reminder to collect.
              const owed = !!b.client_paid_at && invoice.status !== 'paid';
              const label = owed
                ? tBt.clientPaid
                    .replace('{{company}}', b.business_name)
                    .replace('{{date}}', formatDate(b.client_paid_at as string))
                    .replace('{{amount}}', fmt(balanceDue))
                : tBt.billedVia
                    .replace('{{company}}', b.business_name)
                    .replace('{{invoice}}', b.invoice_number);
              return onViewBilledThrough ? (
                <button
                  key={b.invoice_id}
                  type="button"
                  onClick={() => onViewBilledThrough(b.business_id, b.invoice_id)}
                  title={tBt.viewTarget}
                  className={`group flex items-center gap-2 text-sm text-left transition-colors ${owed ? 'text-amber-700 font-semibold' : 'text-muted hover:text-ink'}`}
                >
                  <Building2 size={14} className="shrink-0" />
                  <span className="flex-1">{label}</span>
                  <ExternalLink size={14} className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ) : (
                <p key={b.invoice_id} className={`flex items-center gap-2 text-sm ${owed ? 'text-amber-700 font-semibold' : 'text-muted'}`}>
                  <Building2 size={14} className="shrink-0" />
                  {label}
                </p>
              );
            })}
          </div>
        ) : null}

        {/* Client — name, business, address */}
        <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
          <p className="text-[11px] text-faint font-semibold uppercase tracking-wide mb-1">{t.billTo}</p>
          {invoice.clients.length ? invoice.clients.map((c, i) => {
            const cityStateZip = [[c.city, c.state].filter(Boolean).join(', '), c.zip].filter(Boolean).join(' ');
            const loc = [c.address, cityStateZip].filter(Boolean).join(' · ');
            return (
              <div key={i} className={i > 0 ? 'mt-3 pt-3 border-t border-border-soft' : ''}>
                {onClientPress && c.id ? (
                  <button type="button" onClick={() => onClientPress(c.id!)} className="text-base font-semibold text-primary hover:underline text-left">
                    {c.firstName} {c.lastName}
                  </button>
                ) : (
                  <p className="text-base font-semibold text-ink">{c.firstName} {c.lastName}</p>
                )}
                {c.company ? <p className="text-sm text-muted mt-0.5">{c.company}</p> : null}
                {loc ? <p className="text-sm text-muted mt-0.5">{loc}</p> : null}
                {c.phoneCell ? <p className="text-sm text-muted mt-0.5">{c.phoneCell}</p> : null}
              </div>
            );
          }) : <p className="text-sm text-faint">—</p>}
        </div>

        {/* Dates — combined */}
        <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Calendar size={18} className="text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-faint font-medium">{t.issueDate}</p>
              <p className="text-sm font-semibold text-ink">{formatDate(invoice.issueDate)}</p>
            </div>
          </div>
          {showSent ? (
            <div className="flex items-center gap-3 pt-3 border-t border-border-soft">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Send size={18} className="text-emerald-500" />
              </div>
              <div>
                <p className="text-xs text-faint font-medium">{tInv.markSentDateLabel}</p>
                <p className="text-sm font-semibold text-ink">
                  {formatDate(invoice.sentAt!)}
                  {sentNote ? <span className="text-xs font-medium text-muted">{`  ·  ${sentNote}`}</span> : null}
                </p>
              </div>
            </div>
          ) : null}
          <div className="flex items-center gap-3 pt-3 border-t border-border-soft">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <FileText size={18} className="text-amber-500" />
            </div>
            <div>
              <p className="text-xs text-faint font-medium">{t.dueDate}</p>
              <p className="text-sm font-semibold text-ink">
                {invoice.dueDate ? formatDate(invoice.dueDate) : '—'}
                {dateNote ? <span className="text-xs font-medium text-muted">{`  ·  ${dateNote}`}</span> : null}
              </p>
            </div>
          </div>
        </div>

        {/* Payment reminders — only while the invoice is still open. */}
        {sentLike ? remindersSlot : null}

        {/* Notes */}
        {invoice.notes ? (
          <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
            <p className="text-[11px] text-faint font-semibold uppercase tracking-wide">{t.notes}</p>
            <p className="text-sm text-ink mt-1 whitespace-pre-wrap">{invoice.notes}</p>
          </div>
        ) : null}

        {/* Internal notes — app-only, tinted amber to signal it's private and
           never shown to the client. */}
        {invoice.internalNotes ? (
          <div className="bg-amber-500/10 rounded-2xl border border-amber-500/30 shadow-sm p-5">
            <p className="text-[11px] text-amber-600 font-semibold uppercase tracking-wide">{t.internalNotes}</p>
            <p className="text-sm text-ink mt-1 whitespace-pre-wrap">{invoice.internalNotes}</p>
          </div>
        ) : null}

        {commissionSlot}

        {/* Payment summary for a paid invoice with no itemized ledger rows
           (legacy / imported / simple mark-paid) — the ledger card inside the
           totals already covers rows with method/date/photo. */}
        {/* PAYMENTS card — THE payments display: every ledger row with photo /
           edit / delete (the totals card keeps a one-line summary). Legacy
           invoices (pre-192 backfill) fall back to the stamped method/date. */}
        {payments.length > 0 || (invoice.status === 'paid' && (invoice.paidAt || invoice.paymentMethod)) ? (
          <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
            <p className="text-[11px] text-emerald-600 font-semibold uppercase tracking-wide mb-2">{tInv.payments.title}</p>
            {payments.length > 0 ? (
              <div className="flex flex-col gap-3">
                {payments.map(p => (
                  // Photo · method over date · amount — two lines so the date never wraps.
                  <div key={p.id} className="flex items-center gap-3 group">
                    {p.photoUrl && onViewPaymentPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.photoUrl} alt="" onClick={() => onViewPaymentPhoto(p)}
                        style={{ transform: `rotate(${p.photoRotation ?? 0}deg)` }}
                        className="w-11 h-11 rounded-xl object-cover cursor-pointer border border-border shrink-0 hover:opacity-80 transition" />
                    ) : (
                      <span className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0"><DollarSign size={18} className="text-emerald-600" /></span>
                    )}
                    {/* Narrow column (~220px): amount shares the method line and the
                        hover actions share the date line, so the text never collapses. */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-ink truncate">{p.method ?? '—'}</p>
                        <span className="text-sm font-semibold text-emerald-600 tabular-nums whitespace-nowrap">−{fmt(p.amount)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-faint truncate">{formatDateShort(p.paidOn, dateLoc)}</p>
                        {canEdit && (onEditPayment || onDeletePayment) ? (
                          <span className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                            {onEditPayment ? (
                              <button type="button" onClick={() => onEditPayment(p)} disabled={updating} aria-label="Edit"
                                className="p-1 rounded-lg text-faint hover:text-primary hover:bg-primary/10">
                                <Pencil size={13} />
                              </button>
                            ) : null}
                            {onDeletePayment ? (
                              <button type="button" onClick={() => onDeletePayment(p)} disabled={updating} aria-label="Delete"
                                className="p-1 rounded-lg text-faint hover:text-red-500 hover:bg-red-500/10">
                                <Trash2 size={13} />
                              </button>
                            ) : null}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
                {invoice.status !== 'paid' ? (
                  <div className="flex justify-between pt-3 border-t border-border-soft">
                    <span className="text-sm font-semibold text-amber-700">{tInv.payments.remaining}</span>
                    <span className="text-sm font-semibold text-amber-700 tabular-nums">{fmt(balanceDue)}</span>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-ink">
                {[invoice.paymentMethod, invoice.paidAt ? formatDate(invoice.paidAt) : null].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        ) : null}

        {/* Custom fields (invoice_field_templates) — read-only. */}
        {invoice.customFields && invoice.customFields.length > 0 ? (
          <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
            <p className="text-[11px] text-faint font-semibold uppercase tracking-wide mb-2">{ui.dashboard.employees.modal.customFieldsHeading}</p>
            <div className="flex flex-col gap-2">
              {invoice.customFields.map(f => (
                <div key={f.key ?? f.label} className="flex justify-between gap-3">
                  <span className="text-xs text-faint">{f.label}</span>
                  <span className="text-sm text-ink text-right">{f.value}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        </div>

        <div className={`${pricesPanelOpen ? 'lg:col-span-3' : 'lg:col-span-2'} flex flex-col gap-4`}>
        {/* Line items / jobs (inline manage) + totals below. The styled FACTURA
           document is only built for print / share (PDF). */}
        <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
          {/* Item count — add-on lines (e.g. a loading fee) ride on their job, so they don't count. */}
          {(() => {
            const n = invoice.lineItems.filter(li => !li.addon).length;
            return n > 0 ? (
              <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-1">
                {n === 1 ? tInv.jobsSection.itemsCountOne : tInv.jobsSection.itemsCountMany.replace('{{count}}', formatNumberGrouped(n))}
              </p>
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
                <div key={idx} className={`flex items-center justify-between gap-3 py-2.5 border-b border-border ${li.excluded ? 'opacity-40' : ''}`}>
                  <div className="flex-1 pr-3 min-w-0">
                    {jid && onJobPress && !isAddon ? (
                      <button onClick={() => onJobPress(jid)} className="block text-sm font-medium text-primary hover:underline text-left max-w-full [overflow-wrap:anywhere]">
                        {title}
                        {jobStates?.[jid] ? <span className="ml-2 text-xs font-normal text-faint">{jobStates[jid]}</span> : null}
                      </button>
                    ) : (
                      <p className={isAddon ? 'text-sm text-muted [overflow-wrap:anywhere]' : 'text-sm text-ink [overflow-wrap:anywhere]'}>{isAddon ? `+ ${title}` : title}</p>
                    )}
                    <p className="text-xs text-faint mt-0.5">
                      {formatNumberGrouped(q)} × {fmt(r)}
                      {(() => {
                        const d = li.service_date ?? (jid && !isAddon ? jobDates?.[jid] : null);
                        return d ? ` · ${formatDate(d)}` : '';
                      })()}
                    </p>
                    {lineBasisText(li) ? <p className="text-[11px] text-faint mt-0.5">{lineBasisText(li)}</p> : null}
                    {li.addonNote ? <p className="text-[11px] text-faint mt-0.5">{li.addonNote}</p> : null}
                    {li.passthrough ? (
                      <p className="flex items-center gap-1 text-[11px] font-medium text-faint mt-1">
                        <Building2 size={11} />
                        {tBt.fromTag.replace('{{company}}', li.passthrough.business_name).replace('{{invoice}}', li.passthrough.invoice_number)}
                      </p>
                    ) : null}
                    {/* Actions on their own line so the item name gets the full
                        width (no clipping in split view). */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 empty:hidden">
                      {/* Link is safe on ANY status (no total change) — so imported
                          paid/sent invoices can be tied to a job without unlocking. */}
                      {onLinkLine && canEdit && !jid && !isAddon ? (
                        <button onClick={() => onLinkLine(idx)} disabled={jobBusy} className="text-xs font-semibold text-muted hover:text-primary disabled:opacity-40">
                          {tInv.jobsSection.linkBtn}
                        </button>
                      ) : null}
                      {showActions ? (
                        <>
                          {onEditManualItem ? (
                            <button onClick={() => onEditManualItem(idx)} disabled={jobBusy} className="text-xs font-semibold text-muted hover:text-primary disabled:opacity-40">
                              {ui.common.buttons.edit}
                            </button>
                          ) : null}
                          {onMoveJob ? (
                            <button onClick={() => onMoveJob(jid!)} disabled={jobBusy} className="text-xs font-semibold text-muted hover:text-primary disabled:opacity-40">
                              {tInv.jobsSection.moveBtn}
                            </button>
                          ) : null}
                          <button onClick={() => onRemoveJob!(jid!)} disabled={jobBusy} className="text-xs font-semibold text-red-500 hover:text-red-600 disabled:opacity-40">
                            {tInv.jobsSection.removeBtn}
                          </button>
                        </>
                      ) : editable && canEdit && (!jid || isAddon) && (onEditManualItem || onRemoveManualItem) ? (
                        // Manual lines AND split-off add-on lines (loading fee, etc.):
                        // per-line Edit/Remove by index so a stray fee can be deleted.
                        <>
                          {onEditManualItem ? (
                            <button onClick={() => onEditManualItem(idx)} disabled={jobBusy} className="text-xs font-semibold text-muted hover:text-primary disabled:opacity-40">
                              {ui.common.buttons.edit}
                            </button>
                          ) : null}
                          {onRemoveManualItem ? (
                            <button onClick={() => onRemoveManualItem(idx)} disabled={jobBusy} className="text-xs font-semibold text-red-500 hover:text-red-600 disabled:opacity-40">
                              {tInv.jobsSection.removeBtn}
                            </button>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 self-start">
                    {onToggleLineExcluded && canEdit ? (
                      <button
                        type="button"
                        onClick={() => onToggleLineExcluded(idx, !li.excluded)}
                        disabled={jobBusy}
                        title={li.excluded ? undefined : tInv.jobsSection.excludeHint}
                        className="p-1 rounded-lg text-faint hover:text-primary hover:bg-primary/10 disabled:opacity-40"
                      >
                        {li.excluded ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    ) : null}
                    <p className={`text-sm font-semibold min-w-[6rem] text-right [overflow-wrap:anywhere] ${li.excluded ? 'text-faint line-through' : 'text-ink'} tabular-nums`}>{fmt(q * r)}</p>
                  </div>
                </div>
              );
            });
          })()}

          <div className="flex items-center gap-5">
            {editable && onAddJob && canEdit ? (
              <button onClick={onAddJob} disabled={jobBusy} className="mt-3 text-sm font-semibold text-primary hover:underline disabled:opacity-40">
                + {tInv.jobsSection.addBtn}
              </button>
            ) : null}
            {onSortLines && canEdit && invoice.lineItems.length > 1 ? (
              <button onClick={onSortLines} disabled={jobBusy} className="mt-3 text-sm font-semibold text-muted hover:text-primary hover:underline disabled:opacity-40">
                {tInv.jobsSection.sortByDateBtn}{sortLinesDir ? (sortLinesDir === 'desc' ? ' ↓' : ' ↑') : ''}
              </button>
            ) : null}
          </div>

          {autopriceVerify ? (
            <div className="mt-3 rounded-xl bg-amber-500/10 border border-amber-100 px-3 py-2 text-xs text-amber-700">
              {ui.dashboard.jobs.detail.autopriceVerify}
            </div>
          ) : null}

          {/* Totals — below the items */}
          <div className="mt-3 pt-3 border-t border-border-soft flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-sm text-muted">{t.subtotal}</span>
              <span className="text-sm text-ink tabular-nums">{fmt(invoice.subtotalAmount)}</span>
            </div>
            {/* Shown whenever a rate is set — even if the amount is $0 (e.g.
               no line prices yet), so the configured tax is always visible. */}
            {invoice.taxRate > 0 ? (
              <div className="flex justify-between">
                <span className="text-sm text-muted">{`${t.tax} (${invoice.taxRate}%)`}</span>
                <span className="text-sm text-ink tabular-nums">{fmt(invoice.taxAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between pt-2 border-t border-border-soft">
              <span className="text-base font-bold text-ink">{t.total}</span>
              <span className="text-base font-bold text-primary tabular-nums">{fmt(invoice.totalAmount)}</span>
            </div>
            {payments.length > 0 ? (
              <div className="pt-2 border-t border-border-soft flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted">{tInv.payments.title} ({payments.length})</span>
                  <span className="text-sm font-medium text-emerald-700">−{fmt(paidSoFar)}</span>
                </div>
                {invoice.status !== 'paid' ? (
                  <div className="flex justify-between">
                    <span className="text-sm font-semibold text-amber-700">{tInv.payments.remaining}</span>
                    <span className="text-sm font-semibold text-amber-700 tabular-nums">{fmt(balanceDue)}</span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Actions — one full-width primary per status, the rest in a 2-column
            grid (an odd last button spans both columns). */}
        {(() => {
          type Act = { key: string; label: string; Icon: typeof Send; onClick: () => void; muted?: boolean; tip?: 'sendInvoice' | 'resendInvoice' };
          let primary: Act | null = null;
          const grid: Act[] = [];
          const view: Act | null = onViewInvoice ? { key: 'view', label: tInv.previewBtn, Icon: Eye, onClick: onViewInvoice } : null;
          if (invoice.status === 'draft') {
            if (canEdit && onSendInvoice) primary = { key: 'send', label: tInv.sendInvoice, Icon: Send, onClick: onSendInvoice, tip: 'sendInvoice' };
            if (view) grid.push(view);
            if (canEdit) grid.push({ key: 'markSent', label: tInv.markSent, Icon: CheckCircle, onClick: () => onUpdateStatus('sent') });
          } else if (sentLike) {
            if (canEdit) primary = { key: 'paid', label: paidSoFar > 0 ? tInv.payments.recordBtn : tInv.markPaid, Icon: CheckCircle, onClick: () => (onRecordPayment ? onRecordPayment() : onUpdateStatus('paid')) };
            if (canEdit && onResendInvoice) grid.push({ key: 'resend', label: tInv.resendInvoice, Icon: Send, onClick: onResendInvoice, tip: 'resendInvoice' });
            if (view) grid.push(view);
            if (canEdit) grid.push({ key: 'unsent', label: tInv.undoSent, Icon: Undo2, onClick: () => onUpdateStatus('draft'), muted: true });
            // Write-off: an invoice the client will never pay. Drops out of overdue.
            if (canWriteOff) grid.push({ key: 'loss', label: tInv.markTotalLoss, Icon: Ban, onClick: () => onUpdateStatus('total_loss'), muted: true });
          } else if (invoice.status === 'total_loss') {
            if (canWriteOff) grid.push({ key: 'reinstate', label: tInv.reinstateInvoice, Icon: Undo2, onClick: () => onUpdateStatus('sent'), muted: true });
            if (view) grid.push(view);
          } else if (invoice.status === 'paid') {
            if (canEdit && onResendInvoice) grid.push({ key: 'resend', label: tInv.resendInvoice, Icon: Send, onClick: onResendInvoice });
            if (view) grid.push(view);
            if (canEdit && onUndoPaid) grid.push({ key: 'undoPaid', label: tInv.payments.undoPaid, Icon: Undo2, onClick: onUndoPaid, muted: true });
          } else if (view) {
            grid.push(view);
          }
          if (!primary && !grid.length) return null;
          const primaryBtn = primary ? (
            <button onClick={primary.onClick} disabled={updating} className="w-full flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-2xl font-semibold hover:opacity-90 disabled:opacity-60">
              <primary.Icon size={16} /> {primary.label}
            </button>
          ) : null;
          return (
            <div className="flex flex-col gap-2">
              {primary?.tip ? <Tooltip tip={primary.tip} labelled>{primaryBtn}</Tooltip> : primaryBtn}
              {grid.length ? (
                <div className="grid grid-cols-2 gap-2">
                  {grid.map((g, i) => (
                    <button key={g.key} onClick={g.onClick} disabled={updating}
                      className={`flex items-center justify-center gap-2 border border-border bg-card py-3 px-2 rounded-2xl font-semibold hover:bg-surface disabled:opacity-60 min-w-0 ${g.muted ? 'text-muted' : 'text-ink'} ${grid.length % 2 === 1 && i === grid.length - 1 ? 'col-span-2' : ''}`}>
                      <g.Icon size={16} className="shrink-0" /> <span className="truncate">{g.label}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })()}

        {/* Last edited — bottom of the page. */}
        {invoice.updatedAt && invoice.updatedAt !== invoice.createdAt ? (
          <p className="text-xs text-faint text-center mt-1">
            {tInv.lastEditedLabel}: {formatDateTimeLong(invoice.updatedAt, dateLoc)}
            {invoice.updatedByName ? ` · ${tInv.byUser.replace('{{name}}', invoice.updatedByName)}` : ''}
          </p>
        ) : null}
        </div>
      </div>
    </div>
  );
}
