'use client';

// Price sheet editor (reached from the Facturas header → "Lista de precios").
// Self-contained CRUD over price_sheet_items — the caller just mounts it with a
// supabase client + businessId. Items group by category; each has a price, an
// optional unit (blank = flat price), and optional per-state / per-client
// overrides that autoprice reads via applicableRate().

import { useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { loadCachedThenFresh, writeCacheAndStamp } from '../../lib/swrCache';
import { useDataFingerprint } from '../../lib/dataFingerprint';
import { SkeletonList } from '../../ui/Skeleton';
import { FilteredEmpty } from '../../ui/FilteredEmpty';
import { Plus, X, Trash2, Pencil, Copy, DollarSign, FileText, Search, ArrowUpDown, GripVertical, ChevronDown, Check, Building2, History } from 'lucide-react';
import { SortableList } from '../../ui/SortableList';
import { useLang } from '../../i18n';
import { usePersistedSearch } from '../../lib/usePersistedSearch';
import { fetchAllById } from '../../lib/supabaseFetch';
import { confirm } from '../../ui/confirmBus';
import { usStateName } from '../../lib/usStates';
import {
  type PriceSheetItem,
  type PriceSheetRow,
  type PricingMode,
  rowToPriceSheetItem,
  priceItemLabel,
  groupPriceItemsByCategory,
  priceUnitSuggestions,
  priceCategorySuggestions,
  PRICE_SHEET_SELECT,
  PRICE_SHEET_SELECT_COMMISSION,
} from '../../lib/priceSheet';
import { fetchCommissionEnabled, commissionLabel, type CommissionMode } from '../../lib/commissions';
import { fetchPriceItemHistory, lastPriceChange, describePriceEntry, type PriceItemHistory } from '../../lib/priceHistory';
import { formatDateLong, formatRelativeLong } from '../../lib/format';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseLike = any;

export interface PriceSheetScreenProps {
  supabase: SupabaseLike;
  businessId: string;
  canManage: boolean;
  /** When provided, shows a "Generate sheet" header button (client-facing
   *  price-sheet PDF). Web-only for now. */
  /** Copy this price sheet to the user's other businesses (migration 242).
   *  Hidden when not provided (no other business they administer). */
  onCopyToOthers?: () => void;
  onGenerate?: () => void;
  /** businesses.price_section_order (migration 215) — the user's section order. */
  sectionOrder?: string[] | null;
  /** Persist a new section order. Undefined = reordering unavailable. */
  onSectionOrderChange?: (next: string[]) => Promise<void> | void;
  /** This business mirrors another company's price sheet (auto-sync,
   *  migration 259): show a banner and make the sheet read-only — edits here
   *  would be overwritten. `onStop` (admins) disconnects it. */
  syncedFrom?: { name: string; onStop?: () => void } | null;
}

// 50 states + DC, USPS order — full names come from usStateName(abbr).
const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY',
  'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH',
  'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
];

interface DraftState { state: string; rate: string }
interface Draft {
  id: string | null;
  name: string;
  category: string;
  pricingMode: PricingMode;
  unitLabel: string;
  rate: string;
  stateRates: DraftState[];
  clientRates: Array<{ clientId: string; rate: string }>;
  matchTerms: string;
  isAddon: boolean;
  addonInline: boolean;
  commissionRate: string;
  commissionMode: CommissionMode;
}


/** Price-history entries shown before "Show all". */
const HISTORY_PREVIEW = 5;

const emptyDraft = (): Draft => ({
  id: null, name: '', category: '', pricingMode: 'per_unit', unitLabel: '', rate: '', stateRates: [], clientRates: [], matchTerms: '', isAddon: false, addonInline: false, commissionRate: '', commissionMode: 'per_unit',
});

export function PriceSheetScreen({ supabase, businessId, canManage: canManageProp, onGenerate, onCopyToOthers, sectionOrder, onSectionOrderChange, syncedFrom }: PriceSheetScreenProps) {
  // A mirrored sheet is read-only: the next sync from the source would undo edits.
  const canManage = canManageProp && !syncedFrom;
  const { t: full, locale } = useLang();
  const t = full.dashboard.settings.priceSheet;
  const tc = full.dashboard.commissions;
  // Commission pay (migration 291): the per-item Commission field only exists
  // once the business turns it on.
  const [commissionOn, setCommissionOn] = useState(false);
  useEffect(() => { void fetchCommissionEnabled(supabase, businessId).then(setCommissionOn); }, [supabase, businessId]);
  // A mirrored sheet (syncedFrom) is read-only, but commission is this
  // business's own — sync never touches it — so owners/admins edit just that
  // from the item details.
  const commissionOnlyEdit = commissionOn && canManageProp && !!syncedFrom;
  const [commDraft, setCommDraft] = useState<{ rate: string; mode: CommissionMode }>({ rate: '', mode: 'per_unit' });
  const [savingComm, setSavingComm] = useState(false);
  const saveCommissionOnly = async (item: PriceSheetItem) => {
    setSavingComm(true);
    const r = commDraft.rate.trim();
    const rate = r && Number.isFinite(parseFloat(r)) ? parseFloat(r) : null;
    const { error } = await supabase.from('price_sheet_items')
      .update({ commission_rate: rate, commission_mode: commDraft.mode }).eq('id', item.id);
    setSavingComm(false);
    if (error) return;
    setViewing(v => (v && v.id === item.id ? { ...v, commissionRate: rate, commissionMode: commDraft.mode } : v));
    await load(true);
  };

  const [items, setItems] = useState<PriceSheetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  // Item detail (tap a row): full pricing + price history (migration 258).
  const [viewing, setViewing] = useState<PriceSheetItem | null>(null);
  const [history, setHistory] = useState<PriceItemHistory | null>(null);
  // Price history shows the 5 most recent entries until expanded.
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Client roster for the per-client price picker (names only).
  const [clients, setClients] = useState<Array<{ id: string; name: string }>>([]);
  const [search, setSearch] = usePersistedSearch(businessId ? `search.priceSheet.${businessId}` : null);

  const loadClients = async () => {
    const rows = await fetchAllById<{ id: string; first_name: string | null; last_name: string | null; company: string | null }>(
      (afterId, pageSize) => {
        let q = supabase.from('clients').select('id, first_name, last_name, company')
          .eq('business_id', businessId).order('id', { ascending: true }).limit(pageSize);
        if (afterId) q = q.gt('id', afterId);
        return q;
      },
    );
    setClients(rows.map(c => ({
      id: c.id,
      name: [`${c.first_name ?? ''} ${c.last_name ?? ''}`.trim(), c.company ?? ''].filter(Boolean).join(' · ') || c.id.slice(0, 8),
    })).sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })));
  };

  // Price lists change rarely, so this screen is cache-first: the saved
  // rows paint immediately and the query only re-runs when the
  // data_fingerprint probe says price_sheet_items actually moved
  // (migration 208) — including edits made by a teammate.
  const cacheKey = businessId ? `price_sheet_${businessId}` : null;
  const fingerprint = useDataFingerprint(supabase, businessId, ['price_sheets']);

  const fetchRows = async (): Promise<PriceSheetRow[]> => {
    const q = (cols: string) => supabase.from('price_sheet_items').select(cols)
      .eq('business_id', businessId).order('sort_order').order('name');
    let { data, error } = await q(PRICE_SHEET_SELECT_COMMISSION);
    // Before migration 291 the commission columns don't exist.
    if (error) ({ data } = await q(PRICE_SHEET_SELECT));
    return (data ?? []) as PriceSheetRow[];
  };

  // silent = refetch WITHOUT the spinner, so a post-save reload doesn't swap
  // the list for a loader (which collapses the page height and resets
  // scroll to top). Always re-stamps the cache so the next open is instant.
  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    // Stamp captured before the refetch — see writeCacheAndStamp for why the
    // order matters.
    const stamp = fingerprint ? await fingerprint().catch(() => null) : null;
    const rows = await fetchRows();
    setItems(rows.map(rowToPriceSheetItem));
    if (cacheKey) void writeCacheAndStamp(cacheKey, rows, stamp);
    if (!silent) setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    void loadCachedThenFresh<PriceSheetRow[]>({
      cacheKey,
      fingerprint,
      fetcher: fetchRows,
      cancelled: () => cancelled,
      apply: (rows) => { setItems(rows.map(rowToPriceSheetItem)); setLoading(false); },
    }).catch(() => setLoading(false));
    void loadClients();
    return () => { cancelled = true; };
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [businessId]);

  // Search filter across name, category, and match terms.
  // Pick-or-type dropdowns in the add/edit modal.
  const unitSuggestions = useMemo(() => priceUnitSuggestions(items, locale), [items, locale]);
  const categorySuggestions = useMemo(() => priceCategorySuggestions(items), [items]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(i =>
      i.name.toLowerCase().includes(q) ||
      (i.category ?? '').toLowerCase().includes(q) ||
      i.matchTerms.some(m => m.includes(q)));
  }, [items, search]);

  // Section order comes from the business (migration 215) through the shared
  // helper, so this and the invoice "view prices" sheet can never disagree —
  // they used to, one sorting alphabetically and the other using whatever order
  // the query returned. Uncategorized always sinks last.
  const groups = useMemo(
    () => groupPriceItemsByCategory(visibleItems, sectionOrder).map(g => [g.category || '￿', g.items] as const),
    [visibleItems, sectionOrder],
  );

  // Dragging is only coherent against the FULL list — while a search filters
  // the rows, on-screen positions are not the positions being written.
  const canReorder = canManage && !search.trim();
  const [sectionSheetOpen, setSectionSheetOpen] = useState(false);
  // Brief "Saving order…" while a drag-reorder is written (mobile parity).
  const [savingOrder, setSavingOrder] = useState(false);

  /**
   * Renumber sort_order across every item so the stored order matches the
   * screen. Items are ordered globally, not per section, so a change inside one
   * section still has to be written against the whole flattened list —
   * otherwise sections end up sharing sort_order values and the order goes
   * unstable. Only rows whose number moved are written.
   */
  const persistItemOrder = async (nextGroups: ReadonlyArray<readonly [string, PriceSheetItem[]]>) => {
    const flat = nextGroups.flatMap(([, list]) => list);
    const changed = flat
      .map((it, idx) => ({ id: it.id, sort_order: idx, was: it.sortOrder }))
      .filter(u => u.was !== u.sort_order);
    if (!changed.length) return;
    // Optimistic: the list renders from `items`, so update before the
    // round-trip or the row snaps back after the drop.
    setItems(prev => {
      const rank = new Map(flat.map((it, idx) => [it.id, idx]));
      return [...prev]
        .map(it => (rank.has(it.id) ? { ...it, sortOrder: rank.get(it.id)! } : it))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    });
    setSavingOrder(true);
    // ONE statement for the whole reorder: an upsert of just the moved rows
    // (id + the not-null columns it requires, unchanged). Row-by-row updates
    // were slow, and each one re-ran price auto-sync (migration 259) for every
    // mirrored company. On failure, reload so the screen shows the real order.
    const byId = new Map(flat.map(it => [it.id, it]));
    const { error } = await supabase.from('price_sheet_items').upsert(
      changed.map(u => ({ id: u.id, business_id: businessId, name: byId.get(u.id)!.name, sort_order: u.sort_order })),
      { onConflict: 'id' },
    );
    if (error) await load(true);
    setSavingOrder(false);
  };

  const reorderWithin = (key: string, nextList: PriceSheetItem[]) =>
    persistItemOrder(groups.map(([k, list]) => [k, k === key ? nextList : list] as const));

  /** Named sections in display order — the ungrouped bucket has no name to
   *  drag, so it is excluded and always sinks last. */
  const sectionNames = useMemo(() => groups.map(([k]) => k).filter(k => k !== '￿'), [groups]);

  // Keep the per-state rows alphabetical by state name; blank (unchosen) rows
  // sink to the bottom so a freshly-added row stays put until you pick a state.
  const sortStateRates = (rows: DraftState[]): DraftState[] =>
    [...rows].sort((a, b) => {
      if (!a.state && !b.state) return 0;
      if (!a.state) return 1;
      if (!b.state) return -1;
      return usStateName(a.state, locale).localeCompare(usStateName(b.state, locale));
    });

  const draftFromItem = (i: PriceSheetItem, id: string | null): Draft => ({
    id,
    name: id ? i.name : `${i.name} ${t.copySuffix}`,
    category: i.category ?? '',
    pricingMode: i.pricingMode,
    unitLabel: i.unitLabel ?? '',
    rate: String(i.rate),
    stateRates: sortStateRates(Object.entries(i.stateRates ?? {}).map(([state, rate]) => ({ state, rate: String(rate) }))),
    clientRates: Object.entries(i.clientRates ?? {}).map(([clientId, rate]) => ({ clientId, rate: String(rate) })),
    matchTerms: i.matchTerms.join(', '),
    isAddon: i.isAddon,
    addonInline: i.addonInline,
    commissionRate: i.commissionRate == null ? '' : String(i.commissionRate),
    commissionMode: i.commissionMode,
  });

  const openNew = () => setDraft(emptyDraft());
  // Ignore a slow history response once another item has been opened.
  const viewingIdRef = useRef<string | null>(null);
  const openDetail = (i: PriceSheetItem) => {
    viewingIdRef.current = i.id;
    setViewing(i);
    setCommDraft({ rate: i.commissionRate == null ? '' : String(i.commissionRate), mode: i.commissionMode });
    setHistory(null);
    setHistoryExpanded(false);
    setHistoryOpen(false);
    void fetchPriceItemHistory(supabase, i.id)
      .catch(() => ({ createdAt: null, entries: [] }))
      .then(h => { if (viewingIdRef.current === i.id) setHistory(h); });
  };
  const clientName = (id: string) => clients.find(c => c.id === id)?.name ?? '—';
  const openEdit = (i: PriceSheetItem) => setDraft(draftFromItem(i, i.id));
  // Duplicate → open a NEW draft (id null) prefilled from the item, name "(copy)".
  const duplicate = (i: PriceSheetItem) => setDraft(draftFromItem(i, null));

  const save = async () => {
    if (!draft || !draft.name.trim()) return;
    setSaving(true);
    const stateRates: Record<string, number> = {};
    draft.stateRates.forEach(sr => {
      const st = sr.state.trim().toUpperCase();
      const r = parseFloat(sr.rate);
      if (st && Number.isFinite(r)) stateRates[st] = r;
    });
    const payload = {
      business_id: businessId,
      name: draft.name.trim(),
      category: draft.category.trim() || null,
      pricing_mode: draft.pricingMode,
      unit_label: draft.pricingMode === 'per_unit' ? (draft.unitLabel.trim() || null) : null,
      rate: parseFloat(draft.rate) || 0,
      state_rates: Object.keys(stateRates).length ? stateRates : null,
      client_rates: (() => {
        const cr: Record<string, number> = {};
        draft.clientRates.forEach(({ clientId, rate }) => {
          const r = parseFloat(rate);
          if (clientId && Number.isFinite(r)) cr[clientId] = r;
        });
        return Object.keys(cr).length ? cr : null;
      })(),
      match_terms: draft.matchTerms.trim() || null,
      is_addon: draft.isAddon,
      // Only a flat add-on can be inline; clear it otherwise so a per-unit or
      // non-add-on item never carries a stale inline flag.
      addon_inline: draft.isAddon && draft.pricingMode === 'flat' ? draft.addonInline : false,
      // Only sent when the feature is on (the columns may not exist otherwise).
      ...(commissionOn ? {
        commission_rate: draft.commissionRate.trim() && Number.isFinite(parseFloat(draft.commissionRate)) ? parseFloat(draft.commissionRate) : null,
        commission_mode: draft.commissionMode,
      } : {}),
    };
    if (draft.id) await supabase.from('price_sheet_items').update(payload).eq('id', draft.id);
    else await supabase.from('price_sheet_items').insert({ ...payload, sort_order: items.length });
    setDraft(null);
    setSaving(false);
    await load(true);
  };

  const toggleActive = async (i: PriceSheetItem) => {
    await supabase.from('price_sheet_items').update({ active: !i.active }).eq('id', i.id);
    await load(true);
  };
  const remove = async (i: PriceSheetItem) => {
    if (!(await confirm({ message: t.deleteConfirm, destructive: true }))) return;
    await supabase.from('price_sheet_items').delete().eq('id', i.id);
    await load(true);
  };

  // "Add all states" — append a row for every state not already present, each
  // pre-filled with the base rate so they're editable/meaningful right away.
  const addAllStates = () => {
    if (!draft) return;
    const have = new Set(draft.stateRates.map(sr => sr.state.trim().toUpperCase()).filter(Boolean));
    // Add the state names with BLANK rates so you can fill them in and see at a
    // glance which are done. Blank rows aren't saved until you enter a price.
    const additions = US_STATES.filter(s => !have.has(s)).map(s => ({ state: s, rate: '' }));
    setDraft({ ...draft, stateRates: sortStateRates([...draft.stateRates, ...additions]) });
  };

  /** One price row. Shared by the static list and the sortable one so the two
   *  cannot drift apart visually. `handle` carries dnd-kit's drag props when
   *  reordering is on. */
  const renderPriceRow = (
    i: PriceSheetItem,
    idx: number,
    total: number,
    handle?: { attributes?: HTMLAttributes<HTMLElement>; listeners?: HTMLAttributes<HTMLElement> },
  ) => (
    // The whole row opens the item's details (pricing + history); Edit lives
    // there. Action buttons stop the click so they don't also open it.
    <div key={i.id} onClick={() => openDetail(i)}
      className={`px-4 py-4 flex items-center gap-3 bg-card cursor-pointer hover:bg-surface/60 ${idx < total - 1 ? 'border-b border-border-soft' : ''} ${!i.active ? 'opacity-50' : ''}`}>
      {handle ? (
        <span
          onClick={e => e.stopPropagation()}
          {...(handle.attributes ?? {})}
          {...(handle.listeners ?? {})}
          className="shrink-0 cursor-grab active:cursor-grabbing text-faint hover:text-muted"
          aria-label={t.reorderSections}
        >
          <GripVertical size={15} />
        </span>
      ) : null}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-ink truncate">{i.name}</p>
          {i.isAddon ? <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold">{t.addonBadge}</span> : null}
          {!i.active ? <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-border-soft text-faint">{t.inactiveBadge}</span> : null}
        </div>
        {/* Default price only — per-state and per-client rates are in the details. */}
        <p className="text-xs text-muted mt-1">
          {i.isAddon ? '+' : ''}{priceItemLabel(i, t.flatWord)}
        </p>
        {commissionOn && i.commissionRate != null ? (
          <p className="text-[11px] text-faint mt-0.5">{tc.itemLabel} {commissionLabel(i.commissionRate, i.commissionMode, i.unitLabel, tc.flatWord)}</p>
        ) : null}
      </div>
      {canManage ? (
        <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
          <button type="button" onClick={() => toggleActive(i)} className="px-2 py-1 rounded-lg text-xs font-semibold text-muted hover:bg-border-soft">
            {i.active ? t.deactivate : t.activate}
          </button>
          <button type="button" onClick={() => duplicate(i)} title={t.duplicate} className="p-1.5 rounded-lg text-faint hover:text-primary hover:bg-primary/5"><Copy size={14} /></button>
          <button type="button" onClick={() => remove(i)} className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-500/10"><Trash2 size={14} /></button>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="p-6 lg:p-8 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t.title}</h1>
          <p className="text-sm text-muted mt-0.5">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {canReorder && onSectionOrderChange && sectionNames.length > 1 ? (
            <button
              type="button"
              onClick={() => setSectionSheetOpen(true)}
              title={t.reorderSections}
              className="flex items-center gap-1.5 bg-card border border-border px-3 py-2.5 rounded-xl text-sm font-semibold text-muted hover:bg-surface"
            >
              <ArrowUpDown size={15} />
            </button>
          ) : null}
          {onCopyToOthers && canManage ? (
            <button type="button" onClick={onCopyToOthers}
              className="flex items-center gap-1.5 bg-card border border-border px-4 py-2.5 rounded-xl text-sm font-semibold text-ink hover:bg-surface">
              <Building2 size={16} /> {t.sync.btn}
            </button>
          ) : null}
          {onGenerate ? (
            <button type="button" onClick={onGenerate}
              className="flex items-center gap-1.5 bg-card border border-border px-4 py-2.5 rounded-xl text-sm font-semibold text-ink hover:bg-surface">
              <FileText size={16} /> {t.generateBtn}
            </button>
          ) : null}
          {canManage ? (
            <button type="button" onClick={openNew}
              className="flex items-center gap-1.5 bg-primary px-4 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90">
              <Plus size={16} /> {t.addBtn}
            </button>
          ) : null}
        </div>
      </div>

      {syncedFrom ? (
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-primary/10 border border-primary/30">
          <Building2 size={16} className="text-primary shrink-0 mt-0.5" />
          <p className="flex-1 text-sm text-ink">{t.sync.syncedBanner.replace('{{company}}', syncedFrom.name)}</p>
          {syncedFrom.onStop ? (
            <button type="button" onClick={syncedFrom.onStop} className="shrink-0 text-xs font-semibold text-primary hover:underline">{t.sync.stopSync}</button>
          ) : null}
        </div>
      ) : null}

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t.searchPlaceholder}
          autoCapitalize="none" autoCorrect="off"
          className="w-full rounded-2xl border border-border bg-card pl-10 pr-10 py-2.5 text-sm text-ink shadow-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        {search ? (
          <button type="button" onClick={() => setSearch('')} aria-label="×"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-muted"><X size={16} /></button>
        ) : null}
      </div>

      {savingOrder ? (
        <p className="-mt-2 text-xs text-faint">{t.savingOrder}</p>
      ) : null}

      {loading ? (
        <SkeletonList rows={6} />
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-3"><DollarSign size={20} className="text-primary" /></div>
          <p className="text-sm text-faint max-w-xs">{t.empty}</p>
        </div>
      ) : groups.length === 0 ? (
        // Items exist, so only the search can have emptied the list.
        <FilteredEmpty onClear={() => setSearch('')} title={t.noResults} compact />
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map(([key, list]) => (
            <div key={key}>
              <p className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2">
                {key === '￿' ? t.uncategorized : key}
                <span className="ml-2 font-bold text-primary">{list.length}</span>
              </p>
              <div className="bg-card rounded-2xl border border-border-soft shadow-sm overflow-hidden">
                {canReorder ? (
                  <SortableList
                    items={list}
                    onReorder={next => { void reorderWithin(key, next); }}
                    renderItem={(i, idx, handle) => renderPriceRow(i, idx, list.length, handle)}
                  />
                ) : list.map((i, idx) => renderPriceRow(i, idx, list.length))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Section order. A separate modal rather than dragging headers inline:
          nesting one sortable list inside another is unreliable, and a flat
          list of names is easier to reason about than dragging a whole block
          of prices. */}
      {sectionSheetOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSectionSheetOpen(false)} />
          <div className="relative bg-card rounded-2xl w-full max-w-sm p-5 max-h-[80vh] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between mb-1">
              <h2 className="text-base font-bold text-ink">{t.reorderSections}</h2>
              <button type="button" onClick={() => setSectionSheetOpen(false)} className="p-1 -mr-1 text-muted hover:text-ink">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-faint mb-3">{t.sectionOrderHint}</p>
            <SortableList
              items={sectionNames.map(name => ({ id: name }))}
              onReorder={next => { void onSectionOrderChange?.(next.map(x => x.id)); }}
              renderItem={(row, _idx, handle) => (
                <div key={row.id} className="flex items-center gap-3 px-3 py-2.5 mb-2 rounded-xl border border-border bg-card">
                  <span
                    {...(handle.attributes ?? {})}
                    {...(handle.listeners ?? {})}
                    className="cursor-grab active:cursor-grabbing text-faint hover:text-muted"
                  >
                    <GripVertical size={15} />
                  </span>
                  <span className="text-sm font-medium text-ink truncate">{row.id}</span>
                </div>
              )}
            />
          </div>
        </div>
      ) : null}

      {viewing ? (() => {
        const td = t.detail;
        const rel = full.dashboard.clients.detail.commLog.rel;
        const last = history ? lastPriceChange(history) : null;
        const baseline = history?.entries.find(e => e.kind === 'baseline') ?? null;
        const clientRates = Object.entries(viewing.clientRates ?? {});
        const stateRates = Object.entries(viewing.stateRates ?? {})
          .sort((a, b) => usStateName(a[0], locale).localeCompare(usStateName(b[0], locale)));
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <div className="absolute inset-0 bg-black/40" onClick={() => setViewing(null)} />
            <div className="relative bg-card rounded-2xl w-full max-w-md p-5 max-h-[85vh] overflow-y-auto shadow-xl">
              <div className="flex items-start justify-between gap-3 mb-1">
                <div className="min-w-0">
                  {viewing.category ? <p className="text-[11px] font-semibold text-faint uppercase tracking-wide">{viewing.category}</p> : null}
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-ink">{viewing.name}</h2>
                    {viewing.isAddon ? <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 font-semibold">{t.addonBadge}</span> : null}
                    {!viewing.active ? <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-border-soft text-faint">{t.inactiveBadge}</span> : null}
                  </div>
                </div>
                <button type="button" onClick={() => setViewing(null)} className="p-1.5 -mr-1 rounded-lg hover:bg-border-soft"><X size={18} className="text-faint" /></button>
              </div>

              <p className="text-2xl font-bold text-primary mt-2">{viewing.isAddon ? '+' : ''}{priceItemLabel(viewing, t.flatWord)}</p>
              {commissionOnlyEdit ? (
                <div className="mt-4 rounded-xl border border-border-soft p-3">
                  <label className="block text-sm font-semibold text-ink">{tc.itemLabel}</label>
                  <p className="text-[11px] text-faint mt-0.5 mb-2">{tc.itemHint}</p>
                  <div className="flex flex-wrap gap-2">
                    <div className="flex-1 min-w-[7rem] flex items-center rounded-xl border border-border px-3 focus-within:ring-2 focus-within:ring-primary">
                      <span className="text-faint text-sm">$</span>
                      <input value={commDraft.rate} onChange={e => setCommDraft(d => ({ ...d, rate: e.target.value.replace(/[^0-9.]/g, '') }))}
                        inputMode="decimal" placeholder="0.00" className="w-full py-2 pl-1 text-sm focus:outline-none bg-transparent" />
                    </div>
                    {(['per_unit', 'flat'] as CommissionMode[]).map(m => (
                      <button key={m} type="button" onClick={() => setCommDraft(d => ({ ...d, mode: m }))}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${commDraft.mode === m ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}>
                        {m === 'flat' ? tc.flat : viewing.unitLabel ? tc.perUnit.replace('{{unit}}', viewing.unitLabel) : t.modePerUnit}
                      </button>
                    ))}
                  </div>
                  {(commDraft.rate.trim() ? parseFloat(commDraft.rate) : null) !== viewing.commissionRate || commDraft.mode !== viewing.commissionMode ? (
                    <div className="flex justify-end mt-2">
                      <button type="button" onClick={() => void saveCommissionOnly(viewing)} disabled={savingComm}
                        className="px-4 py-1.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50">{full.common.buttons.save}</button>
                    </div>
                  ) : null}
                </div>
              ) : commissionOn && viewing.commissionRate != null ? (
                <p className="text-xs text-muted mt-1">{tc.itemLabel} {commissionLabel(viewing.commissionRate, viewing.commissionMode, viewing.unitLabel, tc.flatWord)}</p>
              ) : null}
              {history ? (
                <p className="text-xs text-muted mt-1">
                  {last && last.kind === 'updated'
                    ? td.lastChanged.replace('{{date}}', formatDateLong(last.changedAt, locale)).replace('{{ago}}', formatRelativeLong(last.changedAt, rel))
                    : last && last.kind === 'created'
                      ? td.unchangedSinceAdded.replace('{{ago}}', formatRelativeLong(last.changedAt, rel))
                      : baseline
                        ? td.noChangesSinceTracking.replace('{{date}}', formatDateLong(baseline.changedAt, locale))
                        : null}
                </p>
              ) : null}
              {history?.createdAt ? (
                <p className="text-xs text-faint mt-0.5">{td.added.replace('{{date}}', formatDateLong(history.createdAt, locale))}</p>
              ) : null}

              {stateRates.length ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-ink mb-1">{t.stateRatesLabel}</p>
                  {stateRates.map(([st, r]) => (
                    <div key={st} className="flex justify-between text-sm py-1 border-b border-border-soft last:border-0">
                      <span className="text-muted">{usStateName(st, locale)}</span><span className="text-ink font-medium">${r}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {clientRates.length ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-ink mb-1">{t.clientRatesLabel}</p>
                  {clientRates.map(([id, r]) => (
                    <div key={id} className="flex justify-between gap-3 text-sm py-1 border-b border-border-soft last:border-0">
                      <span className="text-muted truncate">{clientName(id)}</span><span className="text-ink font-medium shrink-0">${r}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {viewing.matchTerms.length ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-ink mb-1">{t.matchTermsLabel}</p>
                  <p className="text-sm text-muted">{viewing.matchTerms.join(', ')}</p>
                </div>
              ) : null}

              <div className="mt-5">
                {/* Collapsed until clicked (matches mobile). */}
                <button type="button" onClick={() => setHistoryOpen(o => !o)} aria-expanded={historyOpen}
                  className="flex items-center gap-1.5 text-xs font-semibold text-ink mb-2 hover:opacity-70">
                  <History size={13} /> {td.historyTitle}{history ? ` · ${history.entries.length}` : ''}
                  <ChevronDown size={14} className={`text-faint transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
                </button>
                {!historyOpen ? null : !history ? (
                  <p className="text-xs text-faint">{td.historyLoading}</p>
                ) : (
                  <div className="flex flex-col">
                    {(historyExpanded ? history.entries : history.entries.slice(0, HISTORY_PREVIEW)).map(e => {
                      const lines = describePriceEntry(e, { labels: { flatWord: t.flatWord, none: td.none }, locale, clientName });
                      return (
                        <div key={e.id} className="relative pl-4 pb-3 border-l border-border-soft last:pb-0">
                          <span className={`absolute -left-[4px] top-1.5 w-2 h-2 rounded-full ${e.kind === 'updated' ? 'bg-primary' : 'bg-border'}`} />
                          <p className="text-[11px] text-faint">
                            {formatDateLong(e.changedAt, locale)} · {e.kind === 'updated' ? td.historyChanged : e.kind === 'created' ? td.historyAdded : td.historyBaseline}
                            {e.changedByName ? ` · ${td.by.replace('{{name}}', e.changedByName)}` : ''}
                          </p>
                          {lines.map((l, k) => <p key={k} className="text-sm text-ink">{l}</p>)}
                        </div>
                      );
                    })}
                    {history.entries.length > HISTORY_PREVIEW ? (
                      <button type="button" onClick={() => setHistoryExpanded(x => !x)}
                        className="self-start mt-2 text-xs font-semibold text-primary hover:underline">
                        {historyExpanded ? td.showLess : td.showAll.replace('{{count}}', String(history.entries.length))}
                      </button>
                    ) : null}
                  </div>
                )}
              </div>

              {canManage ? (
                <button type="button" onClick={() => { const it = viewing; setViewing(null); openEdit(it); }}
                  className="mt-5 w-full flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-primary text-white font-semibold hover:opacity-90">
                  <Pencil size={15} /> {td.editBtn}
                </button>
              ) : null}
            </div>
          </div>
        );
      })() : null}

      {/* Add/edit modal. Backdrop click deliberately does NOT close — a
          mis-click mustn't discard an in-progress price edit. Close via the
          X (or Cancel). */}
      {draft ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-card rounded-2xl w-full max-w-md p-5 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <p className="text-lg font-bold text-ink">{t.title}</p>
              <button type="button" onClick={() => setDraft(null)} className="p-1.5 rounded-lg hover:bg-border-soft"><X size={18} className="text-faint" /></button>
            </div>

            <label className="block text-sm font-semibold text-ink mb-1">{t.nameLabel}</label>
            <input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder={t.namePlaceholder}
              className="w-full mb-3 rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />

            <label className="block text-sm font-semibold text-ink mb-1">{t.categoryLabel}</label>
            <div className="mb-3">
              <ComboInput value={draft.category} onChange={v => setDraft({ ...draft, category: v })}
                placeholder={t.categoryPlaceholder} options={categorySuggestions} />
            </div>

            <label className="block text-sm font-semibold text-ink mb-1">{t.modeLabel}</label>
            <div className="flex gap-2 mb-3">
              {(['per_unit', 'flat'] as PricingMode[]).map(m => (
                <button key={m} type="button" onClick={() => setDraft({ ...draft, pricingMode: m })}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors ${draft.pricingMode === m ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}>
                  {m === 'per_unit' ? t.modePerUnit : t.modeFlat}
                </button>
              ))}
            </div>

            {draft.pricingMode === 'per_unit' ? (
              <>
                <label className="block text-sm font-semibold text-ink mb-1">{t.unitLabel}</label>
                <ComboInput value={draft.unitLabel} onChange={v => setDraft({ ...draft, unitLabel: v })}
                  placeholder={t.unitPlaceholder} options={unitSuggestions} />
                <p className="text-[11px] text-faint mt-1 mb-3">{t.unitHint}</p>
              </>
            ) : null}

            <label className="flex items-start gap-2.5 mb-4 cursor-pointer">
              <input type="checkbox" checked={draft.isAddon} onChange={e => setDraft({ ...draft, isAddon: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary" />
              <span>
                <span className="block text-sm font-semibold text-ink">{t.addonLabel}</span>
                <span className="block text-[11px] text-faint">{t.addonHint}</span>
              </span>
            </label>

            {/* Flat add-ons only: own line (default) vs folded into the job's line. */}
            {draft.isAddon && draft.pricingMode === 'flat' ? (
              <label className="flex items-start gap-2.5 mb-4 ml-6 -mt-2 cursor-pointer rounded-xl border border-border bg-surface/50 p-3">
                <input type="checkbox" checked={draft.addonInline} onChange={e => setDraft({ ...draft, addonInline: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary" />
                <span>
                  <span className="block text-sm font-semibold text-ink">{t.addonInlineLabel}</span>
                  <span className="block text-[11px] text-faint">{t.addonInlineHint}</span>
                </span>
              </label>
            ) : null}

            <label className="block text-sm font-semibold text-ink mb-1">{t.rateLabel}</label>
            <div className="mb-4 flex items-center rounded-xl border border-border px-3 focus-within:ring-2 focus-within:ring-primary">
              <span className="text-faint text-sm">$</span>
              <input value={draft.rate} onChange={e => setDraft({ ...draft, rate: e.target.value.replace(/[^0-9.]/g, '') })} inputMode="decimal" placeholder="0.00"
                className="w-full py-2 pl-1 text-sm focus:outline-none" />
            </div>

            {/* Commission pay — per unit (× qty) or flat, independent of the price mode. */}
            {commissionOn ? (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-ink">{tc.itemLabel}</label>
                <p className="text-[11px] text-faint mt-0.5 mb-2">{tc.itemHint}</p>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center rounded-xl border border-border px-3 focus-within:ring-2 focus-within:ring-primary">
                    <span className="text-faint text-sm">$</span>
                    <input value={draft.commissionRate} onChange={e => setDraft({ ...draft, commissionRate: e.target.value.replace(/[^0-9.]/g, '') })}
                      inputMode="decimal" placeholder="0.00" className="w-full py-2 pl-1 text-sm focus:outline-none" />
                  </div>
                  {(['per_unit', 'flat'] as CommissionMode[]).map(m => (
                    <button key={m} type="button" onClick={() => setDraft({ ...draft, commissionMode: m })}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${draft.commissionMode === m ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted hover:bg-surface'}`}>
                      {m === 'flat' ? tc.flat : draft.unitLabel.trim() ? tc.perUnit.replace('{{unit}}', draft.unitLabel.trim()) : t.modePerUnit}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Per-CLIENT price overrides — the picked client always pays this
                rate for the item (beats state pricing). */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-ink">{t.clientRatesLabel}</label>
              <p className="text-[11px] text-faint mt-0.5 mb-2">{t.clientRatesHint}</p>
              {draft.clientRates.map((cr, idx) => (
                // relative: the client dropdown spans this whole row, not just the name box.
                <div key={idx} className="relative flex items-center gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <ClientPicker value={cr.clientId} placeholder={t.clientPickPlaceholder}
                      options={clients.filter(c => c.id === cr.clientId || !draft.clientRates.some(x => x.clientId === c.id))}
                      onChange={id => setDraft({ ...draft, clientRates: draft.clientRates.map((x, j) => j === idx ? { ...x, clientId: id } : x) })} />
                  </div>
                  <div className="w-32 flex items-center rounded-xl border border-border px-3 focus-within:ring-2 focus-within:ring-primary">
                    <span className="text-faint text-sm">$</span>
                    <input value={cr.rate}
                      onChange={e => setDraft({ ...draft, clientRates: draft.clientRates.map((x, j) => j === idx ? { ...x, rate: e.target.value.replace(/[^0-9.]/g, '') } : x) })}
                      inputMode="decimal" placeholder={String(draft.rate || '0.00')} className="w-full py-2 pl-1 text-sm focus:outline-none" />
                  </div>
                  <button type="button"
                    onClick={() => setDraft({ ...draft, clientRates: draft.clientRates.filter((_, j) => j !== idx) })}
                    className="p-1.5 rounded-lg text-faint hover:text-red-500"><X size={14} /></button>
                </div>
              ))}
              <button type="button"
                onClick={() => setDraft({ ...draft, clientRates: [...draft.clientRates, { clientId: '', rate: '' }] })}
                className="text-xs font-semibold text-primary hover:bg-primary/5 px-2 py-1 rounded-lg">
                {t.addClientRate}
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-ink mb-1">{t.matchTermsLabel}</label>
              <p className="text-[11px] text-faint mb-1.5">{t.matchTermsHint}</p>
              <textarea value={draft.matchTerms} onChange={e => setDraft({ ...draft, matchTerms: e.target.value })} placeholder={t.matchTermsPlaceholder} rows={2}
                className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-semibold text-ink">{t.stateRatesLabel}</label>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={addAllStates} className="text-xs font-semibold text-primary hover:underline">{t.addAllStates}</button>
                  <button type="button" onClick={() => setDraft({ ...draft, stateRates: [...draft.stateRates, { state: '', rate: '' }] })}
                    className="text-xs font-semibold text-primary hover:underline">+ {t.addStateRate}</button>
                </div>
              </div>
              <p className="text-[11px] text-faint mb-2">{t.stateRatesHint}</p>
              {draft.stateRates.map((sr, i) => (
                <div key={i} className="flex items-center gap-2 mb-2">
                  <select value={sr.state} onChange={e => { const next = [...draft.stateRates]; next[i] = { ...sr, state: e.target.value }; setDraft({ ...draft, stateRates: sortStateRates(next) }); }}
                    className="w-40 rounded-xl border border-border px-2 py-2 text-sm bg-card focus:outline-none focus:ring-2 focus:ring-primary">
                    <option value="">{t.selectStatePlaceholder}</option>
                    {US_STATES.map(s => <option key={s} value={s}>{usStateName(s, locale)}</option>)}
                  </select>
                  <div className="flex-1 flex items-center rounded-xl border border-border px-3 focus-within:ring-2 focus-within:ring-primary">
                    <span className="text-faint text-sm">$</span>
                    <input value={sr.rate} onChange={e => { const next = [...draft.stateRates]; next[i] = { ...sr, rate: e.target.value.replace(/[^0-9.]/g, '') }; setDraft({ ...draft, stateRates: next }); }}
                      inputMode="decimal" placeholder="0.00" className="w-full py-2 pl-1 text-sm focus:outline-none" />
                  </div>
                  <button type="button" onClick={() => setDraft({ ...draft, stateRates: draft.stateRates.filter((_, j) => j !== i) })} className="p-1.5 rounded-lg text-faint hover:text-red-500"><X size={14} /></button>
                </div>
              ))}
            </div>

            <button type="button" onClick={save} disabled={saving || !draft.name.trim()}
              className="w-full py-3 rounded-2xl bg-primary text-white font-semibold hover:opacity-90 disabled:opacity-50">{t.saveBtn}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// Searchable client picker: shows the picked client's name; typing filters the
// list (name or company). Unlike ComboInput the value is an id, so free text
// is never kept — leaving the box restores the picked name.
function ClientPicker({ value, onChange, placeholder, options }: {
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  options: Array<{ id: string; name: string }>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const selectedName = options.find(o => o.id === value)?.name ?? '';
  const q = query.trim().toLowerCase();
  const shown = q ? options.filter(o => o.name.toLowerCase().includes(q)) : options;

  const pick = (id: string) => { onChange(id); setOpen(false); setQuery(''); setActive(-1); };

  // No `relative` on the root: the list positions against the caller's row so
  // it can be wider than the input. The inner div only anchors the icon.
  return (
    <div>
      <div className="relative">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
      <input
        value={open ? query : selectedName}
        placeholder={open && selectedName ? selectedName : placeholder}
        onChange={e => { setQuery(e.target.value); setOpen(true); setActive(e.target.value.trim() ? 0 : -1); }}
        onFocus={() => { setQuery(''); setOpen(true); }}
        // Delay so a click on an option lands before the list unmounts.
        onBlur={() => setTimeout(() => { setOpen(false); setQuery(''); }, 120)}
        onKeyDown={e => {
          if (!open) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(shown.length - 1, a + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(0, a - 1)); }
          else if (e.key === 'Enter' && shown[active]) { e.preventDefault(); pick(shown[active].id); }
          else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
        }}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        className="w-full rounded-xl border border-border bg-card pl-8 pr-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
      />
      </div>
      {open ? (
        <ul role="listbox" className="absolute z-20 left-0 right-0 top-full mt-1 max-h-72 overflow-y-auto rounded-xl border border-border bg-card py-1 shadow-lg">
          {shown.length === 0 ? <li className="px-3 py-2 text-sm text-faint">—</li> : null}
          {shown.map((o, i) => (
            <li key={o.id} role="option" aria-selected={o.id === value}>
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={e => { e.preventDefault(); pick(o.id); }}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${i === active ? 'bg-surface' : ''} ${o.id === value ? 'font-semibold text-primary' : 'text-ink'}`}
              >
                <span className="truncate">{o.name}</span>
                {o.id === value ? <Check size={14} className="shrink-0" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

// Pick-or-type field: a text input with a dropdown of known values. Focusing
// (or the chevron) lists every option with the current one checked; typing
// filters. Anything typed is kept as-is — the list only speeds entry up.
// Replaces a <datalist>, which Safari barely renders and can't show "all".
function ComboInput({ value, onChange, placeholder, options }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  options: string[];
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const q = value.trim().toLowerCase();
  const shown = !q || !typed ? options : options.filter(o => o.toLowerCase().includes(q));
  const visible = open && shown.length > 0;

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        onChange={e => { onChange(e.target.value); setTyped(true); setOpen(true); setActive(-1); }}
        onFocus={() => { setTyped(false); setOpen(true); }}
        // Delay so a click on an option lands before the list unmounts.
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={e => {
          if (!visible) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(shown.length - 1, a + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(0, a - 1)); }
          else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(shown[active]); }
          else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); }
        }}
        role="combobox"
        aria-expanded={visible}
        aria-autocomplete="list"
        className="w-full rounded-xl border border-border bg-card px-3 py-2 pr-9 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
      />
      {options.length > 0 ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Mostrar opciones"
          onMouseDown={e => {
            // Keep focus in the input; toggle the list.
            e.preventDefault();
            if (visible) setOpen(false);
            else { setTyped(false); setOpen(true); inputRef.current?.focus(); }
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-faint hover:text-ink"
        >
          <ChevronDown size={16} />
        </button>
      ) : null}
      {visible ? (
        <ul role="listbox" className="absolute z-10 mt-1 w-full max-h-52 overflow-y-auto rounded-xl border border-border bg-card py-1 shadow-lg">
          {shown.map((o, i) => {
            const selected = o.toLowerCase() === q;
            return (
              <li key={o} role="option" aria-selected={selected}>
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={e => { e.preventDefault(); pick(o); }}
                  onMouseEnter={() => setActive(i)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${i === active ? 'bg-surface' : ''} ${selected ? 'font-semibold text-primary' : 'text-ink'}`}
                >
                  <span className="truncate">{o}</span>
                  {selected ? <Check size={14} className="shrink-0" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
