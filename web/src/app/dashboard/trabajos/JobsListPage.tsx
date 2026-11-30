'use client';

import { useDataChanged } from '@/lib/dataChanged';
import { useSplitDetailId } from '@/components/dashboard/SplitSection';
import { todayLocalISO, padMoney } from '@amixos/shared/lib/format';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseClient } from '@/lib/supabase';
import { useApp } from '@/lib/AppContext';
import { fetchJobsPage, fetchJobsPageSorted, fetchJobTabCounts, fetchJobGroupIndex, fetchAllJobsInGroup, fetchJobFilterValues, jobTabFilterParams, resolveSearchIds, LAZY_GROUP_DIMS, type JobsCursor, type JobsQueryParams, type JobGroup, type SearchIds, type JobFieldFilters } from '@amixos/shared/lib/jobsQuery';
import { fetchJobsSummary } from '@amixos/shared/lib/jobsQuery';
import { listViewKey, readListView, writeListView } from '@amixos/shared/lib/listViewMemo';
import { computeJobsSummaryTotals, payrollJcfKeys } from '@amixos/shared/lib/jobsSummary';
import { useSwr } from '@amixos/shared/lib/swrCache';
import { usStateName } from '@amixos/shared/lib/usStates';
import {
  JobsListScreen,
  type JobListItem,
} from '@amixos/shared/screens/dashboard/JobsListScreen';
import { can, isFieldOnly } from '@amixos/shared/lib/permissions';
import { normalizeJobAlertThresholds } from '@amixos/shared/lib/jobAlerts';
import { logAudit } from '@amixos/shared/lib/audit';
import { createInvoicesFromJobs } from '@amixos/shared/lib/invoicing';
import { localizeTemplates } from '@amixos/shared/lib/fieldTemplates';
import { confirm } from '@amixos/shared/ui/confirmBus';
import { useLang } from '@/i18n/LangProvider';
import { useScrollRestore, saveScrollAnchor } from '@/lib/useScrollRestore';
import ImportModal from '@/components/dashboard/ImportModal';
import { Modal } from '@/components/ui/Modal';
import { clientPickerDisplay } from '@amixos/shared/lib/clientSearch';
import { createQuickQuote } from '@amixos/shared/lib/quickQuote';
import { formatMoneyInput } from '@amixos/shared/lib/format';
import { Button } from '@/components/ui/Button';
import { ChevronDown, Search } from 'lucide-react';

interface RawJob {
  id: string;
  client_id: string | null;
  invoice_id: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  job_address: string | null;
  job_city: string | null;
  job_state: string | null;
  scheduled_date: string | null;
  time_start: string | null;
  end_date: string | null;
  estimated_hours: number | null;
  total_hours: number | null;
  time_end: string | null;
  total_amount: number;
  estimate_number: string | null;
  external_ref?: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  delegated_to_business_id: string | null;
  delegated_from_business_id: string | null;
  published_to_crew: boolean;
  archived_at?: string | null;
  created_at: string;
  updated_at?: string | null;
  clients: { first_name: string; last_name: string; company: string | null } | null;
  job_assignments: { worker_name: string | null; is_lead: boolean | null }[];
}

// worker_name is denormalized on the assignment (set at assign time on web,
// mobile, and import), so the list reads it directly — no employees join. This
// avoids a per-assignment RLS-triggering nested join that made the list time
// out once a business had thousands of jobs.
function assignmentName(a: { worker_name: string | null }): string | null {
  return a.worker_name;
}

const TAB_KEYS = ['all', 'propuestas', 'posible', 'scheduled', 'in_progress', 'completed', 'invoiced', 'cancelled', 'delegated'] as const;
type TabKey = typeof TAB_KEYS[number];

export default function TrabajosPage() {
  // Open row in the split view (layout.tsx → SplitSection), highlighted in the list.
  const splitActiveId = useSplitDetailId('/dashboard/trabajos');
  const router = useRouter();
  const supabase = createSupabaseClient();
  const { t: full, locale } = useLang();
  const { business, businesses, currentRole, activeLocationId, user } = useApp();
  // Server-side pagination: rawJobs holds the loaded page(s), not the full table.
  const [rawJobs, setRawJobs] = useState<RawJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialTab, setInitialTab] = useState<TabKey>('all');
  const [importOpen, setImportOpen] = useState(false);
  // Bulk "move to client": the selected job ids + client-picker state.
  const [moveClientIds, setMoveClientIds] = useState<string[] | null>(null);
  const [clientSearch, setClientSearch] = useState('');
  const [clientResults, setClientResults] = useState<{ id: string; top: string; sub: string | null }[]>([]);
  const [movingClient, setMovingClient] = useState(false);
  // Quick quote — shares the client search above.
  const [quickOpen, setQuickOpen] = useState(false);
  const [qClient, setQClient] = useState<{ id: string; top: string; sub: string | null } | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qPrice, setQPrice] = useState('');
  const [qNotes, setQNotes] = useState('');
  const [qSaving, setQSaving] = useState(false);
  const [qPickerOpen, setQPickerOpen] = useState(false);
  const [qError, setQError] = useState('');
  const qq = full.dashboard.jobs.quickQuote;
  const openQuick = () => {
    setQClient(null); setQTitle(''); setQPrice(''); setQNotes(''); setQError(''); setClientSearch('');
    setQPickerOpen(false);
    setQuickOpen(true);
  };
  const [jobTemplates, setJobTemplates] = useState<{ field_key: string; field_label: string; field_type?: string; field_options?: string[] | null }[]>([]);

  // Coming back from a job detail lands at the top otherwise — restore the
  // list scroll position once the rows have rendered.
  useScrollRestore('jobs-list', !loading);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get('tab');
      if (urlTab && TAB_KEYS.includes(urlTab as TabKey)) setInitialTab(urlTab as TabKey);
      // Opened from Ajustes → Trabajos "Importar trabajos". Strip the param so
      // a reload / back-nav doesn't re-open the wizard.
      if (params.get('import') === '1') {
        setImportOpen(true);
        params.delete('import');
        const qs = params.toString();
        window.history.replaceState(null, '', `/dashboard/trabajos${qs ? `?${qs}` : ''}`);
      }
    }
  }, []);

  useEffect(() => {
    if (!business) return;
    supabase.from('job_field_templates')
      .select('field_key, field_label, field_label_es, field_label_en, field_type, field_options')
      .eq('business_id', business.id)
      .order('sort_order')
      .then(({ data }: { data: { field_key: string; field_label: string; field_label_es?: string | null; field_label_en?: string | null; field_type?: string; field_options?: string[] | null }[] | null }) => setJobTemplates(localizeTemplates(data ?? [], locale)));
  }, [business, locale]);

  // Only the columns the list actually renders/searches — `*` was hauling
  // notes, custom fields, and every timestamp for hundreds of rows.
  const JOB_LIST_SELECT = `
    id, client_id, invoice_id, title, description, status, priority,
    job_address, job_city, job_state, scheduled_date, time_start, end_date,
    estimated_hours, total_hours, time_end, total_amount, estimate_number, external_ref, issue_date,
    expiry_date, delegated_to_business_id, delegated_from_business_id,
    published_to_crew, created_at, updated_at, archived_at,
    clients(first_name, last_name, company),
    job_assignments(worker_name, is_lead)
  `;

  // Guards against a stale slow load overwriting a newer one (e.g. branch switch).
  const loadSeqRef = useRef(0);
  // ── Server-side pagination (Phase 1) ──────────────────────────────────────
  // The list no longer loads all jobs — JobsListScreen reports its search/tab
  // filters via onFiltersChange, we fetch one page (newest-first, keyset), and
  // load more as the user scrolls. Counts come from the DB, not the array.
  const [serverCounts, setServerCounts] = useState<Record<string, number>>({});
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // A failed fetch used to be swallowed (`catch {}`), so a broken query
  // looked like "no results". The list shows a retry strip instead.
  const [loadError, setLoadError] = useState(false);
  const cursorRef = useRef<JobsCursor | null>(null);
  const paramsRef = useRef<JobsQueryParams | null>(null);
  // 'page' = recent-order keyset paging; 'sorted' = server-side sort via the
  // jobs_page_ids RPC (offset paging); 'group' = lazy group index + per-group.
  const modeRef = useRef<'page' | 'sorted' | 'group'>('page');
  const sortKeyRef = useRef<string>('recent');
  // Explicit sort direction for the server-sorted stream (null = its default).
  const sortDescRef = useRef<boolean | null>(null);
  const sortOffsetRef = useRef(0);
  const searchIdsRef = useRef<SearchIds | null>(null);
  const groupIndexRef = useRef<JobGroup[]>([]);
  const loadedGroupsRef = useRef(0);
  const groupByRef = useRef<string>('none');

  // ── SWR default view: instant from cache, background revalidate ───────────
  type Filters = { search: string; tabs: string[]; sortBy: string; groupBy: string; dateFrom: string | null; dateTo: string | null; sortDesc?: boolean | null; fieldFilters?: JobFieldFilters };
  const [filters, setFilters] = useState<Filters | null>(null);
  const isDefaultFilters = (f: Filters) =>
    !f.search && f.tabs.length === 0 && f.sortBy === 'recent' && f.sortDesc !== false && f.groupBy === 'none' && !f.dateFrom && !f.dateTo && !Object.keys(f.fieldFilters ?? {}).length;
  const defaultActive = !!business && !!filters && isDefaultFilters(filters);
  const swrKey = defaultActive ? `jobs_list_v2_${business.id}_${activeLocationId ?? 'all'}` : null;
  type JobsPayload = { jobs: RawJob[]; nextCursor: JobsCursor | null; counts: Record<string, number> };
  const swr = useSwr<JobsPayload>(
    swrKey,
    async () => {
      const params: JobsQueryParams = { businessId: business!.id, locationId: activeLocationId ?? null, tabs: [], search: '' };
      const [page, counts] = await Promise.all([
        fetchJobsPage<RawJob>(supabase, JOB_LIST_SELECT, { ...params, pageSize: 50 }),
        fetchJobTabCounts(supabase, params),
      ]);
      return { jobs: page.jobs, nextCursor: page.nextCursor, counts };
    },
    {
      cacheKey: swrKey,
      resetKey: `${business?.id ?? ''}_${activeLocationId ?? 'all'}`,
      focusThrottleMs: 3_000,
      // Persist only the first page — pagination past it stays network-only.
      cacheTrim: (d) => ({ ...d, jobs: d.jobs.slice(0, 50), nextCursor: null }),
    },
  );
  // Sync SWR payload into the list state whenever the default view is active.
  useEffect(() => {
    if (!swrKey || !swr.data || !business) return;
    ++loadSeqRef.current; // cancel any filtered load still in flight
    modeRef.current = 'page';
    paramsRef.current = { businessId: business.id, locationId: activeLocationId ?? null, tabs: [], search: '' };
    setRawJobs(swr.data.jobs);
    setServerCounts(swr.data.counts);
    cursorRef.current = swr.data.nextCursor;
    setHasMore(!!swr.data.nextCursor);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swr.data, swrKey]);

  // Search-id resolution runs ONCE per load, shared by page + counts + index.
  const resolveIds = async (params: JobsQueryParams): Promise<SearchIds | null> => {
    const term = params.search?.trim() ?? '';
    return term ? resolveSearchIds(supabase, params.businessId, term) : null;
  };

  // Filtered 'recent'-order paging (2 round trips). Previous rows stay on
  // screen while this loads — the screen only skeletons when there's nothing.
  const runQuery = async (params: JobsQueryParams) => {
    const seq = ++loadSeqRef.current;
    paramsRef.current = params;
    modeRef.current = 'page';
    setLoading(true);
    setLoadError(false);
    cursorRef.current = null;
    setHasMore(false);
    // Last result for this exact view paints at once (no skeleton on
    // return from a job); the fetch below refreshes it.
    const memoKey = listViewKey('recent', params);
    const memo = readListView<RawJob>(memoKey);
    if (memo) { setRawJobs(memo.rows); setServerCounts(memo.counts); }
    try {
      const ids = await resolveIds(params);
      if (seq !== loadSeqRef.current) return;
      searchIdsRef.current = ids;
      const [page, counts] = await Promise.all([
        fetchJobsPage<RawJob>(supabase, JOB_LIST_SELECT, { ...params, pageSize: 50 }, ids),
        fetchJobTabCounts(supabase, { businessId: params.businessId, locationId: params.locationId, search: params.search, dateFrom: params.dateFrom, dateTo: params.dateTo, fieldFilters: params.fieldFilters }, ids),
      ]);
      if (seq !== loadSeqRef.current) return;
      setRawJobs(page.jobs);
      cursorRef.current = page.nextCursor;
      setHasMore(!!page.nextCursor);
      setServerCounts(counts);
      writeListView(memoKey, page.jobs, counts);
    } catch (e) {
      console.error('Jobs query failed', e);
      setLoadError(true);
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  };

  // Server-side sort (status/startDate/client/company/lead) via jobs_page_ids.
  // Falls back to 'recent' paging when the tab combo can't be expressed
  // (multi-tab / delegated) — filters stay correct, order degrades to recent.
  const runSorted = async (params: JobsQueryParams, sortKey: string, sortDesc: boolean | null = null) => {
    // Tab combos the RPCs can't express (several tabs / Delegated) end in
    // runQuery anyway — go straight there instead of fetching the tab counts
    // again on each path that gives up (3 sequential count calls → 1).
    if (!jobTabFilterParams(params.tabs ?? [], !!params.search?.trim())) { await runQuery(params); return; }
    const seq = ++loadSeqRef.current;
    paramsRef.current = params;
    modeRef.current = 'sorted';
    sortKeyRef.current = sortKey;
    sortDescRef.current = sortDesc;
    sortOffsetRef.current = 0;
    setLoading(true);
    setHasMore(false);
    const memoKey = listViewKey('sorted', sortKey, sortDesc, params);
    const memo = readListView<RawJob>(memoKey);
    if (memo) { setRawJobs(memo.rows); setServerCounts(memo.counts); }
    try {
      const ids = await resolveIds(params);
      if (seq !== loadSeqRef.current) return;
      searchIdsRef.current = ids;
      const [pageRes, counts] = await Promise.all([
        fetchJobsPageSorted<RawJob>(supabase, JOB_LIST_SELECT, { ...params, sortBy: sortKey, sortDesc, offset: 0, pageSize: 50 }, ids),
        fetchJobTabCounts(supabase, { businessId: params.businessId, locationId: params.locationId, search: params.search, dateFrom: params.dateFrom, dateTo: params.dateTo, fieldFilters: params.fieldFilters }, ids),
      ]);
      if (seq !== loadSeqRef.current) return;
      setServerCounts(counts);
      if (pageRes === null) { await runQuery(params); return; }
      setRawJobs(pageRes.jobs);
      writeListView(memoKey, pageRes.jobs, counts);
      sortOffsetRef.current = pageRes.jobs.length;
      setHasMore(pageRes.hasMore);
    } catch (e) {
      console.error('Jobs sorted query failed', e);
      setLoadError(true);
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
  };

  // Order the group index to match groupJobs' display order (alphabetical by the
  // shown label, the "no value" bucket last) so groups load top-to-bottom and
  // new ones append at the end instead of inserting mid-list.
  const orderGroups = (index: JobGroup[], groupBy: string): JobGroup[] => {
    const labelOf = (g: JobGroup) => (groupBy === 'state' ? usStateName(g.key, locale) : g.label);
    return index.slice().sort((a, b) => {
      const ae = a.key === '', be = b.key === '';
      if (ae !== be) return ae ? 1 : -1;
      return labelOf(a).localeCompare(labelOf(b));
    });
  };

  const loadNextGroup = async () => {
    const seq = loadSeqRef.current;
    const idx = loadedGroupsRef.current;
    const grp = groupIndexRef.current[idx];
    if (!grp || !paramsRef.current) { setHasMore(false); return; }
    setLoadingMore(true);
    try {
      const groupJobsData = await fetchAllJobsInGroup<RawJob>(supabase, JOB_LIST_SELECT, { ...paramsRef.current, groupBy: groupByRef.current, groupKey: grp.key });
      if (seq !== loadSeqRef.current) return;
      setRawJobs(prev => [...prev, ...groupJobsData]);
      loadedGroupsRef.current = idx + 1;
      setHasMore(loadedGroupsRef.current < groupIndexRef.current.length);
    } catch (e) {
      console.error('Group load failed', e);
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
    // The index already knows each group's size, so pick every group needed to
    // fill a screen up front and fetch them in ONE request — loading them one
    // after another (a round trip per group) took ~1s for a typical screen.
    const index = groupIndexRef.current;
    const start = loadedGroupsRef.current;
    let rows = index.slice(0, start).reduce((sum, g) => sum + (g.count ?? 0), 0);
    let end = start;
    while (end < index.length && rows < GROUP_FILL_ROWS) { rows += index[end].count ?? 0; end++; }
    if (end === start || !paramsRef.current) return;
    if (end - start === 1) { await loadNextGroup(); return; }
    const seq = loadSeqRef.current;
    setLoadingMore(true);
    try {
      const batch = await fetchAllJobsInGroup<RawJob>(supabase, JOB_LIST_SELECT, {
        ...paramsRef.current, groupBy: groupByRef.current, groupKeys: index.slice(start, end).map(g => g.key),
      });
      if (seq !== loadSeqRef.current) return;
      setRawJobs(prev => [...prev, ...batch]);
      loadedGroupsRef.current = end;
      setHasMore(end < index.length);
    } catch {
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  const loadMore = async () => {
    if (loadingMore || !paramsRef.current) return;
    if (modeRef.current === 'group') { void loadNextGroup(); return; }
    const seq = loadSeqRef.current;
    if (modeRef.current === 'sorted') {
      setLoadingMore(true);
      try {
        const pageRes = await fetchJobsPageSorted<RawJob>(
          supabase, JOB_LIST_SELECT,
          { ...paramsRef.current, sortBy: sortKeyRef.current, sortDesc: sortDescRef.current, offset: sortOffsetRef.current, pageSize: 50 },
          searchIdsRef.current,
        );
        if (seq !== loadSeqRef.current || !pageRes) return;
        setRawJobs(prev => [...prev, ...pageRes.jobs]);
        sortOffsetRef.current += pageRes.jobs.length;
        setHasMore(pageRes.hasMore);
      } catch (e) {
        console.error('Jobs sorted load-more failed', e);
      setLoadError(true);
      } finally {
        setLoadingMore(false);
      }
      return;
    }
    if (!cursorRef.current) return;
    setLoadingMore(true);
    try {
      const page = await fetchJobsPage<RawJob>(supabase, JOB_LIST_SELECT, { ...paramsRef.current, cursor: cursorRef.current, pageSize: 50 }, searchIdsRef.current);
      if (seq !== loadSeqRef.current) return;
      setRawJobs(prev => [...prev, ...page.jobs]);
      cursorRef.current = page.nextCursor;
      setHasMore(!!page.nextCursor);
    } catch (e) {
      console.error('Jobs load-more failed', e);
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  // Lazy group-by: fetch the group index, then the first group (more load on
  // scroll). Falls back to load-all + client grouping when the index can't be
  // built (multi-tab / delegated).
  const runGroupLazy = async (params: JobsQueryParams, groupBy: string) => {
    // Tab combos the RPCs can't express (several tabs / Delegated) end in
    // runQuery anyway — go straight there instead of fetching the tab counts
    // again on each path that gives up (3 sequential count calls → 1).
    if (!jobTabFilterParams(params.tabs ?? [], !!params.search?.trim())) { await runQuery(params); return; }
    const seq = ++loadSeqRef.current;
    paramsRef.current = params;
    groupByRef.current = groupBy;
    modeRef.current = 'group';
    setLoading(true); setHasMore(false); cursorRef.current = null;
    try {
      const ids = await resolveIds(params);
      if (seq !== loadSeqRef.current) return;
      searchIdsRef.current = ids;
      const [index, counts] = await Promise.all([
        fetchJobGroupIndex(supabase, { businessId: params.businessId, groupBy, tabs: params.tabs, search: params.search, locationId: params.locationId, dateFrom: params.dateFrom, dateTo: params.dateTo, fieldFilters: params.fieldFilters }, ids),
        fetchJobTabCounts(supabase, { businessId: params.businessId, locationId: params.locationId, search: params.search, dateFrom: params.dateFrom, dateTo: params.dateTo, fieldFilters: params.fieldFilters }, ids),
      ]);
      if (seq !== loadSeqRef.current) return;
      setServerCounts(counts);
      if (index === null) {
        // Tab combo the index RPC can't express — stream server-sorted pages by
        // the group dimension instead; groupJobs sections them incrementally.
        await runSorted(params, groupBy === 'state' ? 'recent' : groupBy);
        return;
      }
      groupIndexRef.current = orderGroups(index, groupBy);
      loadedGroupsRef.current = 0;
      setRawJobs([]);
      await loadGroupsToFill();
    } catch (e) {
      console.error('Group index failed', e);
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
    if (modeRef.current === 'group') void runGroupLazy(p, groupByRef.current);
    else if (modeRef.current === 'sorted') void runSorted(p, sortKeyRef.current, sortDescRef.current);
    else void runQuery(p);
  };
  const reload = () => reRun(activeLocationId ?? null);

  // Bulk "move to client" — search clients + reassign the selected jobs.
  const loadMoveClients = async (term: string) => {
    if (!business) return;
    let q = supabase.from('clients').select('id, first_name, last_name, company').eq('business_id', business.id);
    const s = term.trim().replace(/[,()*]/g, ' ').trim();
    if (s) q = q.or(`first_name.ilike.*${s}*,last_name.ilike.*${s}*,company.ilike.*${s}*`);
    const { data } = await q.order('last_name').limit(100); // shortcut: first 100 A–Z; search finds the rest
    setClientResults(((data ?? []) as { id: string; first_name: string | null; last_name: string | null; company: string | null }[])
      .map(c => ({ id: c.id, ...clientPickerDisplay(c) })));
  };
  useEffect(() => {
    if (moveClientIds === null && !(quickOpen && qPickerOpen)) return;
    const h = setTimeout(() => { void loadMoveClients(clientSearch); }, 250);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientSearch, moveClientIds, quickOpen, qPickerOpen]);
  const saveQuick = async () => {
    if (!business || !qTitle.trim() || qSaving) return;
    setQSaving(true); setQError('');
    try {
      const id = await createQuickQuote(supabase, {
        businessId: business.id, locationId: activeLocationId ?? null, userId: user?.id ?? null,
        clientId: qClient?.id ?? null, title: qTitle, price: parseFloat(qPrice) || null, notes: qNotes,
      });
      void logAudit(supabase, business.id, 'job.created', 'job', id, { title: qTitle.trim(), quick: true });
      setQuickOpen(false);
      reload();
    } catch {
      setQError(qq.saveError);
    } finally {
      setQSaving(false);
    }
  };
  const doMoveClient = async (clientId: string) => {
    if (!moveClientIds?.length || !business) return;
    setMovingClient(true);
    for (let i = 0; i < moveClientIds.length; i += 50) {
      await supabase.from('jobs').update({ client_id: clientId }).in('id', moveClientIds.slice(i, i + 50));
    }
    void logAudit(supabase, business.id, 'job.updated', 'job', null, { count: moveClientIds.length, bulk: true, field: 'client_id' });
    setMovingClient(false);
    setMoveClientIds(null);
    reload();
  };
  // The default view handles branch changes itself — its SWR key includes the
  // branch. Filtered views re-run explicitly.
  useEffect(() => {
    if (!defaultActive) reRun(activeLocationId ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocationId]);
  // Revalidate when the tab regains focus/visibility — throttled, no blanking.
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible' && defaultActive) swr.refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => { document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultActive]);

  const handleFiltersChange = (f: Filters) => {
    if (!business) return;
    setFilters(f);
    // Default view → the SWR hook owns it (key flips non-null; cached rows
    // render immediately and a background revalidate kicks off).
    if (isDefaultFilters(f)) return;
    const params = { businessId: business.id, locationId: activeLocationId ?? null, tabs: f.tabs, search: f.search, dateFrom: f.dateFrom, dateTo: f.dateTo, fieldFilters: f.fieldFilters };
    if (f.groupBy !== 'none' && LAZY_GROUP_DIMS.includes(f.groupBy)) {
      void runGroupLazy(params, f.groupBy);
    } else if (f.groupBy === 'lead' || f.groupBy === 'company') {
      // Server-sorted stream by the group dimension — groupJobs sections it.
      void runSorted(params, f.groupBy);
    } else if (f.sortBy !== 'recent') {
      void runSorted(params, f.sortBy, f.sortDesc ?? null);
    } else if (f.sortDesc === false) {
      // "Recently added" flipped to oldest-first: the keyset path only pages
      // newest-first, so the server sorts by created (migration 249).
      void runSorted(params, 'created', false);
    } else {
      void runQuery(params);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    const update: any = { status };
    if (status === 'completed') update.completed_date = todayLocalISO();
    if (status === 'sent') update.sent_at = new Date().toISOString();
    if (status === 'accepted') update.accepted_at = new Date().toISOString();
    if (status === 'declined') update.declined_at = new Date().toISOString();
    await supabase.from('jobs').update(update).eq('id', id);
    setRawJobs(prev => prev.map(j => j.id === id ? { ...j, ...update } : j));
    // Keep the SWR default-view cache in step so the next open shows the change.
    swr.mutate(prev => prev ? { ...prev, jobs: prev.jobs.map(j => (j.id === id ? { ...j, ...update } : j)) } : prev);
  };

  const jobs: JobListItem[] = useMemo(() => rawJobs.map(j => ({
    id: j.id,
    title: j.title,
    status: j.status,
    priority: j.priority,
    estimateNumber: j.estimate_number,
    externalRef: j.external_ref ?? null,
    totalAmount: j.total_amount,
    scheduledDate: j.scheduled_date,
    timeStart: j.time_start,
    endDate: j.end_date,
    estimatedHours: j.estimated_hours,
    totalHours: j.total_hours,
    timeEnd: j.time_end,
    issueDate: j.issue_date,
    expiryDate: j.expiry_date,
    jobAddress: j.job_address,
    jobCity: j.job_city,
    jobState: j.job_state,
    invoiceId: j.invoice_id,
    clientId: j.client_id,
    clientName: j.clients ? `${j.clients.first_name} ${j.clients.last_name}` : null,
    clientCompany: j.clients?.company ?? null,
    workerNames: j.job_assignments
      .map(assignmentName)
      .filter((s): s is string => !!s),
    updatedAt: j.updated_at ?? null,
    createdAt: j.created_at ?? null,
    leadName: assignmentName(
      j.job_assignments.find(a => a.is_lead) ?? { worker_name: null },
    ),
    delegatedToBusinessName: j.delegated_to_business_id
      ? businesses.find(b => b.id === j.delegated_to_business_id)?.name ?? null
      : null,
    delegatedFromBusinessName: j.delegated_from_business_id
      ? businesses.find(b => b.id === j.delegated_from_business_id)?.name ?? null
      : null,
    publishedToCrew: j.published_to_crew,
    archivedAt: j.archived_at ?? null,
  })), [rawJobs, businesses]);

  const alertThresholds = useMemo(
    () => normalizeJobAlertThresholds(business?.job_alert_thresholds),
    [business?.job_alert_thresholds],
  );

  // Split view: refresh when the detail pane on the right saves something.
  useDataChanged(['jobs', 'job_', 'clients'], () => reload(), !!splitActiveId);
  // Ami saved something — any view (its panel doesn't take focus from the list).
  useDataChanged(['ami'], () => reload(), true);

  return (
    <>
    {business && (
      <ImportModal
        open={importOpen}
        mode="jobs"
        businessId={business.id}
        supabase={supabase}
        templates={jobTemplates}
        onClose={() => setImportOpen(false)}
        onDone={reload}
      />
    )}
    <JobsListScreen
      activeId={splitActiveId}
      hideStatusTabs={isFieldOnly(currentRole)}
      onLoadFilterValues={business ? (field) => fetchJobFilterValues(supabase, { businessId: business.id, field, locationId: activeLocationId ?? null }) : undefined}
      jobCustomFields={jobTemplates}
      onRequestSummary={async (jobIds) => {
        // paramsRef holds the filters the list is CURRENTLY showing, so the
        // summary always describes what's on screen — or, with jobIds (rows picked
        // in select mode), exactly those jobs. The RPC aggregates every match
        // server-side — summing the loaded page would under-count.
        const p = paramsRef.current;
        if (!business || !p) return null;
        const summary = await fetchJobsSummary(
          supabase,
          { businessId: p.businessId, locationId: p.locationId, tabs: p.tabs, search: p.search, dateFrom: p.dateFrom, dateTo: p.dateTo, fieldFilters: p.fieldFilters },
          { jcfKeys: payrollJcfKeys(business.payroll_config), jobIds },
        );
        if (!summary) return null; // tab combo the RPC can't express
        // Pay data is hidden (not zeroed) for roles without the permission —
        // RLS would empty the employee rows anyway, but $0 would read as fact.
        return computeJobsSummaryTotals(summary, business.payroll_config, can.seeEmployees(currentRole));
      }}
      loading={(loading || swr.loading) && jobs.length === 0}
      refreshing={swr.refreshing || (loading && jobs.length > 0)}
      stale={swr.stale}
      cachedAt={swr.cachedAt}
      jobs={jobs}
      initialTab={initialTab}
      payPeriod={business ? { frequency: business.payroll_frequency, anchorDate: business.payroll_anchor_date, customDays: business.payroll_custom_days } : undefined}
      onJobPress={(id) => { saveScrollAnchor('jobs-list', id); router.push(`/dashboard/trabajos/${id}`); }}
      onUpdateStatus={updateStatus}
      onGenerateInvoice={(id) => { saveScrollAnchor('jobs-list', id); router.push(`/dashboard/trabajos/${id}?action=invoice`); }}
      onCreateInvoice={async (jobIds) => {
        if (!business) return;
        const jt = full.dashboard.jobs.new;
        const res = await createInvoicesFromJobs(supabase, {
          businessId: business.id,
          jobIds,
          invoiceTemplate: business.invoice_template,
          startNumber: business.invoice_start_number,
            dueDays: business.invoice_due_days,
          hideItemTypes: business.job_item_types_enabled === false,
          taxRate: business.invoice_tax_rate ?? 0,
          qtyField: business.invoice_qty_field,
          itemTypeLabels: {
            labor: jt.itemTypeLabor,
            material: jt.itemTypeMaterial,
            equipment: jt.itemTypeEquipment,
            other: jt.itemTypeOther,
          },
          notesLabel: full.dashboard.sidebar.trabajos,
        });
        if (res.ok) {
          // One client → open the invoice; multiple → land on the list (one
          // invoice was created per client; the user already confirmed).
          if (res.invoices.length === 1) {
            router.push(`/dashboard/facturas/${res.invoices[0].id}`);
          } else {
            router.push('/dashboard/facturas');
          }
        }
      }}
      onBulkDelete={
        can.deleteJob(currentRole)
          ? async (jobIds) => {
              if (!business) return;
              const msg = full.dashboard.jobs.confirmDeleteBulk.replace('{{count}}', String(jobIds.length));
              if (!(await confirm({ message: msg, destructive: true }))) return;
              // FK cascades clean job_items / job_assignments / job_photos
              // (whose delete trigger also removes the storage files).
              for (let i = 0; i < jobIds.length; i += 50) {
                await supabase.from('jobs').delete().in('id', jobIds.slice(i, i + 50));
              }
              void logAudit(supabase, business.id, 'job.deleted', 'job', null, { count: jobIds.length, bulk: true });
              reload();
            }
          : undefined
      }
      onBulkArchive={async (jobIds, archive) => {
        if (!business) return;
        if (archive) {
          const msg = full.dashboard.jobs.confirmArchiveBulk.replace('{{count}}', String(jobIds.length));
          if (!(await confirm({ message: msg }))) return;
        }
        for (let i = 0; i < jobIds.length; i += 50) {
          await supabase.from('jobs')
            .update({ archived_at: archive ? new Date().toISOString() : null })
            .in('id', jobIds.slice(i, i + 50));
        }
        void logAudit(supabase, business.id, archive ? 'job.archived' : 'job.unarchived', 'job', null, { count: jobIds.length, bulk: true });
        reload();
      }}
      onBulkChangeClient={can.editJobDetails(currentRole, false) ? (ids => { setMoveClientIds(ids); setClientSearch(''); void loadMoveClients(''); }) : undefined}
      onViewInvoice={(invoiceId) => router.push(`/dashboard/facturas/${invoiceId}`)}
      onNewJob={() => router.push('/dashboard/trabajos/nuevo')}
      onNewProposal={() => router.push('/dashboard/trabajos/nuevo?modo=propuesta')}
      onQuickQuote={can.createJob(currentRole) && !isFieldOnly(currentRole) ? openQuick : undefined}
      canCreate={can.createJob(currentRole)}
      canCreateInvoice={can.createInvoice(currentRole)}
      canViewInvoice={can.seeInvoices(currentRole)}
      canCreateEstimates={can.createEstimate(currentRole)}
      alertThresholds={alertThresholds}
      businessId={business?.id}
      serverMode
      loadError={loadError}
      onRetryLoad={reload}
      serverCounts={serverCounts}
      hasMore={hasMore}
      loadingMore={loadingMore}
      onLoadMore={loadMore}
      onFiltersChange={handleFiltersChange}
    />

    {/* Bulk move-to-client picker */}
    <Modal open={moveClientIds !== null} onClose={() => setMoveClientIds(null)} title={locale === 'es' ? `Mover ${moveClientIds?.length ?? 0} trabajo(s) a…` : `Move ${moveClientIds?.length ?? 0} job(s) to…`} size="sm">
      <div className="flex flex-col gap-3">
        <input
          value={clientSearch}
          onChange={e => setClientSearch(e.target.value)}
          placeholder={locale === 'es' ? 'Buscar cliente…' : 'Search a client…'}
          autoFocus
          className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
        />
        {/* Fixed height so the modal doesn't resize as results change. */}
        <div className="flex flex-col gap-1 h-80 overflow-y-auto">
          {clientResults.length === 0 ? (
            <p className="text-sm text-faint px-1 py-2">{locale === 'es' ? 'Sin resultados.' : 'No results.'}</p>
          ) : clientResults.map(cl => (
            <button key={cl.id} disabled={movingClient} onClick={() => void doMoveClient(cl.id)}
              className="text-left px-3 py-2.5 rounded-xl text-sm hover:bg-surface disabled:opacity-50 shrink-0">
              <span className="font-medium text-ink">{cl.top}</span>
              {cl.sub ? <span className="text-faint"> · {cl.sub}</span> : null}
            </button>
          ))}
        </div>
      </div>
    </Modal>

    {/* Quick quote — client, what, price: saved as a Possible job. */}
    <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title={qq.title} size="sm">
      <div className="flex flex-col gap-3">
        <div>
          <label className="block text-xs font-medium text-muted mb-1">{qq.clientLabel}</label>
          {/* Same dropdown as the job form's client field. */}
          <div className="relative">
            <button type="button" onClick={() => { setClientSearch(''); setQPickerOpen(o => !o); }}
              className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary">
              {qClient ? (
                <span className="text-ink truncate">{qClient.top}{qClient.sub ? <span className="text-faint"> · {qClient.sub}</span> : null}</span>
              ) : (
                <span className="text-faint">{full.dashboard.jobs.new.clientPlaceholder}</span>
              )}
              <ChevronDown size={14} className="text-faint shrink-0 ml-2" />
            </button>
            {qPickerOpen ? (
              <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-lg overflow-hidden">
                <div className="p-2 border-b border-border-soft">
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                    <input autoFocus type="text" value={clientSearch} onChange={e => setClientSearch(e.target.value)}
                      placeholder={full.dashboard.jobs.new.clientSearchPlaceholder}
                      className="w-full rounded-lg border border-border bg-card pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary" />
                  </div>
                </div>
                <div className="max-h-56 overflow-y-auto">
                  <button type="button" onClick={() => { setQClient(null); setQPickerOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-surface ${!qClient ? 'text-primary font-semibold' : 'text-muted'}`}>
                    {full.dashboard.jobs.new.clientNone}
                  </button>
                  {clientResults.map(cl => (
                    <button key={cl.id} type="button" onClick={() => { setQClient(cl); setQPickerOpen(false); }}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-surface ${cl.id === qClient?.id ? 'bg-primary/5 text-primary font-semibold' : 'text-ink'}`}>
                      {cl.top}{cl.sub ? <span className="text-faint font-normal"> · {cl.sub}</span> : null}
                    </button>
                  ))}
                  {clientSearch.trim() && clientResults.length === 0 ? (
                    <p className="px-4 py-4 text-sm text-faint text-center">{full.dashboard.jobs.new.clientNoResults}</p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted mb-1">{qq.whatLabel}</label>
          <input value={qTitle} onChange={e => setQTitle(e.target.value)} placeholder={qq.whatPlaceholder} className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary" />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted mb-1">{qq.priceLabel}</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-faint text-sm">$</span>
            <input value={formatMoneyInput(qPrice)} onBlur={() => setQPrice(v => padMoney(v))} inputMode="decimal" onChange={e => setQPrice(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0.00"
              className="w-full rounded-xl border border-border bg-card pl-6 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted mb-1">{qq.notesLabel}</label>
          <textarea value={qNotes} onChange={e => setQNotes(e.target.value)} placeholder={qq.notesPlaceholder} rows={3}
            className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary" />
        </div>
        {qError ? <p className="text-xs text-red-600 text-center">{qError}</p> : null}
        <Button onClick={() => void saveQuick()} loading={qSaving} disabled={!qTitle.trim()} fullWidth>{qq.save}</Button>
      </div>
    </Modal>
    </>
  );
}
