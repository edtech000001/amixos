'use client';

// Commission pay on a job (migration 291): who earns it, the per-line
// breakdown from the price sheet, and paid / owed. Renders nothing when the
// business has commission pay off.

import { useEffect, useState } from 'react';
import { createSupabaseClient } from '@/lib/supabase';
import { useLang } from '@/i18n/LangProvider';
import { alertMessage, confirm } from '@amixos/shared/ui/confirmBus';
import { formatDateLong, formatMoneyInput } from '@amixos/shared/lib/format';
import { DatePicker } from '@amixos/shared/ui/DatePicker';
import {
  loadJobCommission,
  setCommissionPaid,
  paidDateISO,
  commissionLabel,
  formatCommissionMoney,
  type JobCommission,
} from '@amixos/shared/lib/commissions';

const STATUS_CLS = {
  waiting: 'bg-border-soft text-muted',
  owed: 'bg-amber-100 text-amber-700',
  paid: 'bg-green-100 text-green-700',
} as const;

export function JobCommissionCard({ jobId, businessId, userId, canEdit, isAdmin, refreshKey }: {
  jobId: string;
  businessId: string;
  userId: string | null;
  /** Can edit the job (pick who earns it). */
  canEdit: boolean;
  /** Owner/admin: may set a fixed amount (the database enforces it too). */
  isAdmin: boolean;
  /** Changes when the job's lines change, so the breakdown recalculates. */
  refreshKey: string;
}) {
  const supabase = createSupabaseClient();
  const { t: full, locale } = useLang();
  const t = full.dashboard.commissions;
  const [data, setData] = useState<JobCommission | null>(null);
  const [overrideText, setOverrideText] = useState('');
  const [busy, setBusy] = useState(false);
  // Brief "Saved" after the amount autosaves (on blur), so it's clear no button is needed.
  const [savedFlash, setSavedFlash] = useState(false);
  // Mark paid asks for the date first (today by default); null = not asking.
  const [askDay, setAskDay] = useState<string | null>(null);

  const load = async () => {
    const d = await loadJobCommission(supabase, businessId, jobId).catch(() => null);
    setData(d);
    setOverrideText(d?.override == null ? '' : formatMoneyInput(String(d.override)));
  };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [jobId, businessId, refreshKey]);

  if (!data) return null;
  const isEarner = !!userId && data.earnerId === userId;
  // Crew and viewers don't see commission — only job editors, admins and the earner.
  if (!canEdit && !isAdmin && !isEarner) return null;

  const update = async (patch: Record<string, unknown>) => {
    setBusy(true);
    const { error } = await supabase.from('jobs').update(patch).eq('id', jobId);
    setBusy(false);
    if (error) void alertMessage({ message: t.actionError });
    await load();
    return !error;
  };
  const typedOverride = (() => {
    const v = overrideText.replace(/,/g, '').trim();
    const n = v ? parseFloat(v) : null;
    return n == null || Number.isFinite(n) ? n : undefined; // undefined = unparseable
  })();
  const saveOverride = async () => {
    if (typedOverride === undefined || typedOverride === data.override) return;
    if (await update({ commission_override: typedOverride })) {
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
    }
  };
  const overrideDirty = typedOverride !== undefined && typedOverride !== data.override;
  // Live total: the typed amount while editing, else the saved/calculated one.
  const shownAmount = data.status !== 'paid' && isAdmin && typedOverride != null ? typedOverride : data.amount;
  const togglePaid = async () => {
    const paid = data.status !== 'paid';
    if (paid) {
      await saveOverride(); // marking paid freezes the server amount — save a typed one first
      setAskDay(paidDateISO(null));
      return;
    }
    if (!(await confirm({ message: t.undoConfirm }))) return;
    await applyPaid(false);
  };
  const applyPaid = async (paid: boolean, day?: string) => {
    setAskDay(null);
    setBusy(true);
    const err = await setCommissionPaid(supabase, jobId, paid, day);
    setBusy(false);
    if (err) void alertMessage({ message: t.actionError });
    await load();
  };

  const earnerName = data.earners.find(e => e.userId === data.earnerId)?.name;
  const statusText = data.status === 'paid' && data.paidAt
    ? t.paidOn.replace('{{date}}', formatDateLong(data.paidAt, locale))
    : t[data.status];

  return (
    <div className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="text-xs font-semibold text-faint uppercase tracking-wide">{t.itemLabel}</h2>
        {data.earnerId ? (
          <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${STATUS_CLS[data.status]}`}>{statusText}</span>
        ) : null}
      </div>

      <label className="block text-sm font-semibold text-ink mb-1">{t.commissionTo}</label>
      {canEdit && data.status !== 'paid' ? (
        <select value={data.earnerId ?? ''} disabled={busy}
          onChange={e => void update({ commission_user_id: e.target.value || null })}
          className="w-full sm:w-72 rounded-xl border border-border bg-card px-3 py-2 text-sm mb-4">
          <option value="">{t.nobody}</option>
          {data.earners.map(e => <option key={e.userId} value={e.userId}>{e.name}</option>)}
        </select>
      ) : (
        <p className="text-sm text-ink mb-4">{earnerName ?? t.nobody}</p>
      )}

      {data.earnerId ? (
        <>
          {data.lines.length ? (
            <div className="flex flex-col gap-1.5 mb-3">
              {data.lines.map(l => (
                <div key={l.id} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-muted min-w-0 truncate">
                    {l.description} · {l.mode === 'flat' ? commissionLabel(l.rate, l.mode, l.unitLabel, t.flatWord)
                      : `${l.quantity.toLocaleString('en-US')}${l.unitLabel ? ` ${l.unitLabel}` : ''} × ${commissionLabel(l.rate, l.mode, null, t.flatWord)}`}
                  </span>
                  <span className="text-ink shrink-0">{formatCommissionMoney(l.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-faint mb-3">{t.breakdownEmpty}</p>
          )}

          {isAdmin && data.status !== 'paid' ? (
            <div className="mb-3">
              <label className="block text-xs font-semibold text-muted mb-1">{t.override}</label>
              <div className="flex items-center gap-2">
              <div className="flex items-center w-40 rounded-xl border border-border px-3 focus-within:ring-2 focus-within:ring-primary">
                <span className="text-faint text-sm">$</span>
                <input value={overrideText} inputMode="decimal" placeholder="—" disabled={busy}
                  onChange={e => setOverrideText(formatMoneyInput(e.target.value.replace(/[^0-9.,]/g, '')))}
                  onBlur={saveOverride}
                  onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                  className="w-full py-1.5 pl-1 text-sm focus:outline-none bg-transparent" />
              </div>
              {/* Clicking Save blurs the field, and the blur saves. */}
              {overrideDirty ? (
                <button type="button" className="px-4 py-1.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90">
                  {full.common.buttons.save}
                </button>
              ) : null}
              </div>
              <p className="text-[11px] text-faint mt-1">{savedFlash ? <span className="text-green-600 font-semibold">{t.saveSuccess}</span> : t.overrideHint}</p>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-border-soft">
            <span className="text-base font-bold text-ink">{formatCommissionMoney(shownAmount)}</span>
            {askDay !== null ? (
              // Paid date is set once, here — fix a mistake with Undo.
              <div className="flex items-end gap-2">
                <div className="w-44"><DatePicker label={t.paidOnLabel} value={askDay} onChange={v => setAskDay(v || askDay)} /></div>
                <button type="button" onClick={() => setAskDay(null)}
                  className="px-3 py-2 rounded-xl text-sm font-semibold text-muted hover:bg-surface">{full.common.buttons.cancel}</button>
                <button type="button" onClick={() => void applyPaid(true, askDay)} disabled={busy}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50">{t.markPaid}</button>
              </div>
            ) : (isAdmin || isEarner) && data.status !== 'waiting' ? (
              <button type="button" onClick={togglePaid} disabled={busy}
                className={data.status === 'paid'
                  ? 'px-3 py-1.5 rounded-xl text-sm font-semibold text-muted hover:bg-surface'
                  : 'px-4 py-1.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50'}>
                {data.status === 'paid' ? t.undoPaid : t.markPaid}
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
