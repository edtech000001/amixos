'use client';

// Total commission on an invoice's jobs (migration 291). Only the earner and
// the business's owner/admins get rows back, so everyone else sees nothing.

import { useEffect, useState } from 'react';
import { useLang } from '@/i18n/LangProvider';
import { alertMessage, confirm } from '@amixos/shared/ui/confirmBus';
import { DatePicker } from '@amixos/shared/ui/DatePicker';
import { formatDateLong } from '@amixos/shared/lib/format';
import {
  fetchInvoiceCommission,
  setCommissionPaid,
  paidDateISO,
  commissionTotals,
  formatCommissionMoney,
  type CommissionRow,
} from '@amixos/shared/lib/commissions';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function InvoiceCommissionCard({ supabase, businessId, invoiceId, refreshKey }: { supabase: any; businessId: string; invoiceId: string; refreshKey: string }) {
  const { t: full } = useLang();
  const t = full.dashboard.commissions;
  const [rows, setRows] = useState<CommissionRow[]>([]);
  const [busy, setBusy] = useState(false);
  // Mark all paid asks for the date first (today by default); null = not asking.
  const [askDay, setAskDay] = useState<string | null>(null);
  const { locale } = useLang();
  const load = () => fetchInvoiceCommission(supabase, businessId, invoiceId).then(setRows).catch(() => setRows([]));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, invoiceId, refreshKey]);
  if (!rows.length) return null;

  // One tap marks every Owed job on the invoice paid, whoever earns it.
  // Only Owed rows — Waiting ones aren't earned until the client pays.
  const owedRows = rows.filter(r => r.status === 'owed');
  const paidRows = rows.filter(r => r.status === 'paid');
  // paid: true + day = mark paid on that day; paid: false = undo.
  const setMany = async (list: CommissionRow[], paid: boolean, day?: string) => {
    setAskDay(null);
    setBusy(true);
    const errs = await Promise.all(list.map(r => setCommissionPaid(supabase, r.job_id, paid, day)));
    setBusy(false);
    if (errs.some(Boolean)) void alertMessage({ message: t.actionError });
    await load();
  };
  const markAllPaid = () => setAskDay(paidDateISO(null));
  const undoAll = async () => { if (await confirm({ message: t.undoAllConfirm })) void setMany(paidRows, false); };

  const tot = commissionTotals(rows);
  const paid = tot.byCompany.reduce((s, c) => s + c.paid, 0);
  const total = tot.owed + tot.waiting + paid;
  const earners = Array.from(new Set(rows.map(r => r.earner_name).filter(Boolean))).join(', ');
  const parts = ([[t.totalsOwed, tot.owed], [t.totalsWaiting, tot.waiting], [t.paid, paid]] as const).filter(([, v]) => v > 0);

  return (
    <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[11px] text-faint font-semibold uppercase tracking-wide">{t.itemLabel}</p>
        <p className="text-lg font-bold text-ink">{formatCommissionMoney(total)}</p>
      </div>
      {earners ? <p className="text-sm text-muted mt-1">{t.commissionTo}: {earners}</p> : null}
      {parts.length > 1 || (parts.length === 1 && parts[0][0] !== t.paid) ? (
        <p className="text-xs text-faint mt-1">{parts.map(([l, v]) => `${l} ${formatCommissionMoney(v)}`).join(' · ')}</p>
      ) : null}
      {/* Set once when marked paid — fix a mistake with Undo paid. */}
      {paidRows.length ? (
        <p className="text-xs text-green-600 font-semibold mt-1">{t.paidOn.replace('{{date}}', formatDateLong(paidRows[0].commission_paid_at ?? '', locale))}</p>
      ) : null}
      {askDay !== null ? (
        <div className="flex flex-wrap items-end justify-end gap-2 mt-3">
          <div className="mr-auto w-48"><DatePicker label={t.paidOnLabel} value={askDay} onChange={v => setAskDay(v || askDay)} /></div>
          <button type="button" onClick={() => setAskDay(null)}
            className="px-3 py-1.5 rounded-xl text-sm font-semibold text-muted hover:bg-surface">{full.common.buttons.cancel}</button>
          <button type="button" onClick={() => void setMany(owedRows, true, askDay)} disabled={busy}
            className="px-4 py-1.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50">{t.markAllPaid}</button>
        </div>
      ) : owedRows.length || paidRows.length ? (
        <div className="flex flex-wrap items-end justify-end gap-2 mt-3">
          {paidRows.length ? (
            <button type="button" onClick={undoAll} disabled={busy}
              className="px-3 py-1.5 rounded-xl text-sm font-semibold text-muted hover:bg-surface disabled:opacity-50">
              {t.undoAll}
            </button>
          ) : null}
          {owedRows.length ? (
            <button type="button" onClick={markAllPaid} disabled={busy}
              className="px-4 py-1.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50">
              {t.markAllPaid}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
