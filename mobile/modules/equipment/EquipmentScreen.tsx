// Equipment module — mobile. Counterpart to web/src/modules/equipment.
// Lists every piece of equipment in the business, lets the user
// add/edit/delete, attach photos (camera or library), and assign to
// an active employee.

import { ViewerPhoto } from '@/components/ViewerPhoto';
import { ZoomableView } from '@/components/ZoomableView';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { healThumb } from '@/lib/photoThumbs';
import { thumbPath, thumbUrl, withThumbPaths } from '@amixos/shared/lib/photoThumbs';
import { SkeletonImage } from '@/components/SkeletonImage';
import { useRefreshOnRefocus } from '@/lib/useRefreshOnRefocus';
import { usePullRefresh } from '@amixos/shared/ui/usePullRefresh';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { SkeletonCard, SkeletonRow } from '@amixos/shared/ui/Skeleton';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  Image,
  Modal as RNModal,
  Platform,
  Alert,
  ActivityIndicator,
  StyleSheet,
  FlatList,
  SectionList,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useCameraPermissions } from 'expo-camera';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
  Pencil,
  X,
  Check,
  ChevronDown,
  ScanLine,
  RotateCw,
  Star,
  Image as ImageIcon,
  Camera,
  ImagePlus,
  AlertTriangle,
  User as UserIcon,
  Forklift,
  Truck,
  List,
  Tag,
  Wallet,
  CalendarClock,
  ArrowUp,
  ArrowDown,
  type LucideIcon,
  ClipboardPaste,
  CreditCard,
  ShieldCheck,
  StickyNote,
  UserCheck,
} from 'lucide-react-native';
import { hasClipboardImage, readClipboardImageToFile, type PhotoSource } from '@/lib/clipboardPhoto';
import { useApp } from '@/lib/AppContext';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { LocationSwitcher } from '@/components/LocationSwitcher';
import { createSupabaseClient } from '@/lib/supabase';
import { swrPatch, swrRead, swrWrite } from '@amixos/shared/lib/swrCache';
import { queuedInsert, queuedUpdate, queuedDelete, queuedUpload } from '@/lib/offline/mutate';
import { newUuid } from '@/lib/offline/ids';
import { isOnlineNow } from '@/lib/offline/network';
import { Button, Input, DatePicker, Toggle, Fab } from '@amixos/shared/ui';
import { HeaderAddButton } from '@amixos/shared/ui/Fab';
import { SplitEmpty, SplitView, useSplitView } from '@/components/SplitView';
import { FilterSheet, FilterSection, Segmented, FilterChip, ChipWrap, FilterButton, showResultsLabel } from '@amixos/shared/ui/FilterSheet';
import { cycleSort, sortTapClears } from '@amixos/shared/lib/sortCycle';
import { fetchAllById } from '@amixos/shared/lib/supabaseFetch';
import {
  fetchEquipmentPage,
  fetchAllEquipmentMatching,
  fetchEquipmentCount,
  employeeIdsMatching,
  equipmentNeedsAll,
  type EquipmentCursor,
  type EquipmentQueryParams,
} from '@amixos/shared/lib/equipmentQuery';
import { can } from '@amixos/shared/lib/permissions';
import {
  EQUIPMENT_BUCKET,
  MAX_PHOTOS_PER_EQUIPMENT,
  equipmentPhotoPath,
  plateExpirationDays,
  renewalDate,
  type Equipment,
  type EquipmentPhoto,
} from '@amixos/shared/lib/equipment';
import { useSignedUrls } from '@amixos/shared/lib/storageUrls';
import { formatDateLong, formatDateTimeLong, todayLocalISO } from '@amixos/shared/lib/format';
import { nextRotation } from '@amixos/shared/lib/jobPhotos';
import {
  groupEquipment,
  parseEquipmentGroupKey,
  EQUIPMENT_SORT_KEYS,
  EQUIPMENT_EXPIRY_FILTERS,
  EQUIPMENT_VIEW_KEY,
  DEFAULT_EQUIPMENT_VIEW,
  equipmentSortIsDesc,
  equipmentSortCaption,
  sortEquipment,
  parseEquipmentView,
  equipmentMatchesView,
  equipmentViewNeedsAll,
  type EquipmentView,
  type EquipmentSortKey,
  type EquipmentAssigned,
  EQUIPMENT_GROUP_KEY,
  type EquipmentGroupKey,
} from '@amixos/shared/lib/equipmentGroups';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMoreBack } from '@/lib/useMoreBack';

/** Default-view list snapshot (cache-first load). */
type EquipmentCache = { items: Equipment[]; nextCursor: EquipmentCursor | null; total: number };

interface EmployeeOption {
  id: string;
  first_name: string;
  last_name: string;
  /** Inactive employees resolve names (existing assignments) but aren't
   *  offered in the picker. */
  active: boolean;
}

interface EquipForm {
  name: string;
  equipment_type: string;
  make: string;
  model: string;
  year: string;
  color: string;
  vin: string;
  serial_number: string;
  mileage: string;
  plate_number: string;
  plate_expiration: string;
  insurance_carrier: string;
  insurance_policy_number: string;
  insurance_agent: string;
  insurance_agent_phone: string;
  insurance_expiration: string;
  purchase_date: string;
  warranty_expiration: string;
  location: string;
  location_id: string;
  paid_off: boolean;
  loan_lender: string;
  value: string;
  loan_amount: string;
  assigned_employee_id: string;
  notes: string;
}

const EMPTY_FORM: EquipForm = {
  name: '',
  equipment_type: '',
  make: '',
  model: '',
  year: '',
  color: '',
  vin: '',
  serial_number: '',
  mileage: '',
  plate_number: '',
  plate_expiration: '',
  insurance_carrier: '',
  insurance_policy_number: '',
  insurance_agent: '',
  insurance_agent_phone: '',
  insurance_expiration: '',
  purchase_date: '',
  warranty_expiration: '',
  location: '',
  location_id: '',
  paid_off: false,
  loan_lender: '',
  value: '',
  loan_amount: '',
  assigned_employee_id: '',
  notes: '',
};

// Group with thousands separators for display ("10000" → "10,000"), preserving
// any decimals the user has typed ("1234.5" → "1,234.5", trailing "." kept).
function fmtThousands(raw: string): string {
  if (!raw) return '';
  const [int, dec] = raw.split('.');
  const intFmt = int ? Number(int).toLocaleString('en-US') : '';
  return dec !== undefined ? `${intFmt}.${dec}` : intFmt;
}

// Keep digits + a single decimal point (max 2 places) for a money input.
function sanitizeMoney(s: string): string {
  let cleaned = s.replace(/[^0-9.]/g, '');
  const dot = cleaned.indexOf('.');
  if (dot !== -1) {
    cleaned = cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  }
  return cleaned;
}

// Inline single-select that expands within the form. A shared Select opens a
// nested RNModal whose option list renders empty inside this form sheet on iOS,
// so we use an inline expanding list (with optional search) instead.
function InlinePicker({
  label,
  value,
  placeholder,
  options,
  onSelect,
  searchable,
  searchPlaceholder,
  noResultsText,
}: {
  label: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
  onSelect: (v: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  noResultsText?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const c = useThemeColors();
  const selected = options.find(o => o.value === value);
  const hasValue = !!(selected && selected.value);
  const list = searchable && query.trim()
    ? options.filter(o => o.label.toLowerCase().includes(query.trim().toLowerCase()))
    : options;
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-semibold text-ink">{label}</Text>
      <Pressable
        onPress={() => { setOpen(o => !o); setQuery(''); }}
        className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5"
      >
        <Text className={`text-base flex-1 ${hasValue ? 'text-ink' : 'text-faint'}`}>
          {hasValue ? selected!.label : placeholder}
        </Text>
        <ChevronDown size={16} color={c.faint} />
      </Pressable>
      {open ? (
        <View className="rounded-2xl border border-border bg-card overflow-hidden">
          {searchable ? (
            <View className="flex-row items-center gap-2 px-3 py-2 border-b border-border-soft">
              <Search size={14} color={c.faint} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor={c.faint}
                autoFocus
                autoCorrect={false}
                className="flex-1 py-1 text-ink" style={{ fontSize: 14 }} />
            </View>
          ) : null}
          <ScrollView className="max-h-56" nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {list.length === 0 ? (
              <Text className="text-sm text-faint px-4 py-3">{noResultsText}</Text>
            ) : list.map(o => {
              const sel = o.value === value;
              return (
                <Pressable
                  key={o.value || '__none__'}
                  onPress={() => { onSelect(o.value); setOpen(false); }}
                  className={`flex-row items-center justify-between px-4 py-3 ${sel ? 'bg-primary/5' : 'active:bg-surface'}`}
                >
                  <Text className={`text-sm flex-1 ${sel ? 'text-primary font-semibold' : 'text-ink'}`}>{o.label}</Text>
                  {sel ? <Check size={16} color={c.primary} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

// Currency — shows cents only when present (whole amounts stay clean).
function fmtMoney(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
}

// Soft card shadow — explicit because RN iOS ignores NativeWind's shadow-sm.
const cardShadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.05,
  shadowRadius: 3,
  elevation: 2,
};

type DetailRowData = { label: string; value: string | null | undefined; badge?: ReactNode };

// A grouped white card: optional icon + title, then labeled rows (divider
// between each; a row can carry a badge under its value). Renders nothing if
// every row is empty.
function DetailCard({ title, icon: Icon, rows }: { title?: string; icon?: LucideIcon; rows: DetailRowData[] }) {
  const c = useThemeColors();
  const visible = rows.filter((r) => r.value);
  if (visible.length === 0) return null;
  return (
    <View className="rounded-2xl bg-card border border-border-soft" style={cardShadow}>
      {title ? (
        <View className="flex-row items-center gap-1.5 px-4 pt-3">
          {Icon ? <Icon size={13} color={c.faint} /> : null}
          <Text className="text-[11px] font-semibold uppercase tracking-wide text-faint">{title}</Text>
        </View>
      ) : null}
      {visible.map((r, i) => (
        <View key={r.label || `row-${i}`} className={`px-4 py-3 ${i > 0 ? 'border-t border-border-soft' : ''}`}>
          {r.label ? <Text className="text-xs font-medium text-faint mb-0.5">{r.label}</Text> : null}
          <Text className="text-base text-ink">{r.value}</Text>
          {r.badge ? <View className="mt-1.5">{r.badge}</View> : null}
        </View>
      ))}
    </View>
  );
}

/** "Expired" / "Expires in N days" pill for an expiration date (null when
 *  it's more than 30 days out). Sits under the date it describes. */
type RenewProps = { label: string; saveLabel: string; cancelLabel: string; errorLabel: string; onSave: (iso: string) => Promise<boolean> };

function ExpiryBadge({ date, expired, soon, renew }: {
  date: string | null | undefined;
  expired: string;
  soon: string;
  /** Quick "Renew" — just this date, no full edit form. Omit when read-only. */
  renew?: RenewProps;
}) {
  const c = useThemeColors();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const days = plateExpirationDays(date ?? null);
  if (days === null || days > 30) return null;
  const late = days < 0;
  if (editing && renew) {
    return (
      <View className="gap-2 self-stretch">
        <DatePicker value={value} onChange={setValue} />
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Button variant="secondary" size="sm" onPress={() => setEditing(false)} fullWidth>{renew.cancelLabel}</Button>
          </View>
          <View className="flex-1">
            <Button size="sm" loading={saving} disabled={!value} fullWidth onPress={async () => {
              setSaving(true);
              setFailed(false);
              const ok = await renew.onSave(value);
              setSaving(false);
              if (ok) setEditing(false); else setFailed(true);
            }}>{renew.saveLabel}</Button>
          </View>
        </View>
        {failed ? <Text className="text-xs text-red-500">{renew.errorLabel}</Text> : null}
      </View>
    );
  }
  return (
    <View className="flex-row items-center gap-3">
      <View className={`flex-row items-center gap-1 px-2 py-1 rounded-full ${late ? 'bg-red-500/10' : 'bg-amber-500/10'}`}>
        <AlertTriangle size={11} color={late ? c.danger : c.warning} />
        <Text className={`text-[11px] font-semibold ${late ? 'text-red-600' : 'text-amber-600'}`}>
          {late ? expired : soon.replace('{{days}}', String(days))}
        </Text>
      </View>
      {renew ? (
        <Pressable
          hitSlop={8}
          onPress={() => { setValue(renewalDate(date, todayLocalISO())); setFailed(false); setEditing(true); }}
          className="flex-row items-center gap-1"
        >
          <CalendarClock size={13} color={c.primary} />
          <Text className="text-xs font-semibold text-primary">{renew.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Grey control pill for the photo viewer (same look as web's zoom bar).
const VIEWER_PILL = { backgroundColor: 'rgba(45,45,48,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' } as const;

export default function EquipmentScreen() {
  const router = useRouter();
  // ← back to Más when opened from there; hidden when this module is pinned
  // to the dock and opened from it (same rule as the core apps).
  const moreBack = useMoreBack('equipment');
  const insets = useSafeAreaInsets();
  const { width: winW, height: screenH } = useWindowDimensions();
  // Viewer pages stop at the side safe areas (iPhone Duo's side strip).
  const screenW = winW - insets.left - insets.right;
  // Wide screens (iPad, Duo unfolded): list left, detail right.
  const { split, listWidth } = useSplitView();
  const supabase = createSupabaseClient();
  const { business, user, locations, activeLocationId, myHomeLocationId, currentRole } = useApp();
  const equipmentCacheKey = () => `equipment_v2_${business?.id ?? ''}_${activeLocationId ?? 'all'}`;
  // Equipment maps to the inventory permission per the role matrix. Read-only
  // roles keep view access; add/edit/delete + photo management are gated off
  // (RLS blocks the writes server-side either way).
  const canEdit = can.editEquipment(currentRole);
  const multiLocation = (locations?.length ?? 0) > 1;
  const { t: full, locale } = useLang();
  const t = full.dashboard.modules.equipment;
  const tPhotos = full.dashboard.jobs.detail.photos;
  const tc = full.common;
  const c = useThemeColors();

  // Group-by — persists across navigation + refresh, scoped per business so it
  // doesn't carry across companies.
  const [groupBy, setGroupBy] = useState<EquipmentGroupKey>('none');
  // The one Filters sheet: sort, group, expirations, assignment.
  const [filterOpen, setFilterOpen] = useState(false);
  const [view, setView] = useState<EquipmentView>(DEFAULT_EQUIPMENT_VIEW);
  const viewKey = business?.id ? `${EQUIPMENT_VIEW_KEY}.${business.id}` : EQUIPMENT_VIEW_KEY;
  const groupHydrated = useRef(false);
  // State mirror so the server-query effect re-runs once hydration finishes.
  const [ready, setReady] = useState(false);
  const groupKey = business?.id ? `${EQUIPMENT_GROUP_KEY}.${business.id}` : EQUIPMENT_GROUP_KEY;
  useEffect(() => {
    let cancelled = false;
    groupHydrated.current = false;
    Promise.all([AsyncStorage.getItem(groupKey), AsyncStorage.getItem(viewKey)])
      .then(([rawGroup, rawView]) => {
        if (cancelled) return;
        setGroupBy(parseEquipmentGroupKey(rawGroup));
        setView(parseEquipmentView(rawView));
      })
      .catch(() => {})
      .finally(() => { groupHydrated.current = true; setReady(true); });
    return () => { cancelled = true; };
  }, [groupKey, viewKey]);
  useEffect(() => {
    if (!groupHydrated.current) return;
    void AsyncStorage.setItem(groupKey, groupBy).catch(() => {});
  }, [groupKey, groupBy]);
  useEffect(() => {
    if (!groupHydrated.current) return;
    void AsyncStorage.setItem(viewKey, JSON.stringify(view)).catch(() => {});
  }, [viewKey, view]);
  const sortDefaultDesc = (k: EquipmentSortKey) => equipmentSortIsDesc(k, null);
  // Tap → select, again → reverse, third tap → back to Name (sortCycle).
  const applySortTap = (k: EquipmentSortKey) => {
    const n = cycleSort(k, view.sortBy, view.sortDesc, sortDefaultDesc, 'name');
    setView(v => ({ ...v, ...n }));
  };
  const sortHint = sortTapClears(view.sortBy, view.sortDesc, sortDefaultDesc, 'name') ? tc.filters.tapToClear : tc.filters.tapToReverse;
  const sortActive = view.sortBy !== 'name' || view.sortDesc === true;
  const viewFiltered = view.expiry.length > 0 || view.assigned !== 'any';
  const filterCount = (sortActive ? 1 : 0) + (groupBy !== 'none' ? 1 : 0) + view.expiry.length + (view.assigned !== 'any' ? 1 : 0);
  const toggleExpiry = (k: (typeof EQUIPMENT_EXPIRY_FILTERS)[number]) =>
    setView(v => ({ ...v, expiry: v.expiry.includes(k) ? v.expiry.filter(x => x !== k) : [...v.expiry, k] }));
  const resetSheet = () => { setGroupBy('none'); setView({ ...DEFAULT_EQUIPMENT_VIEW, expiry: [] }); };
  const groupOptions: { key: EquipmentGroupKey; label: string; Icon: LucideIcon }[] = [
    { key: 'none', label: t.groups.none, Icon: List },
    { key: 'lead', label: t.groups.lead, Icon: UserIcon },
    { key: 'type', label: t.groups.type, Icon: Tag },
    { key: 'property', label: t.groups.property, Icon: Wallet },
    { key: 'expiration', label: t.groups.expiration, Icon: CalendarClock },
  ];
  const expiryLabels: Record<(typeof EQUIPMENT_EXPIRY_FILTERS)[number], string> = {
    plate_expired: t.filters.plateExpired,
    plate_expiring: t.filters.plateExpiring,
    policy_expired: t.filters.policyExpired,
    policy_expiring: t.filters.policyExpiring,
  };

  const sheetScrim = {
    position: 'absolute' as const,
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
  };
  const sheetShadow = {
    marginBottom: insets.bottom + 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 24,
  };

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [coverPhotos, setCoverPhotos] = useState<Record<string, EquipmentPhoto>>({});
  const [search, setSearch] = useState('');
  // ── Server-side pagination + search + grouping ──────────────────────────────
  const [serverTotal, setServerTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const loadSeqRef = useRef(0);
  const cursorRef = useRef<EquipmentCursor | null>(null);
  const paramsRef = useRef<EquipmentQueryParams | null>(null);
  const modeRef = useRef<'page' | 'all'>('page');
  const [modal, setModal] = useState<'add' | 'edit' | 'detail' | null>(null);
  const [selected, setSelected] = useState<Equipment | null>(null);
  const [form, setForm] = useState<EquipForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [photos, setPhotos] = useState<EquipmentPhoto[]>([]);
  // Photos picked while ADDING (no equipment row yet) — local URIs uploaded
  // once the row is created on save.
  const [pendingPhotos, setPendingPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  // Full-screen photo viewer (detail view) — index into `photos`, or null.
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  // Detail photo row: show a swipe arrow until the row is scrolled to its end.
  const photoRowRef = useRef<ScrollView>(null);
  const [row, setRow] = useState({ w: 0, content: 0, x: 0 });
  const rowAtEnd = row.x + row.w >= row.content - 8;
  // Swiping between photos is off while zoomed (one-finger drag pans instead).
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => setZoomed(false), [viewerIndex]); // new page / closed = not zoomed
  const viewerListRef = useRef<FlatList<EquipmentPhoto>>(null);
  // Bottom-sheet delete confirmation (one-hand friendly; replaces Alert).
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // VIN barcode scanner (expo-camera). scannedRef de-dupes the rapid-fire
  // onBarcodeScanned callbacks down to a single capture.
  const [scanning, setScanning] = useState(false);
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const scannedRef = useRef(false);

  const startVinScan = async () => {
    if (!camPermission?.granted) {
      const res = await requestCamPermission();
      if (!res.granted) { setError(t.scanPermissionDenied); return; }
    }
    scannedRef.current = false;
    setError('');
    setScanning(true);
  };

  const onVinScanned = useCallback((res: { data: string }) => {
    if (scannedRef.current) return;
    scannedRef.current = true;
    const raw = (res.data || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    // VINs are exactly 17 chars (no I/O/Q) — pull that pattern out of any
    // longer barcode payload, else fall back to the first 17.
    const match = raw.match(/[A-HJ-NPR-Z0-9]{17}/);
    setForm(f => ({ ...f, vin: match ? match[0] : raw.slice(0, 17) }));
    setScanning(false);
  }, []);

  // Photos live in a private bucket — sign the list covers + the open
  // equipment's photos together, keyed by storage_path.
  const photoUrls = useSignedUrls(supabase, withThumbPaths([
    ...Object.values(coverPhotos).map((p) => p.storage_path),
    ...photos.map((p) => p.storage_path),
  ]));

  const TYPE_OPTIONS = useMemo(() => [
    // "—" is the canonical "no selection" label across the app (matches
    // the state picker etc.). The descriptive `typePlaceholder` shows in
    // the closed Select's placeholder slot, not as a confusing first row.
    { value: '', label: '—' },
    { value: t.typeSuggestions.truck, label: t.typeSuggestions.truck },
    { value: t.typeSuggestions.car, label: t.typeSuggestions.car },
    { value: t.typeSuggestions.van, label: t.typeSuggestions.van },
    { value: t.typeSuggestions.semi, label: t.typeSuggestions.semi },
    { value: t.typeSuggestions.trailer, label: t.typeSuggestions.trailer },
    { value: t.typeSuggestions.skidLoader, label: t.typeSuggestions.skidLoader },
    { value: t.typeSuggestions.tractor, label: t.typeSuggestions.tractor },
    { value: t.typeSuggestions.generator, label: t.typeSuggestions.generator },
    { value: t.typeSuggestions.other, label: t.typeSuggestions.other },
  ], [t]);

  // Load one cover photo per equipment for the given ids and MERGE into the map.
  const loadCovers = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    try {
      const { data: ph } = await supabase.from('equipment_photos').select('*').in('equipment_id', ids).order('sort_order');
      setCoverPhotos(prev => {
        const next = { ...prev };
        for (const p of (ph as EquipmentPhoto[] | null) ?? []) if (!next[p.equipment_id]) next[p.equipment_id] = p;
        return next;
      });
    } catch { /* offline — no covers */ }
  }, [supabase]);

  // Force-refresh one equipment's cover after a photo change.
  const refreshCover = useCallback(async (id: string) => {
    const { data: ph } = await supabase.from('equipment_photos').select('*').eq('equipment_id', id).order('sort_order').limit(1);
    setCoverPhotos(prev => {
      const next = { ...prev };
      const p = ((ph as EquipmentPhoto[] | null) ?? [])[0];
      if (p) next[id] = p; else delete next[id];
      return next;
    });
  }, [supabase]);

  // True once any snapshot (cached or live) painted — hydrate only on the
  // first run so refetches never regress to stale data.
  const hydratedRef = useRef(false);
  // Plain function (reads groupBy/debouncedSearch at call time — see web module).
  const runQuery = async () => {
    if (!business) return;
    const seq = ++loadSeqRef.current;
    const searching = debouncedSearch.trim().length > 0;
    // A quick filter buckets client-side, so (like grouping) it needs every
    // matching row — a filtered page-1 would silently miss later pages.
    const needsAll = equipmentNeedsAll(groupBy, searching) || equipmentViewNeedsAll(view);
    const base: EquipmentQueryParams = { businessId: business.id, locationId: activeLocationId ?? null, search: debouncedSearch, searchEmployeeIds: employeeIdsMatching(employees, debouncedSearch) };
    paramsRef.current = base;
    modeRef.current = needsAll ? 'all' : 'page';
    setLoading(true);
    cursorRef.current = null;
    setHasMore(false);
    const isDefault = !searching && groupBy === 'none' && !equipmentViewNeedsAll(view);
    try {
      if (isDefault) {
        // Cache-first: paint the last snapshot instantly, then fetch fresh.
        const cacheKey = equipmentCacheKey();
        if (!hydratedRef.current) {
          const cached = await swrRead<EquipmentCache>(cacheKey);
          if (cached?.data && seq === loadSeqRef.current && !hydratedRef.current) {
            hydratedRef.current = true;
            setEquipment(cached.data.items);
            setServerTotal(cached.data.total);
            setLoading(false);
            void loadCovers(cached.data.items.map(r => r.id));
          }
        }
        const [page, total] = await Promise.all([
          fetchEquipmentPage<Equipment>(supabase, '*', { ...base, pageSize: 50 }),
          fetchEquipmentCount(supabase, base),
        ]);
        if (seq !== loadSeqRef.current) return;
        hydratedRef.current = true;
        setEquipment(page.items);
        cursorRef.current = page.nextCursor;
        setHasMore(!!page.nextCursor);
        setServerTotal(total);
        void swrWrite(cacheKey, { items: page.items.slice(0, 50), nextCursor: null, total });
        setCoverPhotos({});
        await loadCovers(page.items.map(r => r.id));
      } else if (needsAll) {
        const rows = await fetchAllEquipmentMatching<Equipment>(supabase, '*', base);
        const total = await fetchEquipmentCount(supabase, base);
        if (seq !== loadSeqRef.current) return;
        setEquipment(rows);
        setServerTotal(total);
        setCoverPhotos({});
        await loadCovers(rows.map(r => r.id));
      } else {
        const [page, total] = await Promise.all([
          fetchEquipmentPage<Equipment>(supabase, '*', { ...base, pageSize: 50 }),
          fetchEquipmentCount(supabase, base),
        ]);
        if (seq !== loadSeqRef.current) return;
        setEquipment(page.items);
        cursorRef.current = page.nextCursor;
        setHasMore(!!page.nextCursor);
        setServerTotal(total);
        setCoverPhotos({});
        await loadCovers(page.items.map(r => r.id));
      }
    } catch { /* offline / error — keep what's loaded */ }
    finally { if (seq === loadSeqRef.current) setLoading(false); }
  };

  const loadMore = async () => {
    if (loadingMore || modeRef.current !== 'page' || !cursorRef.current || !business || !paramsRef.current) return;
    const seq = loadSeqRef.current;
    setLoadingMore(true);
    try {
      const page = await fetchEquipmentPage<Equipment>(supabase, '*', { ...paramsRef.current, cursor: cursorRef.current, pageSize: 50 });
      if (seq !== loadSeqRef.current) return;
      setEquipment(prev => [...prev, ...page.items]);
      cursorRef.current = page.nextCursor;
      setHasMore(!!page.nextCursor);
      await loadCovers(page.items.map(r => r.id));
    } catch { /* offline / error */ }
    finally { setLoadingMore(false); }
  };

  const reRun = () => runQuery();
  const pull = usePullRefresh(reRun);
  useRefreshOnRefocus(reRun);

  const loadEmployees = useCallback(async () => {
    if (!business) return;
    // employees_roster (view, migration 178): names-only roster readable by
    // every member — assignee picker works without the Employees permission.
    const data = await fetchAllById<EmployeeOption>((afterId, pageSize) => {
      let q = supabase.from('employees_roster').select('id, first_name, last_name, active')
        .eq('business_id', business.id)
        .order('id', { ascending: true })
        .limit(pageSize);
      if (afterId) q = q.gt('id', afterId);
      return q;
    });
    // A–Z by name for the assignee picker.
    setEmployees(data.sort((a, b) => `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`)));
  }, [business, supabase]);

  useEffect(() => { loadEmployees(); }, [loadEmployees]);
  // Debounce the search box.
  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(id);
  }, [search]);
  // Drive the server query: re-run on branch / group / debounced-search change.
  useEffect(() => {
    if (!business || !ready) return;
    void runQuery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business, ready, debouncedSearch, groupBy, view, activeLocationId]);

  const loadPhotosFor = useCallback(async (equipmentId: string) => {
    const { data } = await supabase
      .from('equipment_photos')
      .select('*')
      .eq('equipment_id', equipmentId)
      .order('sort_order');
    setPhotos((data as EquipmentPhoto[] | null) ?? []);
  }, [supabase]);

  const employeeName = (id: string | null) => {
    if (!id) return null;
    const e = employees.find((x) => x.id === id);
    return e ? `${e.first_name} ${e.last_name}` : null;
  };

  const filtered = useMemo(() => {
    const base = viewFiltered ? equipment.filter((e) => equipmentMatchesView(e, view)) : equipment;
    const q = search.trim().toLowerCase();
    if (!q) return base;
    const leads = new Set(employeeIdsMatching(employees, q));
    return base.filter((e) =>
      e.name.toLowerCase().includes(q) ||
      (!!e.assigned_employee_id && leads.has(e.assigned_employee_id)) ||
      (e.make ?? '').toLowerCase().includes(q) ||
      (e.model ?? '').toLowerCase().includes(q) ||
      (e.plate_number ?? '').toLowerCase().includes(q) ||
      (e.equipment_type ?? '').toLowerCase().includes(q),
    );
  }, [equipment, search, view, viewFiltered, employees]);

  // Grouped sections (or a single flat section when grouping is off / searching).
  const sections = useMemo(
    () =>
      groupEquipment(sortActive ? sortEquipment(filtered, view.sortBy, view.sortDesc) : filtered, groupBy, search.trim().length > 0, {
        keepOrder: sortActive,
        leadName: employeeName,
        labels: {
          unassigned: t.groups.unassigned,
          noType: t.groups.noType,
          paid: t.groups.paid,
          financed: t.groups.financed,
          expired: t.groups.expired,
          expiringSoon: t.groups.expiringSoon,
          valid: t.groups.valid,
          noPlate: t.groups.noPlate,
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, groupBy, search, employees, sortActive, view.sortBy, view.sortDesc],
  );

  const openAdd = () => {
    setSelected(null);
    // Auto-file new equipment to the branch you're viewing, else your home branch.
    setForm({ ...EMPTY_FORM, location_id: activeLocationId ?? myHomeLocationId ?? '' });
    setPhotos([]);
    setPendingPhotos([]);
    setError('');
    setModal('add');
  };

  const openDetail = (e: Equipment) => {
    setSelected(e);
    setError('');
    void loadPhotosFor(e.id);
    setModal('detail');
  };

  // Closing the add/edit sheet: in split view an edit returns to its detail.
  const closeSheet = () => {
    if (split && modal === 'edit' && selected) setModal('detail');
    else { setModal(null); setSelected(null); }
  };

  const openEdit = (e: Equipment) => {
    setSelected(e);
    setForm({
      name: e.name,
      equipment_type: e.equipment_type ?? '',
      make: e.make ?? '',
      model: e.model ?? '',
      year: e.year != null ? String(e.year) : '',
      color: e.color ?? '',
      vin: e.vin ?? '',
      serial_number: e.serial_number ?? '',
      mileage: e.mileage != null ? String(e.mileage) : '',
      plate_number: e.plate_number ?? '',
      plate_expiration: e.plate_expiration ?? '',
      insurance_carrier: e.insurance_carrier ?? '',
      insurance_policy_number: e.insurance_policy_number ?? '',
      insurance_agent: e.insurance_agent ?? '',
      insurance_agent_phone: e.insurance_agent_phone ?? '',
      insurance_expiration: e.insurance_expiration ?? '',
      purchase_date: e.purchase_date ?? '',
      warranty_expiration: e.warranty_expiration ?? '',
      location: e.location ?? '',
      location_id: (e as { location_id?: string | null }).location_id ?? '',
      paid_off: e.paid_off,
      loan_lender: e.loan_lender ?? '',
      value: e.value != null ? String(e.value) : '',
      loan_amount: e.loan_amount != null ? String(e.loan_amount) : '',
      assigned_employee_id: e.assigned_employee_id ?? '',
      notes: e.notes ?? '',
    });
    setError('');
    void loadPhotosFor(e.id);
    setModal('edit');
  };

  const save = async () => {
    if (!business) return;
    if (!form.name.trim()) {
      setError(t.nameRequiredError);
      return;
    }
    setSaving(true); setError('');
    const payload = {
      business_id: business.id,
      name: form.name.trim(),
      equipment_type: form.equipment_type.trim() || null,
      make: form.make.trim() || null,
      model: form.model.trim() || null,
      year: form.year ? parseInt(form.year, 10) : null,
      color: form.color.trim() || null,
      vin: form.vin.trim() || null,
      serial_number: form.serial_number.trim() || null,
      mileage: form.mileage ? parseInt(form.mileage, 10) : null,
      plate_number: form.plate_number.trim() || null,
      plate_expiration: form.plate_expiration || null,
      insurance_carrier: form.insurance_carrier.trim() || null,
      insurance_policy_number: form.insurance_policy_number.trim() || null,
      insurance_agent: form.insurance_agent.trim() || null,
      insurance_agent_phone: form.insurance_agent_phone.trim() || null,
      insurance_expiration: form.insurance_expiration || null,
      purchase_date: form.purchase_date || null,
      warranty_expiration: form.warranty_expiration || null,
      location: form.location.trim() || null,
      ...(multiLocation ? { location_id: form.location_id || null } : {}),
      paid_off: form.paid_off,
      loan_lender: form.paid_off ? null : form.loan_lender.trim() || null,
      value: form.value ? Number(form.value) : null,
      loan_amount: form.paid_off ? null : form.loan_amount ? Number(form.loan_amount) : null,
      assigned_employee_id: form.assigned_employee_id || null,
      notes: form.notes.trim() || null,
    };
    // Client-generated id so an offline create works (and pending photos can
    // reference it before it syncs).
    const isAdd = modal === 'add';
    const id = isAdd ? newUuid() : selected?.id;
    if (!id) { setSaving(false); return; }
    try {
      if (isAdd) {
        await queuedInsert({ table: 'equipment', payload: { ...payload, id, created_by: user?.id ?? null }, businessId: business.id, label: `Equipo: ${payload.name}` });
      } else {
        await queuedUpdate({ table: 'equipment', match: { id }, payload, businessId: business.id, label: `Equipo: ${payload.name}` });
      }
    } catch { setError(t.saveError); setSaving(false); return; }
    // Flush photos queued while adding (also offline-capable via queuedUpload).
    if (isAdd && pendingPhotos.length > 0) {
      try {
        for (let i = 0; i < pendingPhotos.length; i++) {
          await uploadPhotoFromUri(pendingPhotos[i], id, i);
        }
      } catch {
        setError(t.photoUploadError);
      }
      setPendingPhotos([]);
    }
    // Optimistic local + cache so the change shows offline.
    const row = { ...payload, id, created_by: user?.id ?? null } as Equipment;
    const apply = (list: Equipment[]) => isAdd
      ? [row, ...list]
      : list.map(e => (e.id === id ? ({ ...e, ...payload } as Equipment) : e));
    setEquipment(apply);
    // Same key the list hydrates from (see load) — so it survives leaving the screen.
    void swrPatch<EquipmentCache>(equipmentCacheKey(), d => ({ ...d, items: apply(d.items), total: d.total + (isAdd ? 1 : 0) }));
    setSaving(false);
    if (split) {
      // Split view: land on the saved item's detail beside the list.
      setSelected(isAdd ? row : ({ ...selected, ...payload } as Equipment));
      if (isAdd) void loadPhotosFor(id);
      setModal('detail');
    } else {
      setModal(null);
      setSelected(null);
    }
  };

  // Opens the bottom-sheet confirmation (one-hand friendly vs a centered Alert).
  // Quick renew from the detail view: write just this one date (offline-safe,
  // same queued path as the edit form) and patch the list + cache.
  const renewField = async (field: 'plate_expiration' | 'insurance_expiration', iso: string): Promise<boolean> => {
    if (!selected || !business) return false;
    const id = selected.id;
    try {
      await queuedUpdate({ table: 'equipment', match: { id }, payload: { [field]: iso }, businessId: business.id, label: `Equipo: ${selected.name}` });
    } catch {
      return false;
    }
    const apply = (list: Equipment[]) => list.map(e => (e.id === id ? { ...e, [field]: iso } : e));
    setEquipment(apply);
    setSelected(prev => (prev ? { ...prev, [field]: iso } : prev));
    void swrPatch<EquipmentCache>(equipmentCacheKey(), d => ({ ...d, items: apply(d.items) }));
    return true;
  };
  const renewProps = (field: 'plate_expiration' | 'insurance_expiration'): RenewProps | undefined => canEdit ? {
    label: t.renewBtn, saveLabel: tc.buttons.save, cancelLabel: tc.buttons.cancel, errorLabel: t.renewSaveError,
    onSave: (iso: string) => renewField(field, iso),
  } : undefined;

  const onDelete = () => {
    if (!selected) return;
    setConfirmingDelete(true);
  };

  const doDelete = async () => {
    if (!selected) return;
    setDeleting(true);
    const delId = selected.id;
    try {
      await queuedDelete({ table: 'equipment', match: { id: delId }, businessId: business?.id ?? null, label: 'Eliminar equipo' });
    } catch { setDeleting(false); return; }
    if (business) {
      setEquipment(prev => prev.filter(e => e.id !== delId));
      void swrPatch<EquipmentCache>(equipmentCacheKey(), d => ({ ...d, items: d.items.filter(e => e.id !== delId), total: Math.max(0, d.total - 1) }));
    }
    setDeleting(false);
    setConfirmingDelete(false);
    setModal(null); setSelected(null);
    reRun();
  };

  // ── Photo capture / upload ─────────────────────────────────────────
  // Upload one local image URI to the private bucket + record its row.
  const uploadPhotoFromUri = async (uri: string, equipmentId: string, sortOrder: number) => {
    if (!business) return;
    const ext = (uri.split('.').pop() ?? 'jpg').toLowerCase();
    const uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    const path = equipmentPhotoPath(business.id, equipmentId, `${uid}.${ext}`);
    const contentType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    // Offline: copy to the document dir so the queued upload survives a restart.
    let uploadUri = uri;
    if (!isOnlineNow()) {
      try {
        const FileSystem = require('expo-file-system/legacy');
        const durable = `${FileSystem.documentDirectory}offline_equip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
        await FileSystem.copyAsync({ from: uri, to: durable });
        uploadUri = durable;
      } catch { /* expo-file-system missing — fall back to temp uri */ }
    }
    await queuedUpload({
      table: 'equipment_photos',
      payload: {
        id: newUuid(),
        business_id: business.id,
        equipment_id: equipmentId,
        storage_path: path,
        sort_order: sortOrder,
        created_by: user?.id ?? null,
      },
      businessId: business.id,
      label: 'Foto de equipo',
      localUri: uploadUri,
      bucket: EQUIPMENT_BUCKET,
      storagePath: path,
      contentType,
    });
  };

  // Probed whenever the add/edit sheet opens — the Paste button only appears
  // when the clipboard actually holds an image, so it never sits there dead.
  const [canPastePhoto, setCanPastePhoto] = useState(false);
  useEffect(() => {
    if (modal !== 'add' && modal !== 'edit') { setCanPastePhoto(false); return; }
    void hasClipboardImage().then(setCanPastePhoto);
  }, [modal]);

  const pickPhoto = async (source: PhotoSource) => {
    if (!business) return;
    // Cap counts the live photos (edit) or the queued ones (add).
    const count = selected ? photos.length : pendingPhotos.length;
    if (count >= MAX_PHOTOS_PER_EQUIPMENT) {
      setError(t.photoLimitHit.replace('{{n}}', String(MAX_PHOTOS_PER_EQUIPMENT)));
      return;
    }
    let uri: string;
    if (source === 'paste') {
      // Clipboard image → durable file, so it behaves like a picked asset.
      const pasted = await readClipboardImageToFile();
      if (!pasted) return;
      uri = pasted;
    } else {
      const perm =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ quality: 0.85 })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
              quality: 0.85,
            });
      if (result.canceled || !result.assets?.[0]) return;
      uri = result.assets[0].uri;
    }

    // Add mode: no equipment row yet — queue locally, upload on save.
    if (!selected) {
      setPendingPhotos((prev) => [...prev, uri]);
      return;
    }

    setUploadingPhoto(true); setError('');
    try {
      await uploadPhotoFromUri(uri, selected.id, photos.length);
      await loadPhotosFor(selected.id);
      await refreshCover(selected.id);
    } catch {
      setError(t.photoUploadError);
    }
    setUploadingPhoto(false);
  };

  const removePending = (uri: string) =>
    setPendingPhotos((prev) => prev.filter((u) => u !== uri));

  const removePhoto = (photo: EquipmentPhoto) => {
    Alert.alert('', t.photoDeleteConfirm, [
      { text: tc.buttons.cancel, style: 'cancel' },
      {
        text: tc.buttons.delete,
        style: 'destructive',
        onPress: async () => {
          await supabase.from('equipment_photos').delete().eq('id', photo.id);
          await supabase.storage.from(EQUIPMENT_BUCKET).remove([photo.storage_path, thumbPath(photo.storage_path)]);
          if (selected) await loadPhotosFor(selected.id);
          if (selected) await refreshCover(selected.id);
        },
      },
    ]);
  };

  // Make a photo the cover (list thumbnail): move it to sort_order 0 and
  // renumber the rest, preserving their relative order.
  const setCover = async (photo: EquipmentPhoto) => {
    if (!selected || photos[0]?.id === photo.id) return;
    const reordered = [photo, ...photos.filter((p) => p.id !== photo.id)];
    setPhotos(reordered.map((p, i) => ({ ...p, sort_order: i }))); // optimistic
    setViewerIndex(0);
    viewerListRef.current?.scrollToIndex({ index: 0, animated: true });
    await Promise.all(
      reordered.map((p, i) =>
        supabase.from('equipment_photos').update({ sort_order: i }).eq('id', p.id),
      ),
    );
    await refreshCover(selected.id);
  };

  // ── Full-screen photo viewer (detail view) ─────────────────────────
  const rotateCurrent = async () => {
    if (viewerIndex === null) return;
    const photo = photos[viewerIndex];
    if (!photo) return;
    const rotation = nextRotation(photo.rotation ?? 0);
    // Optimistic local update so the rotation feels instant, then persist.
    setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, rotation } : p)));
    await supabase.from('equipment_photos').update({ rotation }).eq('id', photo.id);
  };

  const goTo = (delta: number) => {
    if (viewerIndex === null) return;
    const next = Math.min(Math.max(viewerIndex + delta, 0), photos.length - 1);
    if (next === viewerIndex) return;
    setViewerIndex(next);
    viewerListRef.current?.scrollToIndex({ index: next, animated: true });
  };

  const onViewerScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / screenW);
    // `prev === null` must win: closing the viewer tears down the FlatList,
    // which emits a final scroll event that otherwise writes a real index
    // straight back and reopens the viewer — an inescapable loop.
    setViewerIndex((prev) => (prev === null || prev === idx ? prev : idx));
  };

  const viewerPhoto = viewerIndex !== null ? photos[viewerIndex] : null;
  const viewerAvailH = screenH - insets.top - insets.bottom - 120;

  // One swipeable page per photo, sized so the rotated image stays inside the
  // viewport (90/270 swap the on-screen footprint).
  const renderViewerPage = ({ item, index }: { item: EquipmentPhoto; index: number }) => {
    const r = (item.rotation ?? 0) % 360;
    const swap = r === 90 || r === 270;
    return (
      <ZoomableView width={screenW} height={viewerAvailH} active={index === viewerIndex} onZoomChange={setZoomed}>
        <ViewerPhoto
          uri={photoUrls[item.storage_path]}
          thumbUri={thumbUrl(photoUrls, item.storage_path)}
          style={{
            width: swap ? viewerAvailH : screenW,
            height: swap ? screenW : viewerAvailH,
            transform: [{ rotate: `${r}deg` }],
          }}
        />
      </ZoomableView>
    );
  };

  // ── Render ──────────────────────────────────────────────────────────
  // Add / edit form — a floating sheet on phones; the right pane in split view.
  const formContent = (
    <>
    <View className="flex-row items-center px-3 pt-2 pb-3 border-b border-border-soft bg-card">
      {split ? null : (
        <Pressable onPress={closeSheet} hitSlop={12} className="p-2 -ml-2 rounded-lg active:bg-border-soft">
          <ChevronLeft size={22} color={c.ink} />
        </Pressable>
      )}
      <Text className={`text-lg font-bold text-ink flex-1 ${split ? 'ml-2' : 'mx-1'}`} numberOfLines={1}>
        {modal === 'add' ? t.addTitle : t.editTitle}
      </Text>
      {split ? (
        <Pressable onPress={closeSheet} hitSlop={8} className="p-2 rounded-lg active:bg-border-soft">
          <X size={20} color={c.faint} />
        </Pressable>
      ) : null}
    </View>
    <ScrollView contentContainerClassName="px-5 py-5 pb-44 gap-4" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      {/* Basic info */}
      <Text className="text-xs font-semibold text-faint uppercase tracking-wide">{t.basicInfoHeading}</Text>
      <Input
        label={t.nameLabel}
        placeholder={t.namePlaceholder}
        value={form.name}
        onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
      />
      <InlinePicker
        label={t.typeLabel}
        value={form.equipment_type}
        placeholder={t.typePlaceholder}
        options={TYPE_OPTIONS}
        onSelect={(v) => setForm((f) => ({ ...f, equipment_type: v }))}
        noResultsText={t.selectNoResults}
      />
      <Input label={t.makeLabel} placeholder={t.makePlaceholder} value={form.make}
        onChangeText={(v) => setForm((f) => ({ ...f, make: v }))} />
      <Input label={t.modelLabel} placeholder={t.modelPlaceholder} value={form.model}
        onChangeText={(v) => setForm((f) => ({ ...f, model: v }))} />
      <Input label={t.yearLabel} placeholder={t.yearPlaceholder} keyboardType="number-pad"
        value={form.year} onChangeText={(v) => setForm((f) => ({ ...f, year: v.replace(/[^0-9]/g, '') }))} />
      <Input label={t.colorLabel} placeholder={t.colorPlaceholder} value={form.color}
        onChangeText={(v) => setForm((f) => ({ ...f, color: v }))} />
      <Input label={t.mileageLabel} placeholder={t.mileagePlaceholder} keyboardType="number-pad"
        value={fmtThousands(form.mileage)}
        onChangeText={(v) => setForm((f) => ({ ...f, mileage: v.replace(/[^0-9]/g, '') }))} />
      <Input label={t.vinLabel} placeholder={t.vinPlaceholder} value={form.vin}
        onChangeText={(v) => setForm((f) => ({ ...f, vin: v }))} autoCapitalize="characters"
        rightIcon={
          <Pressable onPress={startVinScan} hitSlop={8} accessibilityLabel={t.scanVinHint}>
            <ScanLine size={18} color={c.primary} />
          </Pressable>
        } />
      <Input label={t.serialNumberLabel} placeholder={t.serialNumberPlaceholder} value={form.serial_number}
        onChangeText={(v) => setForm((f) => ({ ...f, serial_number: v }))} autoCapitalize="characters" />

      {/* Registration */}
      <Text className="text-xs font-semibold text-faint uppercase tracking-wide mt-1">{t.registrationHeading}</Text>
      <Input label={t.plateNumberLabel} placeholder={t.plateNumberPlaceholder} value={form.plate_number}
        onChangeText={(v) => setForm((f) => ({ ...f, plate_number: v }))} autoCapitalize="characters" />
      <DatePicker label={t.plateExpirationLabel} value={form.plate_expiration}
        onChange={(v) => setForm((f) => ({ ...f, plate_expiration: v }))} />

      {/* Insurance */}
      <Text className="text-xs font-semibold text-faint uppercase tracking-wide mt-1">{t.insuranceHeading}</Text>
      <Input label={t.insuranceCarrierLabel} placeholder={t.insuranceCarrierPlaceholder} value={form.insurance_carrier}
        onChangeText={(v) => setForm((f) => ({ ...f, insurance_carrier: v }))} />
      <Input label={t.insurancePolicyLabel} placeholder={t.insurancePolicyPlaceholder} value={form.insurance_policy_number}
        onChangeText={(v) => setForm((f) => ({ ...f, insurance_policy_number: v }))} />
      <Input label={t.insuranceAgentLabel} placeholder={t.insuranceAgentPlaceholder} value={form.insurance_agent}
        onChangeText={(v) => setForm((f) => ({ ...f, insurance_agent: v }))} />
      <Input label={t.insuranceAgentPhoneLabel} placeholder={t.insuranceAgentPhonePlaceholder} keyboardType="phone-pad"
        value={form.insurance_agent_phone} onChangeText={(v) => setForm((f) => ({ ...f, insurance_agent_phone: v }))} />
      <DatePicker label={t.insuranceExpirationLabel} value={form.insurance_expiration}
        onChange={(v) => setForm((f) => ({ ...f, insurance_expiration: v }))} />

      {/* Ownership */}
      <Text className="text-xs font-semibold text-faint uppercase tracking-wide mt-1">{t.ownershipHeading}</Text>
      {/* Value is always shown; lender + loan amount only when not paid off. */}
      <Input label={t.valueLabel} placeholder={t.valuePlaceholder} keyboardType="decimal-pad"
        leftIcon={<Text className="text-base text-muted">$</Text>}
        value={fmtThousands(form.value)}
        onChangeText={(v) => setForm((f) => ({ ...f, value: sanitizeMoney(v) }))} />
      <View className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5">
        <Text className="text-base text-ink">{t.paidOffLabel}</Text>
        <Toggle value={form.paid_off} onValueChange={(v) => setForm((f) => ({ ...f, paid_off: v }))} />
      </View>
      {!form.paid_off ? (
        <>
          <Input label={t.loanLenderLabel} placeholder={t.loanLenderPlaceholder} value={form.loan_lender}
            onChangeText={(v) => setForm((f) => ({ ...f, loan_lender: v }))} />
          <Input label={t.loanAmountLabel} placeholder={t.loanAmountPlaceholder} keyboardType="decimal-pad"
            leftIcon={<Text className="text-base text-muted">$</Text>}
            value={fmtThousands(form.loan_amount)}
            onChangeText={(v) => setForm((f) => ({ ...f, loan_amount: sanitizeMoney(v) }))} />
        </>
      ) : null}
      <DatePicker label={t.purchaseDateLabel} value={form.purchase_date}
        onChange={(v) => setForm((f) => ({ ...f, purchase_date: v }))} />
      <DatePicker label={t.warrantyExpirationLabel} value={form.warranty_expiration}
        onChange={(v) => setForm((f) => ({ ...f, warranty_expiration: v }))} />

      {/* Assignment */}
      <Text className="text-xs font-semibold text-faint uppercase tracking-wide mt-1">{t.assignmentHeading}</Text>
      <InlinePicker
        label={t.assignedToLabel}
        value={form.assigned_employee_id}
        placeholder={t.assignedToNone}
        options={[
          { value: '', label: t.assignedToNone },
          ...employees
            .filter((e) => e.active || e.id === form.assigned_employee_id)
            .map((e) => ({ value: e.id, label: `${e.first_name} ${e.last_name}` })),
        ]}
        onSelect={(v) => setForm((f) => ({ ...f, assigned_employee_id: v }))}
        searchable
        searchPlaceholder={t.assignedToSearch}
        noResultsText={t.selectNoResults}
      />
      <Input label={t.locationLabel} placeholder={t.locationPlaceholder} value={form.location}
        onChangeText={(v) => setForm((f) => ({ ...f, location: v }))} />

      {multiLocation ? (
        <InlinePicker
          label={locale === 'en' ? 'Branch' : 'Sucursal'}
          value={form.location_id}
          placeholder={locale === 'en' ? 'No branch' : 'Sin sucursal'}
          options={[
            { value: '', label: locale === 'en' ? 'No branch' : 'Sin sucursal' },
            ...(locations ?? []).map((l) => ({ value: l.id, label: l.name })),
          ]}
          onSelect={(v) => setForm((f) => ({ ...f, location_id: v }))}
        />
      ) : null}

      {/* Notes */}
      <Input label={t.notesLabel} placeholder={t.notesPlaceholder} value={form.notes}
        onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))} multiline numberOfLines={3}
        style={{ minHeight: 70, textAlignVertical: 'top' }} />

      {/* Photos — only after the equipment exists. */}
      {/* Photos — available while adding (queued locally) and editing
         (uploaded immediately). */}
      {(modal === 'add' || (modal === 'edit' && selected)) ? (
        <>
          <Text className="text-xs font-semibold text-faint uppercase tracking-wide mt-1">{t.photosHeading}</Text>
          {(modal === 'add' ? pendingPhotos.length : photos.length) === 0 ? (
            <View className="py-8 items-center rounded-2xl border-2 border-dashed border-border gap-2">
              <ImageIcon size={20} color={c.faint} />
              <Text className="text-sm text-muted">{t.photoEmpty}</Text>
            </View>
          ) : modal === 'add' ? (
            <View className="flex-row flex-wrap gap-2">
              {pendingPhotos.map((uri) => (
                <View key={uri} className="relative w-24 h-24 rounded-xl overflow-hidden bg-border-soft">
                  <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  <Pressable
                    onPress={() => removePending(uri)}
                    hitSlop={6}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 items-center justify-center"
                  >
                    <X size={12} color={c.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {photos.map((p) => (
                <Pressable
                  key={p.id}
                  onLongPress={() => removePhoto(p)}
                  className="relative w-24 h-24 rounded-xl overflow-hidden bg-border-soft active:opacity-80"
                >
                  <SkeletonImage
                    source={{ uri: thumbUrl(photoUrls, p.storage_path) }}
                    fallbackUri={photoUrls[p.storage_path]}
                    onFallback={() => healThumb(supabase, EQUIPMENT_BUCKET, p.storage_path, photoUrls[p.storage_path])}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                  <Pressable
                    onPress={() => removePhoto(p)}
                    hitSlop={6}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 items-center justify-center"
                  >
                    <X size={12} color={c.danger} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          )}
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => pickPhoto('camera')}
              disabled={uploadingPhoto}
              className="flex-1 flex-row items-center justify-center gap-2 py-3 rounded-2xl bg-border-soft active:opacity-70 disabled:opacity-50"
            >
              <Camera size={16} color={c.muted} />
              <Text className="text-sm font-semibold text-ink">{t.photoTakeBtn}</Text>
            </Pressable>
            <Pressable
              onPress={() => pickPhoto('library')}
              disabled={uploadingPhoto}
              className="flex-1 flex-row items-center justify-center gap-2 py-3 rounded-2xl bg-border-soft active:opacity-70 disabled:opacity-50"
            >
              <ImagePlus size={16} color={c.muted} />
              <Text className="text-sm font-semibold text-ink">{t.photoLibraryBtn}</Text>
            </Pressable>
          </View>
          {canPastePhoto ? (
            <Pressable
              onPress={() => pickPhoto('paste')}
              disabled={uploadingPhoto}
              className="flex-row items-center justify-center gap-2 py-3 rounded-2xl bg-border-soft active:opacity-70 disabled:opacity-50"
            >
              <ClipboardPaste size={16} color={c.muted} />
              <Text className="text-sm font-semibold text-ink">{tPhotos.pastePhoto}</Text>
            </Pressable>
          ) : null}
          {uploadingPhoto ? (
            <View className="flex-row items-center gap-2">
              <ActivityIndicator size="small" color={c.primary} />
              <Text className="text-xs text-muted">{t.photoUploading}</Text>
            </View>
          ) : null}
        </>
      ) : null}

      {error ? <Text className="text-xs text-red-500">{error}</Text> : null}

      {/* Delete lives on the detail page (not here) — opening the
         confirm sheet from inside this modal would nest modals. */}
      <View className="pt-3">
        <Button onPress={save} loading={saving} fullWidth>{tc.buttons.save}</Button>
      </View>
    </ScrollView>
    </>
  );
  const vinScanner = (
    <>
    {/* VIN barcode scanner — full-screen camera overlay (rendered
       in-place, not a nested modal which would break inside the sheet
       on iOS). */}
    {scanning ? (
      <BarcodeScanner
        barcodeTypes={['code39', 'code128', 'code93', 'datamatrix', 'qr', 'pdf417']}
        onScanned={onVinScanned}
        onClose={() => setScanning(false)}
        hint={t.scanVinHint}
        wide
      />
    ) : null}
    </>
  );
  const formOpen = modal === 'add' || modal === 'edit';

  // Title + search scroll away with the list (same as the other lists), so a
  // short pane (iPhone Duo) keeps its height for rows. Negative margins undo
  // the list's content padding — the header has its own.
  const listHeader = (
    <View style={{ marginHorizontal: -16, marginTop: -16, marginBottom: 4 }}>
          {/* Header */}
          <View className="flex-row items-center px-4 pt-2 pb-3 border-b border-border-soft">
            {moreBack ? (
              <Pressable onPress={moreBack} hitSlop={12} className="p-2 -ml-2 rounded-lg active:bg-border-soft">
                <ChevronLeft size={22} color={c.ink} />
              </Pressable>
            ) : null}
            <View className="ml-1 flex-1">
              <Text className="text-lg font-semibold text-ink">{t.title}</Text>
              <Text className="text-xs text-muted">
                {t.countTotal.replace('{{count}}', String(viewFiltered ? filtered.length : serverTotal))} · {t.subtitle}
              </Text>
            </View>
            {/* Filters — sort, group, expirations and assignment in one sheet. */}
            <FilterButton count={filterCount} onPress={() => setFilterOpen(true)} label={tc.filters.button} />
            {split && canEdit ? <View className="ml-2"><HeaderAddButton onPress={openAdd} /></View> : null}
          </View>

          {/* Search */}
          <View className="px-4 pt-3">
            <View className="flex-row items-center rounded-2xl border border-border bg-card px-3">
              <Search size={14} color={c.faint} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t.searchPlaceholder}
                placeholderTextColor={c.faint}
                className="flex-1 py-2.5 pl-2 text-ink" style={{ fontSize: 14 }} />
              {search.length > 0 ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8} className="pl-1">
                  <X size={16} color={c.faint} />
                </Pressable>
              ) : null}
            </View>
          </View>
    </View>
  );

  const listPane = (
    <>
      {/* List — SectionList virtualizes rows (+ their images) for large fleets. */}
      <SectionList
        className="flex-1"
        refreshControl={pull.control}
        sections={filtered.length === 0 ? [] : sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={listHeader}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text className="text-xs font-bold text-muted uppercase tracking-wide px-1 pt-5 pb-3">
              {section.title} <Text className="text-faint">· {section.data.length}</Text>
            </Text>
          ) : null
        }
        renderItem={({ item: e }) => {
          const cover = coverPhotos[e.id];
          const days = plateExpirationDays(e.plate_expiration);
          const plateBadge =
            days === null ? null
            : days < 0 ? { text: t.plateExpired, bg: 'bg-red-500/10', fg: 'text-red-700' }
            : days <= 30 ? { text: t.plateExpiresSoon.replace('{{days}}', String(days)), bg: 'bg-amber-500/10', fg: 'text-amber-700' }
            : null;
          const assigned = employeeName(e.assigned_employee_id);
          return (
            <Pressable
              onPress={() => openDetail(e)}
              style={split && selected?.id === e.id ? { borderColor: c.primary, backgroundColor: `${c.primary}14` } : undefined}
              className="bg-card rounded-2xl border border-border-soft overflow-hidden active:bg-surface"
            >
              {cover ? (
                <SkeletonImage
                  source={{ uri: thumbUrl(photoUrls, cover.storage_path) }}
                  fallbackUri={photoUrls[cover.storage_path]}
                  onFallback={() => healThumb(supabase, EQUIPMENT_BUCKET, cover.storage_path, photoUrls[cover.storage_path])}
                  style={{ width: '100%', height: 160 }}
                  resizeMode="cover"
                />
              ) : (
                <View style={{ height: 160 }} className="bg-surface items-center justify-center">
                  <Truck size={40} color={c.faint} />
                </View>
              )}
              <View className="p-4 gap-1">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-base font-semibold text-ink flex-1" numberOfLines={1}>{e.name}</Text>
                  {e.paid_off ? (
                    <View className="bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      <Text className="text-[10px] font-semibold text-emerald-700">{t.paidOffBadge}</Text>
                    </View>
                  ) : e.loan_lender ? (
                    <View className="bg-amber-500/10 px-2 py-0.5 rounded-full">
                      <Text className="text-[10px] font-semibold text-amber-700">{t.loanBadge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text className="text-xs text-muted" numberOfLines={1}>
                  {[e.year, e.make, e.model].filter(Boolean).join(' ') || e.equipment_type || '—'}
                </Text>
                <View className="flex-row items-center gap-1.5 mt-1">
                  <UserIcon size={12} color={c.muted} />
                  <Text className="text-xs text-muted">{assigned ?? t.unassignedBadge}</Text>
                </View>
                {plateBadge ? (
                  <View className={`mt-1 self-start flex-row items-center gap-1 ${plateBadge.bg} px-2 py-0.5 rounded-full`}>
                    <AlertTriangle size={10} color={days! < 0 ? c.danger : c.warning} />
                    <Text className={`text-[10px] font-semibold ${plateBadge.fg}`}>{plateBadge.text}</Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListEmptyComponent={
          loading && equipment.length === 0 ? (
            <View className="gap-3">
              {[0, 1, 2, 3].map(i => <SkeletonCard key={i} lines={3} />)}
            </View>
          ) : (
            <View className="bg-card rounded-2xl border border-border-soft p-8 items-center">
              <Forklift size={32} color={c.faint} />
              <Text className="text-sm font-semibold text-ink mt-3">{t.emptyTitle}</Text>
              <Text className="text-xs text-muted mt-1 text-center">{t.emptyHint}</Text>
            </View>
          )
        }
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 128 }}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={8}
        windowSize={7}
        maxToRenderPerBatch={6}
        onEndReachedThreshold={0.6}
        onEndReached={() => { if (hasMore && !loadingMore) void loadMore(); }}
        ListFooterComponent={
          loadingMore ? (
            <View>
              {[0, 1, 2].map(i => <SkeletonRow key={i} />)}
            </View>
          ) : null
        }
      />

      {/* Add equipment — floating action, one-handed thumb reach. */}
      {canEdit && !split ? <Fab onPress={openAdd} /> : null}
    </>
  );

  // Detail view — a full-screen PAGE on phones (not a modal, so the delete
  // sheet and photo viewer, both RNModals, present cleanly above it); the
  // right pane in split view. Kept while the edit sheet is open in split.
  const detailVisible = !!selected && (modal === 'detail' || (split && modal === 'edit'));
  const detailView = !selected ? null : (
        <View
          style={split
            ? { flex: 1, backgroundColor: c.surface }
            : [StyleSheet.absoluteFill, { backgroundColor: c.surface, zIndex: 30, elevation: 30, paddingTop: insets.top }]}
        >
          <View className="flex-row items-center px-3 pt-2 pb-3 border-b border-border-soft bg-card">
            {split ? null : (
              <Pressable
                onPress={() => { setModal(null); setSelected(null); }}
                hitSlop={12}
                className="p-2 -ml-2 rounded-lg active:bg-border-soft"
              >
                <ChevronLeft size={22} color={c.ink} />
              </Pressable>
            )}
            <Text className="text-lg font-bold text-ink flex-1 mx-1" numberOfLines={1}>{selected.name}</Text>
            {canEdit ? (
              <>
                <Pressable
                  onPress={() => openEdit(selected)}
                  hitSlop={8}
                  className="p-2 rounded-lg active:bg-border-soft"
                >
                  <Pencil size={18} color={c.muted} />
                </Pressable>
                <Pressable
                  onPress={onDelete}
                  hitSlop={8}
                  className="p-2 rounded-lg active:bg-red-500/10"
                >
                  <Trash2 size={18} color={c.danger} />
                </Pressable>
              </>
            ) : null}
          </View>
          <ScrollView contentContainerClassName="px-5 pt-5 pb-32 gap-4" keyboardShouldPersistTaps="handled">
                {photos.length > 0 ? (
                  <View>
                  <ScrollView ref={photoRowRef} horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2"
                    scrollEventThrottle={32}
                    onScroll={(e) => { const x = e.nativeEvent.contentOffset.x; setRow(r => ({ ...r, x })); }}
                    onContentSizeChange={(content) => setRow(r => ({ ...r, content }))}
                    onLayout={(e) => { const w = e.nativeEvent.layout.width; setRow(r => ({ ...r, w })); }}>
                    {photos.map((p, idx) => (
                      <Pressable
                        key={p.id}
                        onPress={() => setViewerIndex(idx)}
                        className="rounded-2xl overflow-hidden bg-border-soft active:opacity-80"
                      >
                        <SkeletonImage
                          source={{ uri: thumbUrl(photoUrls, p.storage_path) }}
                          fallbackUri={photoUrls[p.storage_path]}
                          onFallback={() => healThumb(supabase, EQUIPMENT_BUCKET, p.storage_path, photoUrls[p.storage_path])}
                          style={{ width: 170, height: 170, transform: [{ rotate: `${(p.rotation ?? 0) % 360}deg` }] }}
                          resizeMode="cover"
                        />
                        {idx === 0 ? (
                          <View className="absolute top-2 left-2 flex-row items-center gap-1 bg-black/60 px-2 py-0.5 rounded-full">
                            <Star size={10} color="#FBBF24" fill="#FBBF24" />
                            <Text className="text-[10px] font-semibold text-white">{t.coverBadge}</Text>
                          </View>
                        ) : null}
                      </Pressable>
                    ))}
                  </ScrollView>
                  {/* More photos off to the right: a grey arrow says "swipe" (tap also scrolls). */}
                  {!rowAtEnd ? (
                    <Pressable onPress={() => photoRowRef.current?.scrollToEnd({ animated: true })} hitSlop={8}
                      accessibilityLabel={t.viewAllPhotos.replace('{{n}}', String(photos.length))}
                      className="absolute right-2 w-9 h-9 rounded-full items-center justify-center active:opacity-80"
                      style={{ top: 85 - 18, backgroundColor: 'rgba(45,45,48,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' }}>
                      <ChevronRight size={18} color="#FFFFFF" />
                    </Pressable>
                  ) : null}
                  </View>
                ) : null}

                {/* Vehicle */}
                <DetailCard
                  title={t.basicInfoHeading}
                  icon={Truck}
                  rows={[
                    { label: t.typeLabel, value: selected.equipment_type },
                    { label: t.makeLabel, value: selected.make },
                    { label: t.modelLabel, value: selected.model },
                    { label: t.yearLabel, value: selected.year != null ? String(selected.year) : null },
                    { label: t.colorLabel, value: selected.color },
                    { label: t.serialNumberLabel, value: selected.serial_number },
                    { label: t.vinLabel, value: selected.vin },
                    { label: t.mileageLabel, value: selected.mileage != null ? selected.mileage.toLocaleString('en-US') : null },
                  ]}
                />
                {/* Plate — the expiry badge sits under the plate's expiration date */}
                <DetailCard
                  title={t.registrationHeading}
                  icon={CreditCard}
                  rows={[
                    { label: t.plateNumberLabel, value: selected.plate_number },
                    {
                      label: t.plateExpirationLabel,
                      value: selected.plate_expiration ? formatDateLong(selected.plate_expiration, locale) : null,
                      badge: <ExpiryBadge key={selected.plate_expiration ?? ''} date={selected.plate_expiration} expired={t.plateExpired} soon={t.plateExpiresSoon} renew={renewProps('plate_expiration')} />,
                    },
                  ]}
                />
                {/* Insurance — badge under its expiration date */}
                <DetailCard
                  title={t.insuranceHeading}
                  icon={ShieldCheck}
                  rows={[
                    { label: t.insuranceCarrierLabel, value: selected.insurance_carrier },
                    { label: t.insurancePolicyLabel, value: selected.insurance_policy_number },
                    { label: t.insuranceAgentLabel, value: selected.insurance_agent },
                    { label: t.insuranceAgentPhoneLabel, value: selected.insurance_agent_phone },
                    {
                      label: t.insuranceExpirationLabel,
                      value: selected.insurance_expiration ? formatDateLong(selected.insurance_expiration, locale) : null,
                      badge: <ExpiryBadge key={selected.insurance_expiration ?? ''} date={selected.insurance_expiration} expired={t.insuranceExpired} soon={t.insuranceExpiresSoon} renew={renewProps('insurance_expiration')} />,
                    },
                  ]}
                />
                {/* Value + ownership + acquisition */}
                <DetailCard
                  title={t.ownershipHeading}
                  icon={Wallet}
                  rows={[
                    { label: t.valueLabel, value: selected.value != null ? fmtMoney(selected.value) : null },
                    ...(selected.paid_off
                      // Card is titled "Ownership" — no repeated row label.
                      ? [{ label: '', value: t.paidOffLabel }]
                      : [
                          { label: t.loanLenderLabel, value: selected.loan_lender },
                          { label: t.loanAmountLabel, value: selected.loan_amount != null ? fmtMoney(selected.loan_amount) : null },
                        ]),
                    { label: t.purchaseDateLabel, value: selected.purchase_date ? formatDateLong(selected.purchase_date, locale) : null },
                    { label: t.warrantyExpirationLabel, value: selected.warranty_expiration ? formatDateLong(selected.warranty_expiration, locale) : null },
                  ]}
                />
                {/* Assignment */}
                <DetailCard
                  title={t.assignmentHeading}
                  icon={UserCheck}
                  rows={[
                    { label: t.assignedToLabel, value: employeeName(selected.assigned_employee_id) ?? t.unassignedBadge },
                    { label: t.locationLabel, value: selected.location },
                  ]}
                />
                {/* Notes */}
                <DetailCard title={t.notesLabel} icon={StickyNote} rows={[{ label: '', value: selected.notes }]} />
                {/* Audit timestamps — reference info, so a quiet line, not a card. */}
                <Text className="px-1 text-xs text-faint">
                  {[
                    selected.created_at ? `${t.createdLabel}: ${formatDateTimeLong(selected.created_at, locale)}` : null,
                    selected.updated_at ? `${t.updatedLabel}: ${formatDateTimeLong(selected.updated_at, locale)}` : null,
                  ].filter(Boolean).join('\n')}
                </Text>
          </ScrollView>
        </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Above everything, full width — same spot as the other lists. */}
      <LocationSwitcher />
      {split ? (
        <SplitView
          listWidth={listWidth}
          list={listPane}
          detail={formOpen ? (
            // key: fresh pane per item, so the form never keeps another's scroll.
            <View key={`form-${selected?.id ?? 'new'}`} style={{ flex: 1, backgroundColor: c.card }}>
              {formContent}
              {vinScanner}
            </View>
          ) : detailVisible ? detailView : <SplitEmpty icon={Truck} text={t.splitEmpty} />}
        />
      ) : listPane}


      {!split && detailVisible ? detailView : null}
      {/* Phones: add / edit is a full-screen page over the list / detail. */}
      {!split && formOpen ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.surface, zIndex: 31, elevation: 31, paddingTop: insets.top }]}>
          {formContent}
          {vinScanner}
        </View>
      ) : null}

      {/* Full-screen photo viewer — swipe between photos, rotate to fix
         orientation (persisted). Mirrors the job-photos viewer. */}
      <RNModal
        visible={viewerPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerIndex(null)}
      >
        {/* Gesture handlers inside an RN Modal need their own root view. */}
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000', paddingLeft: insets.left, paddingRight: insets.right }}>
          <View
            style={{
              paddingTop: insets.top + 8,
              paddingHorizontal: 16,
              paddingBottom: 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            {/* Grey pills (like the zoom bar) so the controls read on any photo. X top-right, where people look. */}
            <View className="w-10" />
            <View className="px-3 py-1.5 rounded-full" style={VIEWER_PILL}>
              <Text className="text-sm font-semibold text-white">
                {viewerIndex !== null ? `${viewerIndex + 1} / ${photos.length}` : ''}
              </Text>
            </View>
            <Pressable onPress={() => setViewerIndex(null)} hitSlop={10} accessibilityLabel="Close"
              className="w-10 h-10 rounded-full items-center justify-center active:opacity-80" style={VIEWER_PILL}>
              <X size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={{ flex: 1 }}>
            <FlatList
              ref={viewerListRef}
              data={photos}
              keyExtractor={(p) => p.id}
              extraData={[photos, viewerIndex]}
              horizontal
              pagingEnabled
              scrollEnabled={!zoomed}
              // Full-size photos are heavy: keep only the visible page and its neighbours
              // mounted (the default ~21 ran iOS out of image memory → black photos).
              initialNumToRender={1}
              maxToRenderPerBatch={1}
              windowSize={3}
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={viewerIndex ?? 0}
              getItemLayout={(_, index) => ({ length: screenW, offset: screenW * index, index })}
              onMomentumScrollEnd={onViewerScrollEnd}
              renderItem={renderViewerPage}
            />
          </View>

          {/* One centered bar in thumb reach: ‹  ★ set cover  ↻ rotate  › */}
          <View style={{ alignItems: 'center', paddingBottom: insets.bottom + 12 }}>
            <View className="flex-row items-center gap-1 rounded-full px-1.5 py-1.5" style={VIEWER_PILL}>
              <Pressable onPress={() => goTo(-1)} disabled={viewerIndex === 0} hitSlop={6} accessibilityLabel="Previous"
                className="w-11 h-11 rounded-full items-center justify-center active:opacity-70" style={{ opacity: viewerIndex === 0 ? 0.3 : 1 }}>
                <ChevronLeft size={24} color="#FFFFFF" />
              </Pressable>
              {canEdit ? (
                <Pressable onPress={() => viewerPhoto && void setCover(viewerPhoto)} hitSlop={6} accessibilityLabel={t.setCoverBtn}
                  className="w-11 h-11 rounded-full items-center justify-center active:opacity-70">
                  <Star size={22} color={viewerIndex === 0 ? '#FBBF24' : '#FFFFFF'} fill={viewerIndex === 0 ? '#FBBF24' : 'none'} />
                </Pressable>
              ) : null}
              {canEdit ? (
                <Pressable onPress={rotateCurrent} hitSlop={6} accessibilityLabel="Rotate"
                  className="w-11 h-11 rounded-full items-center justify-center active:opacity-70">
                  <RotateCw size={20} color="#FFFFFF" />
                </Pressable>
              ) : null}
              <Pressable onPress={() => goTo(1)} disabled={viewerIndex === photos.length - 1} hitSlop={6} accessibilityLabel="Next"
                className="w-11 h-11 rounded-full items-center justify-center active:opacity-70" style={{ opacity: viewerIndex === photos.length - 1 ? 0.3 : 1 }}>
                <ChevronRight size={24} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </GestureHandlerRootView>
      </RNModal>

      {/* Delete confirmation — bottom sheet (one-hand friendly). */}
      <RNModal
        visible={confirmingDelete}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmingDelete(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable onPress={() => setConfirmingDelete(false)} style={sheetScrim} />
          <View
            className="bg-card rounded-3xl px-5 pt-5 mx-3 overflow-hidden"
            style={{ paddingBottom: insets.bottom + 16, ...sheetShadow }}
          >
            <Text className="text-lg font-bold text-ink">{t.deleteConfirmTitle.replace('{{name}}', selected?.name ?? '')}</Text>
            <Text className="text-sm text-muted mt-1.5">{t.deleteConfirmMsg}</Text>
            <View className="flex-row gap-3 mt-5">
              <View className="flex-1">
                <Button variant="secondary" onPress={() => setConfirmingDelete(false)} fullWidth>
                  {tc.buttons.cancel}
                </Button>
              </View>
              <View className="flex-1">
                <Button variant="danger" onPress={doDelete} loading={deleting} fullWidth>
                  {tc.buttons.delete}
                </Button>
              </View>
            </View>
          </View>
        </View>
      </RNModal>

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title={tc.filters.title}
        resetLabel={tc.filters.reset}
        onReset={resetSheet}
        canReset={filterCount > 0}
        showLabel={showResultsLabel(tc.filters, viewFiltered ? filtered.length : serverTotal)}
      >
        <FilterSection
          title={tc.filters.sortBy}
          right={<Text className="text-xs text-faint">{t.view.dir[equipmentSortCaption(view.sortBy, equipmentSortIsDesc(view.sortBy, view.sortDesc))]}</Text>}
        >
          <ChipWrap>
            {EQUIPMENT_SORT_KEYS.map((k) => {
              const selected = view.sortBy === k;
              const desc = equipmentSortIsDesc(k, selected ? view.sortDesc : null);
              return (
                <FilterChip
                  key={k}
                  label={t.view.sort[k]}
                  on={selected}
                  onPress={() => applySortTap(k)}
                  leading={selected ? (desc ? <ArrowDown size={15} color={c.primary} /> : <ArrowUp size={15} color={c.primary} />) : undefined}
                />
              );
            })}
          </ChipWrap>
          <Text className="text-xs text-faint mt-2">{sortHint}</Text>
        </FilterSection>

        <FilterSection title={tc.filters.groupBy}>
          <ChipWrap>
            {groupOptions.map((o) => (
              <FilterChip key={o.key} label={o.label} Icon={o.Icon} on={groupBy === o.key}
                onPress={() => setGroupBy(groupBy === o.key ? 'none' : o.key)} />
            ))}
          </ChipWrap>
        </FilterSection>

        <FilterSection title={t.view.expirations}>
          <ChipWrap>
            {EQUIPMENT_EXPIRY_FILTERS.map((k) => (
              <FilterChip key={k} check label={expiryLabels[k]} Icon={CalendarClock} on={view.expiry.includes(k)} onPress={() => toggleExpiry(k)} />
            ))}
          </ChipWrap>
        </FilterSection>

        <FilterSection title={t.view.assignment}>
          <Segmented<EquipmentAssigned>
            options={(['any', 'assigned', 'unassigned'] as EquipmentAssigned[]).map((k) => ({ key: k, label: t.view.assigned[k] }))}
            value={view.assigned}
            onChange={(a) => setView((v) => ({ ...v, assigned: a }))}
          />
        </FilterSection>
      </FilterSheet>
    </SafeAreaView>
  );
}
