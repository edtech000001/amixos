import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDataChanged } from '@/lib/dataChanged';
import { usePullRefresh } from '@amixos/shared/ui/usePullRefresh';
import { Alert, InteractionManager, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createSupabaseClient } from '@/lib/supabase';
import { useSwr } from '@amixos/shared/lib/swrCache';
import { useApp } from '@/lib/AppContext';
import { can } from '@amixos/shared/lib/permissions';
import {
  ClientsListScreen,
  type ClientListItem,
  type ClientsFiltersChange,
} from '@amixos/shared/screens/dashboard/ClientsListScreen';
import { useLang } from '@/lib/i18n/LangProvider';
import { LocationSwitcher } from '@/components/LocationSwitcher';
import { localizeTemplates } from '@amixos/shared/lib/fieldTemplates';
import { triggerGoogleSyncOrThrow, googleSyncErrorMessage } from '@amixos/shared/lib/googleSync';
import { useGoogleSyncBanner } from '@amixos/shared/lib/googleSyncBanner';
import {
  fetchClientsPage,
  fetchAllClientsMatching,
  fetchClientCount,
  clientGroupNeedsAll,
  resolveClientSearch,
  type ClientsCursor,
  clientSortIsAlpha,
  type ClientsQueryParams,
} from '@amixos/shared/lib/clientsQuery';
import { usePersistedSearch } from '@amixos/shared/lib/usePersistedSearch';
import { logAudit } from '@amixos/shared/lib/audit';
import { fetchClientLocations, clientIdsAtLocation, clientsWithAnyLocation, type ClientLocation } from '@amixos/shared/lib/locations';
import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { useMoreBack } from '@/lib/useMoreBack';
import { useSectionBase } from '@/lib/sectionNav';
import { SplitEmpty, SplitView, useSplitOpenRequest, useSplitView, whenLeaveAllowed } from '@/components/SplitView';
import { ClientForm } from './nuevo';
import { ClientDetail } from './[id]';
import { Users } from 'lucide-react-native';

interface EmbeddedContact { name: string; role: string | null; is_primary: boolean | null }
interface Client {
  id: string;
  first_name: string;
  last_name: string;
  company: string | null;
  phone_cell: string | null;
  phone_office: string | null;
  email: string | null;
  email_office: string | null;
  email_home: string | null;
  city: string | null;
  state: string | null;
  custom_fields: Record<string, string> | null;
  // Activity stats (migration 252).
  balance_due?: number | null;
  lifetime_billed?: number | null;
  last_invoice_date?: string | null;
  created_at?: string | null;
  client_contacts?: EmbeddedContact[];
}

// Full page includes contact people (searched + shown under a matched row); a
// page is ≤50 rows so the nested join is cheap. The load-all path (group-by)
// isn't a search, so it skips contacts to stay light at scale.
/** The query a list view runs: search + sort/filters (+ an A–Z jump). */
type ClientsBase = { businessId: string; search: string; startAtLetter?: string | null }
  & Pick<ClientsQueryParams, 'sortBy' | 'sortDesc' | 'quick' | 'dateField' | 'dateFrom' | 'dateTo'>;

const CLIENT_PAGE_SELECT = '*, client_contacts(name, role, is_primary)';
const CLIENT_GROUP_SELECT = '*';

function fmtPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (digits.length === 11 && digits[0] === '1')
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  return raw;
}

export default function ClientesTab() {
  // ← back to Más when opened from there (hidden when pinned to the dock).
  const moreBack = useMoreBack('clientes');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Section links stay in whichever stack this screen is in (its tab, or
  // the Más stack when opened from the Más menu) — lib/sectionNav.
  const sectionBase = useSectionBase('clientes');
  const supabase = createSupabaseClient();
  const { business, activeLocationId, currentRole } = useApp();
  const [clientLocations, setClientLocations] = useState<ClientLocation[]>([]);
  const syncBanner = useGoogleSyncBanner();
  const { t: full, locale } = useLang();
  const t = full.dashboard.clients;

  const [rawClients, setRawClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = usePersistedSearch(business ? `search.clients.${business.id}` : null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [templates, setTemplates] = useState<{ field_key: string; field_label: string }[]>([]);

  // ── Server-side pagination + search + count ─────────────────────────────────
  const [serverTotal, setServerTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // A failed fetch used to be swallowed (`catch {}`), so a broken query
  // looked like "no results". The list shows a retry strip instead.
  const [loadError, setLoadError] = useState(false);
  const loadSeqRef = useRef(0);
  const cursorRef = useRef<ClientsCursor | null>(null);
  const paramsRef = useRef<ClientsBase | null>(null);
  const loadAllRef = useRef(false);
  // A letter jump replaces the first page with one starting elsewhere, so the
  // view is no longer the default that SWR caches. Without this, the cached
  // first page is restored on the next focus/revalidate and the jump silently
  // undoes itself.
  const [jumpLetter, setJumpLetter] = useState<string | null>(null);

  // ── SWR default view (no search, name grouping): instant from cache ───────
  const [filters, setFilters] = useState<ClientsFiltersChange | null>(null);
  const isDefaultFilters = (f: ClientsFiltersChange) => !f.search && !clientGroupNeedsAll(f.groupBy)
    && !f.quick.length && !f.dateFrom && !f.dateTo && clientSortIsAlpha(f.sortBy, f.sortDesc);
  const defaultActive = !!business && !!filters && isDefaultFilters(filters) && !jumpLetter;

  // Branch scoping: clients restricted to OTHER branches are hidden (small set).
  const excludeIds = useMemo(() => {
    if (!activeLocationId) return [] as string[];
    const atBranch = clientIdsAtLocation(clientLocations, activeLocationId);
    const withAny = clientsWithAnyLocation(clientLocations);
    return Array.from(withAny).filter(id => !atBranch.has(id));
  }, [clientLocations, activeLocationId]);
  const excludeIdsRef = useRef<string[]>([]);
  useEffect(() => { excludeIdsRef.current = excludeIds; }, [excludeIds]);
  // Compare the exclusion set BY VALUE. loadMeta() refetches client locations on
  // every focus and hands back a fresh array, which gave `excludeIds` a new
  // identity each time and re-ran the query below — so every focus fired two
  // identical queries (this effect plus the focus effect's reRun), doubling the
  // requests and the exposure to a stalled one.
  const excludeKey = excludeIds.join(',');

  // Field templates + branch links. Runs on focus, so: at most once a minute
  // per business/language, and an unchanged result keeps the SAME array —
  // a fresh-but-equal one re-rendered the whole client list (~100ms in dev)
  // on every dock switch.
  const metaLoadedRef = useRef<{ key: string; at: number } | null>(null);
  const loadMeta = async () => {
    if (!business) return;
    const metaKey = `${business.id}:${locale}`;
    const last = metaLoadedRef.current;
    if (last && last.key === metaKey && Date.now() - last.at < 60_000) return;
    metaLoadedRef.current = { key: metaKey, at: Date.now() };
    const same = <T,>(prev: T, next: T): T => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
    try {
      const tplRes = await supabase
        .from('client_field_templates')
        .select('field_key, field_label, field_label_es, field_label_en')
        .eq('business_id', business.id)
        .order('sort_order');
      const next = localizeTemplates((tplRes.data as { field_key: string; field_label: string }[] | null) ?? [], locale);
      setTemplates(prev => same(prev, next));
    } catch { setLoadError(true); metaLoadedRef.current = null; }
    void fetchClientLocations(supabase, business.id)
      .then(next => setClientLocations(prev => same(prev, next)))
      .catch(() => {});
  };

  // The in-flight query's canceller. A new query (another keystroke, a regroup)
  // aborts the old one, so on weak signal the stale search stops competing for
  // bandwidth with the one the user is now waiting on.
  const abortRef = useRef<AbortController | null>(null);

  const runQuery = async (
    base: ClientsBase,
    loadAll = false,
  ) => {
    const seq = ++loadSeqRef.current;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    // Searches give up after 8s (vs the 20s global request timeout) and show
    // the retry strip — a search that hangs reads as a frozen screen.
    const searching = !!base.search.trim();
    const timer = searching ? setTimeout(() => ctrl.abort(), 8_000) : null;
    paramsRef.current = base;
    loadAllRef.current = loadAll;
    setLoading(true);
    setLoadError(false);
    cursorRef.current = null;
    setHasMore(false);
    const params = { ...base, excludeIds: excludeIdsRef.current, signal: ctrl.signal };
    if (loadAll) {
      // Group-by needs every matching row. Online action (not cached).
      try {
        const rows = await fetchAllClientsMatching<Client>(supabase, CLIENT_GROUP_SELECT, params);
        const total = await fetchClientCount(supabase, params);
        if (seq !== loadSeqRef.current) return;
        setRawClients(rows);
        setServerTotal(total);
      } catch { if (seq === loadSeqRef.current) setLoadError(true); }
      finally { if (timer) clearTimeout(timer); if (seq === loadSeqRef.current) setLoading(false); }
      return;
    }
    try {
      // Contact matches resolved ONCE and shared — page and count each used to
      // run their own lookup first, adding a round trip before either started.
      const searchOr = await resolveClientSearch(supabase, base.businessId, base.search, ctrl.signal);
      const [page, total] = await Promise.all([
        fetchClientsPage<Client>(supabase, CLIENT_PAGE_SELECT, { ...params, searchOr, pageSize: 50 }),
        fetchClientCount(supabase, { ...params, searchOr }),
      ]);
      if (seq !== loadSeqRef.current) return;
      setRawClients(page.clients);
      cursorRef.current = page.nextCursor;
      setHasMore(!!page.nextCursor);
      setServerTotal(total);
    } catch {
      // A superseded query's abort isn't an error — only the latest one counts.
      if (seq === loadSeqRef.current) setLoadError(true);
    }
    finally { if (timer) clearTimeout(timer); if (seq === loadSeqRef.current) setLoading(false); }
  };

  // Default view rides the SWR cache: renders the last snapshot instantly and
  // revalidates in the background (filtered/grouped views fetch live above).
  type ClientsPayload = { clients: Client[]; nextCursor: ClientsCursor | null; total: number };
  const swrKey = defaultActive ? `clients_list_v2_${business.id}_${activeLocationId ?? 'all'}` : null;
  const swr = useSwr<ClientsPayload>(
    swrKey,
    async () => {
      const params = { businessId: business!.id, search: '', excludeIds: excludeIdsRef.current };
      const [page, total] = await Promise.all([
        fetchClientsPage<Client>(supabase, CLIENT_PAGE_SELECT, { ...params, pageSize: 50 }),
        fetchClientCount(supabase, params),
      ]);
      return { clients: page.clients, nextCursor: page.nextCursor, total };
    },
    {
      cacheKey: swrKey,
      resetKey: `${business?.id ?? ''}_${activeLocationId ?? 'all'}`,
      focusThrottleMs: 3_000,
      cacheTrim: (d) => ({ ...d, clients: d.clients.slice(0, 50), nextCursor: null }),
    },
  );
  useEffect(() => {
    if (!swrKey || !swr.data || !business) return;
    ++loadSeqRef.current;
    paramsRef.current = { businessId: business.id, search: '' };
    loadAllRef.current = false;
    setRawClients(swr.data.clients);
    cursorRef.current = swr.data.nextCursor;
    setHasMore(!!swr.data.nextCursor);
    setServerTotal(swr.data.total);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swr.data, swrKey]);

  const loadMore = async (pageSize = 50) => {
    if (loadingMore || !paramsRef.current || loadAllRef.current || !cursorRef.current) return;
    const seq = loadSeqRef.current;
    setLoadingMore(true);
    try {
      const page = await fetchClientsPage<Client>(supabase, CLIENT_PAGE_SELECT, { ...paramsRef.current, excludeIds: excludeIdsRef.current, cursor: cursorRef.current, pageSize });
      if (seq !== loadSeqRef.current) return;
      setRawClients(prev => [...prev, ...page.clients]);
      cursorRef.current = page.nextCursor;
      setHasMore(!!page.nextCursor);
    } catch { setLoadError(true); }
    finally { setLoadingMore(false); }
  };

  // A–Z scrubber smoothness: it jumps instantly to letters already loaded, but
  // only the first 50 clients arrive up front, so dragging across the rest of
  // the alphabet fired a server request per letter and the list lagged behind
  // the finger. A business with up to ~1,000 clients is a small payload, so
  // fetch the remainder in ONE background request once the first page is up —
  // after that every letter is local. Bigger books keep page-at-a-time.
  const PREFETCH_ALL_MAX = 1000;
  useEffect(() => {
    if (loading || loadingMore || !hasMore || serverTotal > PREFETCH_ALL_MAX) return;
    if (!paramsRef.current || paramsRef.current.search) return; // default A–Z view only
    void loadMore(PREFETCH_ALL_MAX);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, loadingMore, hasMore, serverTotal]);

  const lastFilteredLoadRef = useRef<{ at: number; loc: string | null } | null>(null);
  // Returns the load's promise so pull-to-refresh can spin until it settles.
  const reRun = (): Promise<unknown> => {
    if (defaultActive) return swr.refresh({ force: true });
    lastFilteredLoadRef.current = { at: Date.now(), loc: activeLocationId ?? null };
    return paramsRef.current ? runQuery(paramsRef.current, loadAllRef.current) : Promise.resolve();
  };
  const pull = usePullRefresh(reRun);
  // Re-run when the branch scope changes (locations load, or branch switch).
  // Keyed on the joined ids, not the array, so a same-contents refetch is a no-op.
  useEffect(() => {
    if (paramsRef.current) void runQuery(paramsRef.current, loadAllRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [excludeKey]);

  const handleFiltersChange = (f: ClientsFiltersChange) => {
    if (!business) return;
    setFilters(f);
    setJumpLetter(null); // searching or regrouping starts from the top again
    if (isDefaultFilters(f)) {
      // SWR owns the default view; drop a search still in flight so it can't
      // land late over the full list.
      abortRef.current?.abort();
      ++loadSeqRef.current;
      return;
    }
    void runQuery({
      businessId: business.id, search: f.search,
      sortBy: f.sortBy, sortDesc: f.sortDesc, quick: f.quick, dateField: f.dateField, dateFrom: f.dateFrom, dateTo: f.dateTo,
    }, clientGroupNeedsAll(f.groupBy));
  };

  // Refresh templates/locations + the current query on focus so edits / new
  // clients / deletes from sub-pages show up. Keyed on business + locale.
  // Revalidate on focus — AFTER the tab has painted (InteractionManager), so a
  // dock switch never waits on it. The default view is SWR-throttled (15s);
  // a filtered view used to re-run its full query (skeleton flash) on EVERY
  // switch — now it's skipped when this view loaded <15s ago for the same
  // branch. Changing a filter / pull-to-refresh still load immediately.
  useFocusEffect(
    useCallback(() => {
      const task = InteractionManager.runAfterInteractions(() => {
        void loadMeta();
        if (defaultActive) { swr.refresh(); return; } // throttled, never blanks
        const last = lastFilteredLoadRef.current;
        if (last && last.loc === (activeLocationId ?? null) && Date.now() - last.at < 15_000) return;
        reRun();
      });
      return () => task.cancel();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [business, locale, activeLocationId, defaultActive]),
  );

  const items: ClientListItem[] = useMemo(
    () =>
      rawClients.map(c => ({
        id: c.id,
        firstName: c.first_name,
        lastName: c.last_name,
        company: c.company,
        phoneDisplay: c.phone_cell ? fmtPhone(c.phone_cell) : null,
        emailDisplay: c.email_office ?? c.email,
        city: c.city,
        state: c.state,
        contacts: (c.client_contacts ?? [])
          .slice()
          .sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0))
          .map(ct => ({ name: ct.name, role: ct.role })),
        customFields: c.custom_fields,
        balanceDue: c.balance_due,
        lifetimeBilled: c.lifetime_billed,
        lastInvoiceDate: c.last_invoice_date,
        createdAt: c.created_at,
      })),
    [rawClients],
  );

  // In server mode the loaded rows ARE the matching set, so select-all /
  // bulk-delete operate on exactly what's loaded (visible).
  const filteredIds = useMemo(() => new Set(items.map(c => c.id)), [items]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredIds.size) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredIds));
  };

  // Wide screens (iPad, iPhone Duo unfolded): detail opens beside the list.
  const { split, listWidth } = useSplitView();
  const [openId, setOpenId] = useState<string | null>(null);
  // Edit form shown in the right pane instead of the detail (list stays put).
  const [editing, setEditing] = useState(false);
  // Row taps go through the pane form's unsaved-changes guard.
  const openInPane = (id: string) => whenLeaveAllowed(() => { setEditing(false); setOpenId(id); });
  const openDetail = (id: string) => {
    if (split) openInPane(id);
    else router.push(`${sectionBase}/${id}` as never);
  };
  // Back from the edit / new form → reopen that client beside the list.
  useSplitOpenRequest('clientes', useCallback((id: string) => { setOpenId(id); reRun(); }, [reRun]));
  const openAdd = () => router.push(`${sectionBase}/nuevo` as never);
  const openEdit = (id: string) =>
    router.push(`${sectionBase}/nuevo?edit=${id}` as never);

  const remove = (id: string) => {
    if (!can.deleteClient(currentRole)) return;
    Alert.alert('Eliminar cliente', t.confirmDeleteSingle, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          const apiBaseUrl = getApiBaseUrl();
          const jwt = await getJwt();
          if (apiBaseUrl && jwt) {
            try {
              await triggerGoogleSyncOrThrow('delete', id, { apiBaseUrl, jwt });
            } catch (e) {
              syncBanner.reportError(googleSyncErrorMessage(e, 'No se pudo eliminar el contacto de Google Contacts.'));
            }
          }
          const deleted = rawClients.find(c => c.id === id);
          await supabase.from('clients').delete().eq('id', id);
          if (business) {
            void logAudit(supabase, business.id, 'client.deleted', 'client', id, {
              name: deleted ? `${deleted.first_name} ${deleted.last_name}`.trim() : undefined,
            });
          }
          setRawClients(prev => prev.filter(c => c.id !== id));
          if (openId === id) setOpenId(null);
          setSelectedIds(prev => {
            const n = new Set(prev);
            n.delete(id);
            return n;
          });
        },
      },
    ]);
  };

  const bulkDelete = () => {
    if (!can.deleteClient(currentRole)) return;
    if (selectedIds.size === 0) return;
    Alert.alert(
      'Eliminar clientes',
      t.confirmDeleteBulk.replace('{{count}}', String(selectedIds.size)),
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setBulkDeleting(true);
            const ids = Array.from(selectedIds);
            let orphans: { businessId: string; resourceName: string }[] = [];
            if (business?.id) {
              const { data: syncedRows } = await supabase
                .from('clients')
                .select('google_resource_name')
                .in('id', ids)
                .not('google_resource_name', 'is', null);
              orphans = ((syncedRows ?? []) as { google_resource_name: string | null }[])
                .map(r => r.google_resource_name)
                .filter((rn): rn is string => !!rn)
                .map(rn => ({ businessId: business.id, resourceName: rn }));
            }
            for (let i = 0; i < ids.length; i += 50) {
              await supabase.from('clients').delete().in('id', ids.slice(i, i + 50));
            }
            if (business) {
              void logAudit(supabase, business.id, 'client.deleted', 'client', null, { count: ids.length });
            }
            setRawClients(prev => prev.filter(c => !selectedIds.has(c.id)));
            setSelectedIds(new Set());
            setBulkDeleting(false);
            if (orphans.length > 0) {
              syncBanner.runDeleteBatch(orphans);
            }
          },
        },
      ],
    );
  };

  const listScreen = (
      <ClientsListScreen
        activeId={split ? openId : null}
        addInHeader={split}
        refreshControl={pull.control}
        onBack={moreBack}
        onJumpToLetter={letter => {
          const base = paramsRef.current ?? (business ? { businessId: business.id, search: '' } : null);
          if (!base) return;
          setJumpLetter(letter);
          // Same search, new starting point. loadAll stays false: a jump only
          // makes sense in the paged alphabetical mode.
          void runQuery({ ...base, startAtLetter: letter }, false);
        }}
        loading={loading}
        clients={items}
        customFieldTemplates={templates}
        search={search}
        onSearchChange={(text) => {
          setSearch(text);
          setSelectedIds(new Set());
        }}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleSelectAll={toggleSelectAll}
        onClientPress={openDetail}
        onEditPress={can.editClient(currentRole) ? openEdit : undefined}
        onDeletePress={can.deleteClient(currentRole) ? remove : undefined}
        onNewClientPress={can.createClient(currentRole) ? openAdd : undefined}
        onBulkDeletePress={can.deleteClient(currentRole) ? bulkDelete : undefined}
        onClearSelection={() => setSelectedIds(new Set())}
        bulkDeleting={bulkDeleting}
        businessId={business?.id}
        serverMode
        loadError={loadError}
        onRetryLoad={reRun}
        serverTotal={serverTotal}
        hasMore={hasMore}
        loadingMore={loadingMore}
        onLoadMore={() => void loadMore()}
        onFiltersChange={handleFiltersChange}
      />
  );

  // Ami saved something (its chat is a modal, so focus reloads don't fire).
  useDataChanged(() => reRun());

  return (
    <View className="flex-1 bg-surface" style={{ paddingTop: insets.top }}>
      <LocationSwitcher />
      {split ? (
        <SplitView
          listWidth={listWidth}
          list={listScreen}
          detail={openId
            // key: a fresh detail per client (its state is per-client).
            ? editing
              ? <ClientForm key={`edit-${openId}`} embeddedEditId={openId} onDone={() => { setEditing(false); reRun(); }} />
              : <ClientDetail key={openId} embeddedId={openId} onEdit={() => setEditing(true)} onChanged={reRun} onClose={() => { setOpenId(null); reRun(); }} />
            : <SplitEmpty icon={Users} text={t.splitEmpty} />}
        />
      ) : listScreen}
    </View>
  );
}
