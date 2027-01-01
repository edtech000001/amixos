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
import { PaidDateModal } from '@/components/commissions/PaidDateModal';
import {
  fetchCommissionRows,
  setCommissionPaid,
  paidDateISO,
  commissionTotals,
  commissionYear,
  commissionYears,
  groupCommissionsByInvoice,
  fetchInvoiceNumbers,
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
  // Mark paid asks for the date first (today by default) — one job, or every
  // owed job on an invoice.
  const [ask, setAsk] = useState<{ jobIds: string[]; amount: number } | null>(null);
  const [view, setView] = useState<'job' | 'invoice'>('job');
  const [invNums, setInvNums] = useState<Record<string, string>>({});

  const load = async () => {
    try { setRows(await fetchCommissionRows(supabase)); } catch { setRows([]); }
  };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  // Year filter (header): a paid commission counts in the year it was paid, others in their job's year.
  const [year, setYear] = useState<number | 'all'>(() => new Date().getFullYear());
  const years = useMemo(() => commissionYears(rows ?? []), [rows]);
  const inCompany = useMemo(() => (rows ?? []).filter(r => (!company || r.business_id === company) && (year === 'all' || commissionYear(r) === year)), [rows, company, year]);
  const totals = useMemo(() => commissionTotals(inCompany), [inCompany]);
  // Paid total for the filtered period (all time, or the picked year).
  const paidTotal = useMemo(() => Math.round(totals.byCompany.reduce((n, co) => n + co.paid, 0) * 100) / 100, [totals]);
  const companies = useMemo(() => commissionTotals(rows ?? []).byCompany, [rows]);
  const visible = inCompany.filter(r => status === 'all' || r.status === status);
  const groups = useMemo(() => (view === 'invoice' ? groupCommissionsByInvoice(visible) : []), [view, visible]);
  useEffect(() => {
    if (view !== 'invoice') return;
    const ids = Array.from(new Set((rows ?? []).map(r => r.invoice_id).filter((x): x is string => !!x && !invNums[x])));
    if (ids.length) void fetchInvoiceNumbers(supabase, ids).then(m => setInvNums(prev => ({ ...prev, ...m })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, rows]);

  const togglePaid = async (r: CommissionRow) => {
    if (r.status !== 'paid') { setAsk({ jobIds: [r.job_id], amount: r.amount }); return; }
    if (!(await confirm({ message: t.undoConfirm }))) return;
    await applyPaid([r.job_id], false);
  };
  const applyPaid = async (jobIds: string[], paid: boolean, day?: string) => {
    setAsk(null);
    setBusyId(jobIds[0] ?? null);
    const errs = await Promise.all(jobIds.map(id => setCommissionPaid(supabase, id, paid, day)));
    setBusyId(null);
    if (errs.some(Boolean)) void alertMessage({ message: t.actionError });
    await load();
  };

  return (
    <div className="p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <HandCoins size={18} className="text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">{t.title}</h1>
          <p className="text-xs text-faint">{t.subtitle}</p>
        </div>
        <select value={String(year)} onChange={e => setYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          className="ml-auto rounded-xl border border-border bg-card px-3 py-2 text-sm font-medium text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary">
          <option value="all">{t.allTime}</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {([
          [t.totalsOwed, totals.owed, 'text-amber-600'],
          [t.totalsWaiting, totals.waiting, 'text-ink'],
          // The potential total: everything not paid yet.
          [t.totalsUnpaid, Math.round((totals.owed + totals.waiting) * 100) / 100, 'text-primary'],
          [year === 'all' ? t.totalsPaidAll : `${t.totalsPaidIn} ${year}`, paidTotal, 'text-green-600'],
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
        <div className="ml-auto flex rounded-xl border border-border overflow-hidden">
          {(['job', 'invoice'] as const).map(v => (
            <button key={v} type="button" onClick={() => setView(v)}
              className={`px-3 py-1.5 text-sm font-medium ${view === v ? 'bg-primary text-white' : 'bg-card text-muted hover:bg-surface'}`}>
              {v === 'job' ? t.viewByJob : t.viewByInvoice}
            </button>
          ))}
        </div>
        {companies.length > 1 ? (
          <select value={company} onChange={e => setCompany(e.target.value)}
            className="rounded-xl border border-border bg-card px-3 py-1.5 text-sm">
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
        ) : view === 'invoice' ? groups.map((g, i) => {
          // Owed AND waiting — commission can be paid ahead of the client.
          const owedIds = g.rows.filter(r => r.status !== 'paid').map(r => r.job_id);
          const title = g.invoiceId ? (invNums[g.invoiceId] ?? '…') : t.notInvoiced;
          const here = g.businessId === business?.id && g.invoiceId;
          const split = ([[t.totalsOwed, g.owed], [t.totalsWaiting, g.waiting], [t.paid, g.paid]] as const)
            .filter(([, v]) => v > 0).map(([l, v]) => `${l} ${formatCommissionMoney(v)}`).join(' · ');
          return (
            <div key={g.key} className={`flex flex-wrap items-center gap-4 px-5 py-4 ${i ? 'border-t border-border-soft' : ''}`}>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-faint">
                  {[g.businessName, g.date ? formatDateLong(g.date, locale) : null, (g.rows.length === 1 ? t.jobsCountOne : t.jobsCount.replace('{{n}}', String(g.rows.length)))].filter(Boolean).join(' · ')}
                </p>
                {here ? (
                  <Link href={`/dashboard/facturas/${g.invoiceId}`} className="text-sm font-semibold text-ink hover:underline truncate block">{title}</Link>
                ) : (
                  <p className="text-sm font-semibold text-ink truncate">{title}</p>
                )}
                <p className="text-xs text-muted truncate">{[g.clients, split].filter(Boolean).join(' · ')}</p>
              </div>
              <span className="text-sm font-bold text-ink w-24 text-right">{formatCommissionMoney(g.total)}</span>
              <div className="w-28 text-right">
                {owedIds.length ? (
                  <button type="button" onClick={() => setAsk({ jobIds: owedIds, amount: Math.round((g.owed + g.waiting) * 100) / 100 })} disabled={busyId !== null}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50">
                    {owedIds.length > 1 ? t.markAllPaid : t.markPaid}
                  </button>
                ) : null}
              </div>
            </div>
          );
        }) : visible.map((r, i) => {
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
                  {[r.client_name,
                    r.status === 'owed' && r.client_paid_at ? t.clientPaidOn.replace('{{date}}', formatDateLong(r.client_paid_at, locale)) : null,
                    r.status === 'paid' && r.commission_paid_at ? t.paidOn.replace('{{date}}', formatDateLong(r.commission_paid_at, locale)) : null,
                  ].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className={`hidden sm:inline text-[11px] px-2 py-0.5 rounded-full font-semibold ${STATUS_CLS[r.status]}`}>{statusText}</span>
              <span className="text-sm font-bold text-ink w-24 text-right">{formatCommissionMoney(r.amount)}</span>
              <div className="w-28 text-right">
                <button type="button" onClick={() => togglePaid(r)} disabled={busyId === r.job_id}
                  className={r.status === 'paid'
                    ? 'px-3 py-1.5 rounded-xl text-xs font-semibold text-muted hover:bg-surface'
                    : 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50'}>
                  {r.status === 'paid' ? t.undoPaid : t.markPaid}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <PaidDateModal open={!!ask} amount={ask?.amount ?? 0} saveLabel={(ask?.jobIds.length ?? 0) > 1 ? t.markAllPaid : t.markPaid}
        onClose={() => setAsk(null)} onSave={day => { if (ask) void applyPaid(ask.jobIds, true, day); }} />
    </div>
  );
}
