'use client';

export const dynamic = 'force-dynamic';

import { useDataChanged } from '@/lib/dataChanged';
import { useSplitDetailId } from '@/components/dashboard/SplitSection';
import { ownAndClientPays } from '@amixos/shared/lib/invoiceBillThrough';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import {
  InvoicesListScreen,
  type InvoiceListItem,
} from '@amixos/shared/screens/dashboard/InvoicesListScreen';
import {
  fetchInvoicesPage,
  fetchInvoiceStatusCounts,
  fetchAllInvoicesMatching,
  statusGroupIndex,
  INVOICE_LAZY_GROUP_DIMS,
  INVOICE_REMINDER_COLUMNS,
  type InvoicesCursor,
  type InvoicesQueryParams,
  type InvoiceGroup,
  type InvoiceDateField,
  type InvoiceQuickFilter,
  type InvoiceSortKey,
} from '@amixos/shared/lib/invoicesQuery';
import { logAudit } from '@amixos/shared/lib/audit';
import { can } from '@amixos/shared/lib/permissions';
import { useLang } from '@/i18n/LangProvider';
import { useSwr } from '@amixos/shared/lib/swrCache';
import ImportModal from '@/components/dashboard/ImportModal';
import { confirm } from '@amixos/shared/ui/confirmBus';
import { useScrollRestore, saveScrollAnchor } from '@/lib/useScrollRestore';
import { collectFromPartner, businessUsesBillThrough, businessUsesBillThroughCached, type BillThroughLink } from '@amixos/shared/lib/invoiceBillThrough';

import { todayLocalISO } from '@amixos/shared/lib/format';
interface InvoiceClient { first_name: string; last_name: string; company: string | null; state: string | null }
interface RawInvoice {
  id: string;
  invoice_number: string;
  status: string;
  total_amount: number;
  /** Part billed for other companies (migration 240). */
  passthrough_amount?: number | null;
  due_date: string | null;
  issue_date: string | null;
  created_at: string;
  sent_at: string | null;
  /** Migration 228 summary — absent until the migration runs. */
  reminder_count?: number | null;
  last_reminded_on?: string | null;
  clients: InvoiceClient | null;
  invoice_clients: { clients: InvoiceClient | null }[];
}

// Only the columns the list renders/searches — `*` hauled every field for every
// row. created_at is required for the keyset cursor.
const INVOICE_LIST_SELECT =
  `id, invoice_number, status, total_amount, passthrough_amount, due_date, issue_date, created_at, sent_at, line_items, clients(first_name, last_name, company, state), invoice_clients(clients(first_name, last_name, company, state)), jobs(external_ref, title), billed_through, ${INVOICE_REMINDER_COLUMNS}`;

// Primary client for company/state — the single `clients` relation if present,
// else the first of the multi-client list.
const primaryClient = (raw: RawInvoice): InvoiceClient | null =>
  raw.clients ?? raw.invoice_clients?.[0]?.clients ?? null;

/** Total matching the active status filter (for the header count). */
const totalFor = (counts: Record<string, number>, statuses?: string[]) =>
  statuses?.length ? statuses.reduce((s, k) => s + (counts[k] ?? 0), 0) : (counts.all ?? 0);

export default function FacturasPage() {
  // Open row in the split view (layout.tsx → SplitSection), highlighted in the list.
  const splitActiveId = useSplitDetailId('/dashboard/facturas');
  const router = useRouter();
  // ?status=sent|overdue|all — dashboard tiles deep-link here. 'all' clears
  // the saved filter, which is what "View all" has to do or it would land
  // on whatever was filtered last.
  const searchParams = useSearchParams();
  const statusParam = searchParams.get('status');
  const initialStatuses = statusParam
    ? (statusParam === 'all' ? [] : statusParam.split(','))
    : null;
  const supabase = createSupabaseClient();
  const { business, currentRole, activeLocationId } = useApp();
  // "Collect from partner" filter shows only once this business has billed
  // through at least once.
  const [usesBillThrough, setUsesBillThrough] = useState(() => businessUsesBillThroughCached(business?.id));
  useEffect(() => {
    if (!business?.id) return;
    let active = true;
    setUsesBillThrough(businessUsesBillThroughCached(business.id));
    void businessUsesBillThrough(supabase, business.id).then(v => { if (active && v !== null) setUsesBillThrough(v); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);
  const { t: full } = useLang();
  // Server-side pagination: rawInvoices holds the loaded page(s), not the table.
  const [rawInvoices, setRawInvoices] = useState<RawInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [importOpen, setImportOpen] = useState(false);

  // Coming back from an invoice detail lands at the top otherwise — restore
  // the list scroll position once the rows have rendered.
  useScrollRestore('invoices-list', !loading);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('import') === '1') {
      setImportOpen(true);
      params.delete('import');
      const qs = params.toString();
      window.history.replaceState(null, '', `/dashboard/facturas${qs ? `?${qs}` : ''}`);
    }
  }, []);

  const mapClientNames = (raw: RawInvoice): string | null => {
    // Embedded client rows can be NULL under RLS (roles with Clients =
    // "Assigned"/none still see invoices) — never assume the join resolved.
    const list = raw.invoice_clients?.length
      ? raw.invoice_clients
          .filter(ic => ic.clients)
          .map(ic => `${ic.clients!.first_name} ${ic.clients!.last_name}`)
      : raw.clients
        ? [`${raw.clients.first_name} ${raw.clients.last_name}`]
        : [];
    return list.length ? list.join(', ') : null;
  };

  // ── Server-side pagination + search + status filter + counts ────────────────
  const [serverCounts, setServerCounts] = useState<Record<string, number>>({});
  const [serverTotal, setServerTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // A failed fetch used to be swallowed entirely (`catch {}`), so a broken
  // query looked like "no results". The list shows a retry strip instead.
  const [loadError, setLoadError] = useState(false);
  // Guards a stale slow load from overwriting a newer one (e.g. branch switch).
  const loadSeqRef = useRef(0);
  const cursorRef = useRef<InvoicesCursor | null>(null);
  const paramsRef = useRef<InvoicesQueryParams | null>(null);
  const loadAllRef = useRef(false);
  // Lazy group-by: 'group' mode loads the status-group index then each group's
  // rows on demand as the user scrolls. status is column-based (lazy);
  // company/state come from the client join → 'all' mode + client grouping.
  const modeRef = useRef<'page' | 'all' | 'group'>('page');
  const groupIndexRef = useRef<InvoiceGroup[]>([]);
  const loadedGroupsRef = useRef(0);
  const groupByRef = useRef<string>('none');
  // Flip sent invoices past due to 'overdue' ONCE per business before the first
  // query (the badge reads the stored status). After the first pass it no-ops.
  const sweptRef = useRef<string | null>(null);
  const maybeSweep = async (businessId: string) => {
    if (sweptRef.current === businessId) return;
    sweptRef.current = businessId;
    const today = todayLocalISO();
    await supabase.from('invoices').update({ status: 'overdue' })
      .eq('business_id', businessId).eq('status', 'sent').lt('due_date', today);
    // …and the reverse: an invoice whose due date was pushed back into the
    // future (or to today) is no longer overdue — demote it to 'sent'.
    await supabase.from('invoices').update({ status: 'sent' })
      .eq('business_id', businessId).eq('status', 'overdue').gte('due_date', today);
  };

  const runQuery = async (params: InvoicesQueryParams, loadAll = false) => {
    const seq = ++loadSeqRef.current;
    paramsRef.current = params;
    loadAllRef.current = loadAll;
    modeRef.current = loadAll ? 'all' : 'page';
    setLoading(true);
    setLoadError(false);
    cursorRef.current = null;
    setHasMore(false);
    try {
      await maybeSweep(params.businessId);
      const countsP = fetchInvoiceStatusCounts(supabase, {
        businessId: params.businessId, locationId: params.locationId,
        search: params.search, dateFrom: params.dateFrom, dateTo: params.dateTo,
        dateField: params.dateField, quick: params.quick,
      });
      if (loadAll) {
        // Load every matching row (in big pages) so company/state grouping is
        // complete. Fast when a status/search narrows the set.
        const acc: RawInvoice[] = [];
        let cursor: InvoicesCursor | null = null;
        for (let i = 0; i < 200; i++) {
          const page = await fetchInvoicesPage<RawInvoice>(supabase, INVOICE_LIST_SELECT, { ...params, cursor, pageSize: 1000 });
          acc.push(...page.invoices);
          if (seq === loadSeqRef.current) setRawInvoices([...acc]); // progressive
          if (!page.nextCursor) break;
          cursor = page.nextCursor;
        }
        const counts = await countsP;
        if (seq !== loadSeqRef.current) return;
        setServerCounts(counts);
        setServerTotal(totalFor(counts, params.statuses));
      } else {
        const [page, counts] = await Promise.all([
          fetchInvoicesPage<RawInvoice>(supabase, INVOICE_LIST_SELECT, { ...params, pageSize: 50 }),
          countsP,
        ]);
        if (seq !== loadSeqRef.current) return;
        setRawInvoices(page.invoices);
        cursorRef.current = page.nextCursor;
        setHasMore(!!page.nextCursor);
        setServerCounts(counts);
        setServerTotal(totalFor(counts, params.statuses));
      }
    } catch (e) {
      console.error('Invoices query failed', e);
      setLoadError(true);
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  };

  // ── SWR default view (no search/status/date, no grouping) ─────────────────
  const [filters, setFilters] = useState<{ search: string; statuses: string[]; groupBy: string; dateFrom: string | null; dateTo: string | null; dateField?: InvoiceDateField; quick?: InvoiceQuickFilter[]; sortBy?: InvoiceSortKey; sortDesc?: boolean | null } | null>(null);
  const isDefaultFilters = (f: NonNullable<typeof filters>) =>
    !f.search && f.statuses.length === 0 && f.groupBy === 'none' && !f.dateFrom && !f.dateTo
    && !f.quick?.length && (f.sortBy ?? 'newest') === 'newest' && f.sortDesc !== false;
  const defaultActive = !!business && !!filters && isDefaultFilters(filters);
  type InvoicesPayload = { invoices: RawInvoice[]; nextCursor: InvoicesCursor | null; counts: Record<string, number> };
  const swrKey = defaultActive ? `invoices_list_v2_${business.id}_${activeLocationId ?? 'all'}` : null;
  const swr = useSwr<InvoicesPayload>(
    swrKey,
    async () => {
      const params: InvoicesQueryParams = { businessId: business!.id, locationId: activeLocationId ?? null, statuses: [], search: '' };
      await maybeSweep(business!.id).catch(() => {});
      const [page, counts] = await Promise.all([
        fetchInvoicesPage<RawInvoice>(supabase, INVOICE_LIST_SELECT, { ...params, pageSize: 50 }),
        fetchInvoiceStatusCounts(supabase, { businessId: business!.id, locationId: activeLocationId ?? null }),
      ]);
      return { invoices: page.invoices, nextCursor: page.nextCursor, counts };
    },
    {
      cacheKey: swrKey,
      resetKey: `${business?.id ?? ''}_${activeLocationId ?? 'all'}`,
      focusThrottleMs: 3_000,
      cacheTrim: (d) => ({ ...d, invoices: d.invoices.slice(0, 50), nextCursor: null }),
    },
  );
  useEffect(() => {
    if (!swrKey || !swr.data || !business) return;
    ++loadSeqRef.current;
    modeRef.current = 'page';
    loadAllRef.current = false;
    paramsRef.current = { businessId: business.id, locationId: activeLocationId ?? null, statuses: [], search: '' };
    setRawInvoices(swr.data.invoices);
    cursorRef.current = swr.data.nextCursor;
    setHasMore(!!swr.data.nextCursor);
    setServerCounts(swr.data.counts);
    setServerTotal(totalFor(swr.data.counts, []));
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swr.data, swrKey]);

  const loadNextGroup = async () => {
    const seq = loadSeqRef.current;
    const idx = loadedGroupsRef.current;
    const grp = groupIndexRef.current[idx];
    if (!grp || !paramsRef.current) { setHasMore(false); return; }
    setLoadingMore(true);
    try {
      const rows = await fetchAllInvoicesMatching<RawInvoice>(supabase, INVOICE_LIST_SELECT, { ...paramsRef.current, groupStatus: grp.key });
      if (seq !== loadSeqRef.current) return;
      setRawInvoices(prev => [...prev, ...rows]);
      loadedGroupsRef.current = idx + 1;
      setHasMore(loadedGroupsRef.current < groupIndexRef.current.length);
    } catch (e) {
      console.error('Invoice group load failed', e);
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  // Groups load one per "load more", which works once the list is long enough
  // to scroll — but when the first group is short the screen never fills,
  // onEndReached / the sentinel never fire, and every other status looks
  // missing until the user nudges the list. Keep pulling groups until the
  // loaded ones hold enough rows to fill a screen.
  const GROUP_FILL_ROWS = 20;
  const loadGroupsToFill = async () => {
    for (;;) {
      const loadedRows = groupIndexRef.current
        .slice(0, loadedGroupsRef.current)
        .reduce((sum, g) => sum + (g.count ?? 0), 0);
      if (loadedRows >= GROUP_FILL_ROWS) return;
      if (loadedGroupsRef.current >= groupIndexRef.current.length) return;
      const before = loadedGroupsRef.current;
      await loadNextGroup();
      if (loadedGroupsRef.current === before) return; // cancelled or failed
    }
  };

  const loadMore = async () => {
    if (loadingMore || !paramsRef.current) return;
    if (modeRef.current === 'group') { void loadNextGroup(); return; }
    if (!cursorRef.current) return;
    const seq = loadSeqRef.current;
    setLoadingMore(true);
    try {
      const page = await fetchInvoicesPage<RawInvoice>(supabase, INVOICE_LIST_SELECT, { ...paramsRef.current, cursor: cursorRef.current, pageSize: 50 });
      if (seq !== loadSeqRef.current) return;
      setRawInvoices(prev => [...prev, ...page.invoices]);
      cursorRef.current = page.nextCursor;
      setHasMore(!!page.nextCursor);
    } catch (e) {
      console.error('Invoices load-more failed', e);
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  // Lazy status grouping: the group index IS the per-status counts (no DB
  // round-trip beyond counts). Each status group loads its rows on scroll.
  const runGroupLazy = async (params: InvoicesQueryParams) => {
    const seq = ++loadSeqRef.current;
    paramsRef.current = params;
    groupByRef.current = 'status';
    modeRef.current = 'group';
    loadAllRef.current = false;
    setLoading(true); setHasMore(false); cursorRef.current = null;
    try {
      await maybeSweep(params.businessId);
      const counts = await fetchInvoiceStatusCounts(supabase, {
        businessId: params.businessId, locationId: params.locationId,
        search: params.search, dateFrom: params.dateFrom, dateTo: params.dateTo,
        dateField: params.dateField, quick: params.quick,
      });
      if (seq !== loadSeqRef.current) return;
      setServerCounts(counts);
      setServerTotal(totalFor(counts, params.statuses));
      // Respect a status filter applied at the same time as status grouping.
      let index = statusGroupIndex(counts, (k) => k);
      if (params.statuses?.length) index = index.filter(g => params.statuses!.includes(g.key));
      groupIndexRef.current = index;
      loadedGroupsRef.current = 0;
      setRawInvoices([]);
      await loadGroupsToFill();
    } catch (e) {
      console.error('Invoice status-group failed', e);
      setLoadError(true);
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  };

  // Re-run the current view — after a mutation, or when the branch changes.
  const reRun = (locationId: string | null) => {
    if (defaultActive) { swr.refresh({ force: true }); return; }
    if (!paramsRef.current) return;
    const p = { ...paramsRef.current, locationId };
    if (modeRef.current === 'group') void runGroupLazy(p);
    else void runQuery(p, loadAllRef.current);
  };
  const reload = () => reRun(activeLocationId ?? null);
  useEffect(() => {
    if (!defaultActive) reRun(activeLocationId ?? null); // SWR key covers the default view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocationId]);

  const handleFiltersChange = (f: { search: string; statuses: string[]; groupBy: string; dateFrom: string | null; dateTo: string | null; dateField?: InvoiceDateField; quick?: InvoiceQuickFilter[]; sortBy?: InvoiceSortKey; sortDesc?: boolean | null }) => {
    if (!business) return;
    setFilters(f);
    if (isDefaultFilters(f)) return; // SWR owns the default view
    const params: InvoicesQueryParams = {
      businessId: business.id, locationId: activeLocationId ?? null,
      statuses: f.statuses, search: f.search, dateFrom: f.dateFrom, dateTo: f.dateTo,
      dateField: f.dateField, quick: f.quick, sortBy: f.sortBy, sortDesc: f.sortDesc,
    };
    if (f.groupBy !== 'none' && INVOICE_LAZY_GROUP_DIMS.includes(f.groupBy)) {
      void runGroupLazy(params);
    } else {
      // company/state grouping → load all matching + group client-side.
      void runQuery(params, f.groupBy !== 'none');
    }
  };

  const updateStatus = async (id: string, status: 'sent' | 'paid') => {
    if (!can.editInvoice(currentRole)) return;
    const update: any = { status };
    if (status === 'paid') update.paid_at = new Date().toISOString();
    if (status === 'sent') update.sent_at = new Date().toISOString();
    await supabase.from('invoices').update(update).eq('id', id);
    if (business) {
      void logAudit(supabase, business.id, status === 'paid' ? 'invoice.paid' : 'invoice.sent', 'invoice', id, {
        invoice_number: rawInvoices.find(inv => inv.id === id)?.invoice_number,
      });
    }
    setRawInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status } : inv));
  };

  const invoices: InvoiceListItem[] = useMemo(() => rawInvoices.map(inv => {
    const pc = primaryClient(inv);
    return {
      id: inv.id,
      invoiceNumber: inv.invoice_number,
      status: inv.status,
      // Own share, like reports; the full amount the client pays rides along
      // only when part of it is billed for another company.
      ...ownAndClientPays(inv.total_amount, inv.passthrough_amount),
      dueDate: inv.due_date,
      sentAt: inv.sent_at,
      reminderCount: inv.reminder_count ?? 0,
      lastRemindedOn: inv.last_reminded_on ?? null,
      // Client already paid the other company this was billed through
      // (migration 250) → "Collect from <company>" pill.
      collectFrom: collectFromPartner((inv as { billed_through?: BillThroughLink[] | null }).billed_through, inv.status)?.business_name ?? null,
      clientNames: mapClientNames(inv),
      company: pc?.company ?? null,
      state: pc?.state ?? null,
      issueDate: inv.issue_date ?? inv.created_at?.slice(0, 10) ?? null,
      searchExtra: [
        ...(((inv as any).line_items ?? []) as { description?: string }[]).map(li => li.description ?? ''),
        ...(((inv as any).jobs ?? []) as { external_ref: string | null; title: string | null }[]).flatMap(j => [j.external_ref ?? '', j.title ?? '']),
      ].filter(Boolean).join(' '),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [rawInvoices]);

  // Split view: refresh when the detail pane on the right saves something.
  useDataChanged(['invoices', 'invoice_', 'payments'], () => reload(), !!splitActiveId);
  // Ami saved something — any view (its panel doesn't take focus from the list).
  useDataChanged(['ami'], () => reload(), true);

  return (
    <>
    {business && (
      <ImportModal
        open={importOpen}
        mode="invoices"
        businessId={business.id}
        supabase={supabase}
        invoiceTemplate={business.invoice_template}
        onClose={() => setImportOpen(false)}
        onDone={reload}
      />
    )}
    <InvoicesListScreen
      activeId={splitActiveId}
      initialStatuses={initialStatuses}
        showCollectFilter={usesBillThrough}
        payPeriod={business ? { frequency: business.payroll_frequency, anchorDate: business.payroll_anchor_date, customDays: business.payroll_custom_days } : undefined}
      loading={loading}
      invoices={invoices}
      onInvoicePress={(id) => { saveScrollAnchor('invoices-list', id); router.push(`/dashboard/facturas/${id}`); }}
      onNewInvoicePress={can.createInvoice(currentRole) ? () => router.push('/dashboard/facturas/nueva') : undefined}
      onPriceSheetPress={() => router.push('/dashboard/precios')}
      onUpdateStatus={updateStatus}
      businessId={business?.id}
      serverMode
      loadError={loadError}
      onRetryLoad={reload}
      serverCounts={serverCounts}
      serverTotal={serverTotal}
      hasMore={hasMore}
      loadingMore={loadingMore}
      onLoadMore={loadMore}
      onFiltersChange={handleFiltersChange}
      onBulkDelete={
        can.deleteInvoice(currentRole)
          ? async (ids) => {
              if (!business) return;
              const msg = full.dashboard.invoices.confirmDeleteBulk.replace('{{count}}', String(ids.length));
              if (!(await confirm({ message: msg, destructive: true }))) return;
              for (let i = 0; i < ids.length; i += 50) {
                const chunk = ids.slice(i, i + 50);
                // Mirror the single-delete: revert linked jobs to Completed
                // (else they'd be stranded "invoiced" with no invoice), drop
                // the client links, then the invoices. Payments cascade.
                await supabase.from('jobs').update({ status: 'completed', invoice_id: null, invoiced_at: null }).in('invoice_id', chunk);
                await supabase.from('invoice_clients').delete().in('invoice_id', chunk);
                await supabase.from('invoices').delete().in('id', chunk);
              }
              void logAudit(supabase, business.id, 'invoice.deleted', 'invoice', null, { count: ids.length, bulk: true });
              reload();
            }
          : undefined
      }
    />
    </>
  );
}
