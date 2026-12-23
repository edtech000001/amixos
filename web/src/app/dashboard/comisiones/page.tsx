'use client';

// My commissions (migration 291): commission jobs from every business the user
// earns in, plus — for owners/admins — what their business owes. Personal view;
// nothing here touches a business's dashboard or reports.

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { HandCoins } from 'lucide-react';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/i18n/LangProvider';
import { alertMessage, confirm } from '@amixos/shared/ui/confirmBus';
import { formatDateLong } from '@amixos/shared/lib/format';
import { SkeletonList } from '@amixos/shared/ui/Skeleton';
import { DatePicker } from '@amixos/shared/ui/DatePicker';
import {
  fetchCommissionRows,
  setCommissionPaid,
  paidDateISO,
  commissionTotals,
  formatCommissionMoney,
  type CommissionRow,
  type CommissionStatus,
} from '@amixos/shared/lib/commissions';

const STATUS_CLS: Record<CommissionStatus, string> = {
  waiting: 'bg-border-soft text-muted',
  owed: 'bg-amber-100 text-amber-700',
  paid: 'bg-green-100 text-green-700',
};

export default function CommissionsPage() {
  const supabase = createSupabaseClient();
  const { business, user } = useApp();
  const { t: full, locale } = useLang();
  const t = full.dashboard.commissions;
  const [rows, setRows] = useState<CommissionRow[] | null>(null);
  const [status, setStatus] = useState<CommissionStatus | 'all'>('all');
  const [company, setCompany] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  // Mark paid asks for the date first (today by default).
  const [ask, setAsk] = useState<{ jobId: string; day: string } | null>(null);

  const load = async () => {
    try { setRows(await fetchCommissionRows(supabase)); } catch { setRows([]); }
  };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  const inCompany = useMemo(() => (rows ?? []).filter(r => !company || r.business_id === company), [rows, company]);
  const totals = useMemo(() => commissionTotals(inCompany), [inCompany]);
  const companies = useMemo(() => commissionTotals(rows ?? []).byCompany, [rows]);
  const visible = inCompany.filter(r => status === 'all' || r.status === status);

  const togglePaid = async (r: CommissionRow) => {
    if (r.status !== 'paid') { setAsk({ jobId: r.job_id, day: paidDateISO(null) }); return; }
    if (!(await confirm({ message: t.undoConfirm }))) return;
    await applyPaid(r.job_id, false);
  };
  const applyPaid = async (jobId: string, paid: boolean, day?: string) => {
    setAsk(null);
    setBusyId(jobId);
    const err = await setCommissionPaid(supabase, jobId, paid, day);
    setBusyId(null);
    if (err) void alertMessage({ message: t.actionError });
    await load();
  };

  return (
    <div className="p-6 flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <HandCoins size={18} className="text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">{t.title}</h1>
          <p className="text-xs text-faint">{t.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {([
          [t.totalsOwed, totals.owed, 'text-amber-600'],
          [t.totalsWaiting, totals.waiting, 'text-ink'],
          [t.totalsPaidYear, totals.paidThisYear, 'text-green-600'],
        ] as const).map(([label, value, cls]) => (
          <div key={label} className="bg-card rounded-2xl border border-border-soft shadow-sm p-5">
            <p className="text-xs font-semibold text-faint uppercase tracking-wide">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${cls}`}>{formatCommissionMoney(value)}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'owed', 'waiting', 'paid'] as const).map(s => (
          <button key={s} type="button" onClick={() => setStatus(s)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium border ${status === s ? 'bg-primary border-primary text-white' : 'bg-card border-border text-ink hover:bg-surface'}`}>
            {s === 'all' ? t.filterAll : s === 'waiting' ? t.totalsWaiting : t[s]}
          </button>
        ))}
        {companies.length > 1 ? (
          <select value={company} onChange={e => setCompany(e.target.value)}
            className="ml-auto rounded-xl border border-border bg-card px-3 py-1.5 text-sm">
            <option value="">{t.allCompanies}</option>
            {companies.map(co => <option key={co.businessId} value={co.businessId}>{co.name}</option>)}
          </select>
        ) : null}
      </div>

      <div className="bg-card rounded-2xl border border-border-soft shadow-sm">
        {rows === null ? (
          <div className="p-5"><SkeletonList rows={4} /></div>
        ) : visible.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">{t.empty}</p>
            {rows.length === 0 ? <p className="text-xs text-faint mt-1">{t.emptyHint}</p> : null}
          </div>
        ) : visible.map((r, i) => {
          const title = [r.job_number ? `#${r.job_number}` : null, r.job_title].filter(Boolean).join(' · ');
          // Only the open business's jobs link — others would need a company switch.
          const here = r.business_id === business?.id;
          const statusText = r.status === 'paid' && r.commission_paid_at
            ? t.paidOn.replace('{{date}}', formatDateLong(r.commission_paid_at, locale))
            : t[r.status];
          return (
            <div key={r.job_id} className={`flex flex-wrap items-center gap-4 px-5 py-4 ${i ? 'border-t border-border-soft' : ''}`}>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-faint">
                  {[r.business_name, r.job_date ? formatDateLong(r.job_date, locale) : null, r.earner_id !== user?.id ? r.earner_name : null].filter(Boolean).join(' · ')}
                </p>
                {here ? (
                  <Link href={`/dashboard/trabajos/${r.job_id}`} className="text-sm font-semibold text-ink hover:underline truncate block">{title || '—'}</Link>
                ) : (
                  <p className="text-sm font-semibold text-ink truncate">{title || '—'}</p>
                )}
                <p className="text-xs text-muted truncate">
                  {[r.client_name, r.status === 'owed' && r.client_paid_at ? t.clientPaidOn.replace('{{date}}', formatDateLong(r.client_paid_at, locale)) : null].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className={`hidden sm:inline text-[11px] px-2 py-0.5 rounded-full font-semibold ${STATUS_CLS[r.status]}`}>{statusText}</span>
              <span className="text-sm font-bold text-ink w-24 text-right">{formatCommissionMoney(r.amount)}</span>
              <div className="w-28 text-right">
                {ask?.jobId === r.job_id ? null : r.status !== 'waiting' ? (
                  <button type="button" onClick={() => togglePaid(r)} disabled={busyId === r.job_id}
                    className={r.status === 'paid'
                      ? 'px-3 py-1.5 rounded-xl text-xs font-semibold text-muted hover:bg-surface'
                      : 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50'}>
                    {r.status === 'paid' ? t.undoPaid : t.markPaid}
                  </button>
                ) : null}
              </div>
              {ask?.jobId === r.job_id ? (
                <div className="basis-full flex flex-wrap items-end justify-end gap-2">
                  <div className="w-44"><DatePicker label={t.paidOnLabel} value={ask.day} onChange={v => setAsk({ jobId: r.job_id, day: v || ask.day })} /></div>
                  <button type="button" onClick={() => setAsk(null)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-muted hover:bg-surface">{full.common.buttons.cancel}</button>
                  <button type="button" onClick={() => void applyPaid(r.job_id, true, ask.day)} disabled={busyId === r.job_id}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50">{t.markPaid}</button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
