import { todayLocalISO, padMoney } from '@amixos/shared/lib/format';
import { useDataChanged } from '@/lib/dataChanged';
import { usePullRefresh } from '@amixos/shared/ui/usePullRefresh';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, InteractionManager, View, Text, Pressable, TextInput, ScrollView, Modal as RNModal, KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { clearSectionVisitor } from '@/lib/sectionEntry';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createSupabaseClient } from '@/lib/supabase';
import { queuedUpdate } from '@/lib/offline/mutate';
import { useSwr } from '@amixos/shared/lib/swrCache';
import { useApp } from '@/lib/AppContext';
import { LocationSwitcher } from '@/components/LocationSwitcher';
import {
  JobsListScreen,
  type JobListItem,
} from '@amixos/shared/screens/dashboard/JobsListScreen';
import { fetchJobsPage, fetchJobsPageSorted, fetchJobTabCounts, fetchJobGroupIndex, fetchAllJobsInGroup, fetchJobFilterValues, jobTabFilterParams, resolveSearchIds, LAZY_GROUP_DIMS, type JobsCursor, type JobsQueryParams, type JobGroup, type SearchIds, type JobFieldFilters } from '@amixos/shared/lib/jobsQuery';
import { fetchJobsSummary } from '@amixos/shared/lib/jobsQuery';
import { listViewKey, readListView, writeListView } from '@amixos/shared/lib/listViewMemo';
import { computeJobsSummaryTotals, payrollJcfKeys } from '@amixos/shared/lib/jobsSummary';
import { usStateName } from '@amixos/shared/lib/usStates';
import { can, isFieldOnly } from '@amixos/shared/lib/permissions';
import { normalizeJobAlertThresholds } from '@amixos/shared/lib/jobAlerts';
import { logAudit } from '@amixos/shared/lib/audit';
import { clientPickerDisplay } from '@amixos/shared/lib/clientSearch';
import { createQuickQuote } from '@amixos/shared/lib/quickQuote';
import { formatMoneyInput } from '@amixos/shared/lib/format';
import { createInvoicesFromJobs } from '@amixos/shared/lib/invoicing';
import { useLang } from '@/lib/i18n/LangProvider';
import { localizeTemplates } from '@amixos/shared/lib/fieldTemplates';
import { SHEET_BACKDROP } from '@amixos/shared/ui/sheetBackdrop';
import { useMoreBack } from '@/lib/useMoreBack';
import { useSectionBase } from '@/lib/sectionNav';
import { SplitEmpty, SplitView, useSplitOpenRequest, useSplitView, whenLeaveAllowed } from '@/components/SplitView';
import { JobForm } from './nuevo';
import { JobDetail } from './[id]';
import { Check, ChevronDown, ClipboardList, Search, X } from 'lucide-react-native';
import { useSheetSides } from '@amixos/shared/ui/useSheetSides';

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
  job_assignments: {
    worker_name: string | null;
    is_lead: boolean | null;
  }[];
}

// worker_name is denormalized on the assignment, so the list reads it directly
// — no employees join. Avoids a per-assignment RLS-triggering nested join that
// made the list time out once a business had thousands of jobs.
function assignmentName(a: { worker_name: string | null }): string | null {
  return a.worker_name;
}

export default function TrabajosTab() {
  const sheetSides = useSheetSides();
  // ← back to Más when opened from there (hidden when pinned to the dock).
  const moreBack = useMoreBack('trabajos');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Section links stay in whichever stack this screen is in (its tab, or
  // the Más stack when opened from the Más menu) — lib/sectionNav.
  const sectionBase = useSectionBase('trabajos');
  const supabase = createSupabaseClient();
  const { t: full, locale } = useLang();
  const { business, businesses, currentRole, activeLocationId, user } = useApp();
  // Custom job fields — extra filterable fields in the Filters sheet.
  const [jobTemplates, setJobTemplates] = useState<{ field_key: string; field_label: string }[]>([]);
  useEffect(() => {
    if (!business) return;
    supabase.from('job_field_templates')
      .select('field_key, field_label, field_label_es, field_label_en')
      .eq('business_id', business.id)
      .order('sort_order')
      .then(({ data }: { data: { field_key: string; field_label: string; field_label_es?: string | null; field_label_en?: string | null }[] | null }) =>
        setJobTemplates(localizeTemplates(data ?? [], locale)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id, locale]);
  const [rawJobs, setRawJobs] = useState<RawJob[]>([]);
  const [loading, setLoading] = useState(true);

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
  // ── Server-side pagination + SWR cache ────────────────────────────────────
  // JobsListScreen reports its search/tab/date filters via onFiltersChange.
  // The DEFAULT view (no filters, recent sort) renders instantly from the SWR
  // cache and revalidates in the background; filtered/sorted/grouped views
  // fetch live but keep the previous rows on screen (no blanking).
  const [serverCounts, setServerCounts] = useState<Record<string, number>>({});
  const [moveClientIds, setMoveClientIds] = useState<string[] | null>(null);
  const [clientSearch, setClientSearch] = useState('');
  const [clientResults, setClientResults] = useState<{ id: string; top: string; sub: string | null }[]>([]);
  const [movingClient, setMovingClient] = useState(false);
  // Quick quote sheet — shares the client search above.
  const [quickOpen, setQuickOpen] = useState(false);
  const [qClient, setQClient] = useState<{ id: string; top: string; sub: string | null } | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qPrice, setQPrice] = useState('');
  const [qNotes, setQNotes] = useState('');
  const [qSaving, setQSaving] = useState(false);
  const [qPickerOpen, setQPickerOpen] = useState(false);
  const [qError, setQError] = useState('');
  const openQuick = () => {
    setQClient(null); setQTitle(''); setQPrice(''); setQNotes(''); setQError(''); setClientSearch('');
    setQPickerOpen(false);
    setQuickOpen(true);
  };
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

  // Search-id resolution runs ONCE per load and is shared by the page fetch,
  // the counts RPC, and the group index (it used to run twice).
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
    } catch { setLoadError(true); }
    finally { if (seq === loadSeqRef.current) setLoading(false); }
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
    } catch { setLoadError(true); }
    finally { if (seq === loadSeqRef.current) setLoading(false); }
  };

  // Order the group index to match groupJobs (alphabetical by displayed label,
  // empty bucket last) so groups load top-to-bottom.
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
    } catch { setLoadError(true); }
    finally { setLoadingMore(false); }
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
      } catch { setLoadError(true); }
      finally { setLoadingMore(false); }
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
    } catch { setLoadError(true); }
    finally { setLoadingMore(false); }
  };

  // Lazy group-by: fetch the group index, then the first group (more on scroll).
  // Falls back to load-all + client grouping when the index can't be built.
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
    } catch { setLoadError(true); }
    finally { if (seq === loadSeqRef.current) setLoading(false); }
  };

  const lastFilteredLoadRef = useRef<{ at: number; loc: string | null } | null>(null);
  // Returns the load's promise so pull-to-refresh can spin until it settles.
  const reRun = (locationId: string | null): Promise<unknown> => {
    if (defaultActive) return swr.refresh({ force: true });
    if (!paramsRef.current) return Promise.resolve();
    lastFilteredLoadRef.current = { at: Date.now(), loc: locationId };
    const p = { ...paramsRef.current, locationId };
    if (modeRef.current === 'group') return runGroupLazy(p, groupByRef.current);
    if (modeRef.current === 'sorted') return runSorted(p, sortKeyRef.current, sortDescRef.current);
    return runQuery(p);
  };
  const reload = () => reRun(activeLocationId ?? null);
  // Wide screens (iPad, iPhone Duo unfolded): detail opens beside the list.
  const { split, listWidth } = useSplitView();
  const [openId, setOpenId] = useState<string | null>(null);
  // Edit form shown in the right pane instead of the detail (list stays put).
  const [editing, setEditing] = useState(false);
  // Row taps go through the pane form's unsaved-changes guard.
  const openInPane = (id: string) => whenLeaveAllowed(() => { setEditing(false); setOpenId(id); });
  // Back from the new / duplicate form → open that job beside the list.
  useSplitOpenRequest('trabajos', useCallback((id: string) => { setOpenId(id); reRun(activeLocationId ?? null); }, [reRun, activeLocationId]));
  const pull = usePullRefresh(reload);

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
      reRun(activeLocationId ?? null);
    } catch {
      setQError(full.dashboard.jobs.quickQuote.saveError);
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
  // Re-query on branch change (location isn't part of the child's filters).
  // The default view handles this itself — its SWR key includes the branch.
  useEffect(() => {
    if (!defaultActive) reRun(activeLocationId ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocationId]);
  // Revalidate when returning from create/edit — throttled, never blanking.
  // Revalidate on focus — AFTER the tab has painted (InteractionManager), so a
  // dock switch never waits on it. The default view is SWR-throttled (15s);
  // a filtered view used to re-run its full query (skeleton flash) on EVERY
  // switch — now it's skipped when this view loaded <15s ago for the same
  // branch. Changing a filter / pull-to-refresh still load immediately.
  useFocusEffect(useCallback(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      if (defaultActive) { swr.refresh(); return; }
      const last = lastFilteredLoadRef.current;
      if (last && last.loc === (activeLocationId ?? null) && Date.now() - last.at < 15_000) return;
      reload();
    });
    return () => task.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocationId, defaultActive]));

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
    const title = rawJobs.find(j => j.id === id)?.title ?? '';
    try {
      await queuedUpdate({ table: 'jobs', match: { id }, payload: update, businessId: business?.id ?? null, label: `${status}: ${title}` });
    } catch {
      return; // real DB rejection — leave the row unchanged
    }
    setRawJobs(prev => prev.map(j => (j.id === id ? { ...j, ...update } : j)));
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

  const listScreen = (
      <JobsListScreen
        hideStatusTabs={isFieldOnly(currentRole)}
        activeId={split ? openId : null}
        addInHeader={split}
        refreshControl={pull.control}
        jobCustomFields={jobTemplates}
        onLoadFilterValues={business ? (field) => fetchJobFilterValues(supabase, { businessId: business.id, field, locationId: activeLocationId ?? null }) : undefined}
        onBack={moreBack}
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
        // Not swr.refreshing: showing the bar for silent focus revalidations
        // re-rendered the whole job list twice on every dock switch. The bar
        // stays for loads the user started (filter / sort / group changes).
        refreshing={loading && jobs.length > 0}
        stale={swr.stale}
        cachedAt={swr.cachedAt}
        jobs={jobs}
        payPeriod={business ? { frequency: business.payroll_frequency, anchorDate: business.payroll_anchor_date, customDays: business.payroll_custom_days } : undefined}
        onJobPress={(id) => {
          if (split) { openInPane(id); return; }
          // Opened from the section's own list — this one belongs here.
          clearSectionVisitor('trabajos');
          router.push(`${sectionBase}/${id}` as never);
        }}
        onUpdateStatus={updateStatus}
        onGenerateInvoice={(id) => (split ? openInPane(id) : router.push(`${sectionBase}/${id}` as never))}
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
            // Multiple invoices are confirmed upfront in the list screen, so
            // just route: to the invoice (single) or the list (per-client).
            if (res.invoices.length === 1) {
              router.push(`/dashboard/facturas/${res.invoices[0].id}` as never);
            } else {
              router.push('/dashboard/facturas' as never);
            }
          }
        }}
        onBulkDelete={
          can.deleteJob(currentRole)
            ? (jobIds) =>
                new Promise<void>(resolve => {
                  if (!business) return resolve();
                  const msg = full.dashboard.jobs.confirmDeleteBulk.replace('{{count}}', String(jobIds.length));
                  Alert.alert('', msg, [
                    { text: full.common.buttons.cancel, style: 'cancel', onPress: () => resolve() },
                    {
                      text: full.dashboard.jobs.bulkDelete,
                      style: 'destructive',
                      onPress: async () => {
                        // FK cascades clean job_items / job_assignments /
                        // job_photos (whose trigger removes the storage files).
                        for (let i = 0; i < jobIds.length; i += 50) {
                          await supabase.from('jobs').delete().in('id', jobIds.slice(i, i + 50));
                        }
                        void logAudit(supabase, business.id, 'job.deleted', 'job', null, { count: jobIds.length, bulk: true });
                        reload();
                        resolve();
                      },
                    },
                  ]);
                })
            : undefined
        }
        onBulkArchive={(jobIds, archive) =>
          new Promise<void>(resolve => {
            if (!business) return resolve();
            const doIt = async () => {
              for (let i = 0; i < jobIds.length; i += 50) {
                await supabase.from('jobs')
                  .update({ archived_at: archive ? new Date().toISOString() : null })
                  .in('id', jobIds.slice(i, i + 50));
              }
              void logAudit(supabase, business.id, archive ? 'job.archived' : 'job.unarchived', 'job', null, { count: jobIds.length, bulk: true });
              reload();
              resolve();
            };
            if (!archive) { void doIt(); return; }
            const msg = full.dashboard.jobs.confirmArchiveBulk.replace('{{count}}', String(jobIds.length));
            Alert.alert('', msg, [
              { text: full.common.buttons.cancel, style: 'cancel', onPress: () => resolve() },
              { text: full.dashboard.jobs.bulkArchive, onPress: () => void doIt() },
            ]);
          })
        }
        onBulkChangeClient={can.editJobDetails(currentRole, false) ? (ids => { setMoveClientIds(ids); setClientSearch(''); void loadMoveClients(''); }) : undefined}
        onViewInvoice={(invoiceId) => router.push(`/dashboard/facturas/${invoiceId}`)}
        onNewJob={() => router.push(`${sectionBase}/nuevo` as never)}
        onNewProposal={() => router.push(`${sectionBase}/nuevo?modo=propuesta` as never)}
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
  );

  // Ami saved something (its chat is a modal, so focus reloads don't fire).
  useDataChanged(() => reload());

  return (
    <View className="flex-1 bg-surface" style={{ paddingTop: insets.top }}>
      <LocationSwitcher />
      {split ? (
        <SplitView
          listWidth={listWidth}
          list={listScreen}
          detail={openId
            // key: a fresh detail per job (its state is per-job).
            ? editing
              ? <JobForm key={`edit-${openId}`} embeddedEditId={openId} onDone={() => { setEditing(false); reload(); }} />
              : <JobDetail key={openId} embeddedId={openId} onOpen={setOpenId} onEdit={() => setEditing(true)} onChanged={reload} onClose={() => { setOpenId(null); reload(); }} />
            : <SplitEmpty icon={ClipboardList} text={full.dashboard.jobs.splitEmpty} />}
        />
      ) : listScreen}

      {/* Bulk move-to-client picker */}
      <RNModal visible={moveClientIds !== null} transparent animationType="fade" onRequestClose={() => setMoveClientIds(null)}>
        {/* KeyboardAvoidingView: the search field sits at the bottom of the
            screen, exactly where the keyboard opens. Backdrop is an absolute
            FIRST child and the card a plain sibling — the nested-card +
            no-op-onPress shape this replaces also stopped the results
            ScrollView from receiving drags. */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 justify-end"
        >
          <Pressable
            onPress={() => setMoveClientIds(null)}
            style={SHEET_BACKDROP}
          />
          <View className="bg-card rounded-t-3xl px-5 pt-5 pb-8" style={sheetSides}>
            <Text className="text-lg font-bold text-ink mb-3">
              {locale === 'es' ? `Mover ${moveClientIds?.length ?? 0} trabajo(s) a…` : `Move ${moveClientIds?.length ?? 0} job(s) to…`}
            </Text>
            <TextInput
              value={clientSearch}
              onChangeText={setClientSearch}
              placeholder={locale === 'es' ? 'Buscar cliente…' : 'Search a client…'}
              placeholderTextColor="#6B7280"
              className="rounded-xl border border-border bg-card px-3 py-2.5 text-ink mb-2" style={{ fontSize: 14 }} />
            {/* Fixed height so the sheet doesn't resize as results change. */}
            <ScrollView style={{ height: 320 }}>
              {clientResults.length === 0 ? (
                <Text className="text-sm text-faint px-1 py-2">{locale === 'es' ? 'Sin resultados.' : 'No results.'}</Text>
              ) : clientResults.map(cl => (
                <Pressable key={cl.id} disabled={movingClient} onPress={() => void doMoveClient(cl.id)} className="px-3 py-3 rounded-xl active:bg-surface">
                  <Text className="text-sm text-ink"><Text className="font-medium">{cl.top}</Text>{cl.sub ? <Text className="text-faint">{`  ·  ${cl.sub}`}</Text> : null}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </RNModal>

      {/* Quick quote — client, what, price: saved as a Possible job. */}
      <RNModal visible={quickOpen} transparent animationType="fade" onRequestClose={() => setQuickOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end">
          <View pointerEvents="none" style={SHEET_BACKDROP} />
          <View className="bg-card rounded-t-3xl px-5 pt-5 pb-8" style={sheetSides}>
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-ink">{full.dashboard.jobs.quickQuote.title}</Text>
              <Pressable onPress={() => setQuickOpen(false)} hitSlop={8} className="p-1 -mr-1 active:opacity-60">
                <X size={22} color="#9CA3AF" />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 460 }}>
              <Text className="text-xs font-medium text-muted mb-1">{full.dashboard.jobs.quickQuote.clientLabel}</Text>
              {/* Client field → picker card, like the job form. An in-modal
                  overlay, not a second RNModal (iOS won't present one). */}
              <Pressable
                onPress={() => { setClientSearch(''); setQPickerOpen(true); }}
                className="flex-row items-center justify-between rounded-xl border border-border bg-card px-3 py-3 mb-3"
              >
                {qClient ? (
                  <Text className="text-sm text-ink flex-1" numberOfLines={1}>
                    <Text className="font-medium">{qClient.top}</Text>{qClient.sub ? <Text className="text-faint">{`  ·  ${qClient.sub}`}</Text> : null}
                  </Text>
                ) : (
                  <Text className="text-sm text-faint flex-1">{full.dashboard.jobs.new.clientPlaceholder}</Text>
                )}
                {qClient ? (
                  <Pressable onPress={() => setQClient(null)} hitSlop={8} className="mr-2 p-1"><X size={14} color="#9CA3AF" /></Pressable>
                ) : null}
                <ChevronDown size={16} color="#9CA3AF" />
              </Pressable>
              <Text className="text-xs font-medium text-muted mb-1">{full.dashboard.jobs.quickQuote.whatLabel}</Text>
              <TextInput
                value={qTitle}
                onChangeText={setQTitle}
                placeholder={full.dashboard.jobs.quickQuote.whatPlaceholder}
                placeholderTextColor="#6B7280"
                className="rounded-xl border border-border bg-card px-3 py-2.5 text-ink mb-3" style={{ fontSize: 14 }} />
              <Text className="text-xs font-medium text-muted mb-1">{full.dashboard.jobs.quickQuote.priceLabel}</Text>
              <View className="relative justify-center mb-3">
                <Text className="absolute left-3 z-10 text-faint">$</Text>
                <TextInput
                  value={formatMoneyInput(qPrice)} onBlur={() => setQPrice(v => padMoney(v))}
                  onChangeText={v => setQPrice(v.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor="#6B7280"
                  className="rounded-xl border border-border bg-card pl-6 pr-3 py-2.5 text-ink" style={{ fontSize: 14 }} />
              </View>
              <Text className="text-xs font-medium text-muted mb-1">{full.dashboard.jobs.quickQuote.notesLabel}</Text>
              <TextInput
                value={qNotes}
                onChangeText={setQNotes}
                placeholder={full.dashboard.jobs.quickQuote.notesPlaceholder}
                placeholderTextColor="#6B7280"
                multiline
                className="rounded-xl border border-border bg-card px-3 py-2.5 text-ink" style={{ fontSize: 14, minHeight: 72, textAlignVertical: 'top' }} />
            </ScrollView>
            {qError ? <Text className="text-xs text-red-600 mt-2 text-center">{qError}</Text> : null}
            <Pressable
              onPress={() => void saveQuick()}
              disabled={!qTitle.trim() || qSaving}
              className={`mt-4 py-3.5 rounded-2xl items-center ${qTitle.trim() && !qSaving ? 'bg-primary active:opacity-90' : 'bg-border'}`}
            >
              <Text className={`text-sm font-semibold ${qTitle.trim() && !qSaving ? 'text-white' : 'text-faint'}`}>{full.dashboard.jobs.quickQuote.save}</Text>
            </Pressable>
          </View>
          {qPickerOpen ? (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' }}>
              <Pressable onPress={() => setQPickerOpen(false)} style={SHEET_BACKDROP} />
              <View
                className="bg-card rounded-3xl pt-3 pb-6 mx-3 overflow-hidden"
                style={[{ height: '80%', marginBottom: insets.bottom + 12, elevation: 24, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } }, sheetSides]}
              >
                <View className="items-center mb-2"><View className="w-10 h-1 bg-border rounded-full" /></View>
                <View className="px-5 mb-3 flex-row items-center justify-between">
                  <Text className="text-base font-semibold text-ink">{full.dashboard.jobs.new.clientLabel}</Text>
                  <Pressable onPress={() => setQPickerOpen(false)} hitSlop={8} className="p-1 -mr-1 active:opacity-60"><X size={22} color="#9CA3AF" /></Pressable>
                </View>
                <View className="px-5 mb-3">
                  <View className="flex-row items-center rounded-xl border border-border bg-card px-3">
                    <Search size={16} color="#9CA3AF" />
                    <TextInput
                      value={clientSearch}
                      onChangeText={setClientSearch}
                      autoFocus
                      placeholder={full.dashboard.jobs.new.clientSearchPlaceholder}
                      placeholderTextColor="#6B7280"
                      className="flex-1 py-2.5 pl-2 text-ink" style={{ fontSize: 14 }} />
                  </View>
                </View>
                <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
                  <Pressable onPress={() => { setQClient(null); setQPickerOpen(false); }} className="flex-row items-center justify-between px-5 py-3.5 active:bg-surface">
                    <Text className={`text-base ${!qClient ? 'text-primary font-semibold' : 'text-muted'}`}>{full.dashboard.jobs.new.clientNone}</Text>
                    {!qClient ? <Check size={16} color="#3B82F6" /> : null}
                  </Pressable>
                  {clientResults.map(cl => {
                    const isSel = cl.id === qClient?.id;
                    return (
                      <Pressable key={cl.id} onPress={() => { setQClient(cl); setQPickerOpen(false); }}
                        className={`flex-row items-center justify-between px-5 py-3.5 active:bg-surface ${isSel ? 'bg-primary/5' : ''}`}>
                        <View className="flex-1">
                          <Text className={`text-base ${isSel ? 'text-primary font-semibold' : 'text-ink'}`} numberOfLines={1}>{cl.top}</Text>
                          {cl.sub ? <Text className="text-xs text-faint mt-0.5" numberOfLines={1}>{cl.sub}</Text> : null}
                        </View>
                        {isSel ? <Check size={16} color="#3B82F6" /> : null}
                      </Pressable>
                    );
                  })}
                  {clientSearch.trim() && clientResults.length === 0 ? (
                    <View className="px-5 py-8 items-center"><Text className="text-sm text-faint">{full.dashboard.jobs.new.clientNoResults}</Text></View>
                  ) : null}
                </ScrollView>
              </View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </RNModal>
    </View>
  );
}
