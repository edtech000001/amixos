import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { invalidateGmailSender } from '@amixos/shared/lib/gmailSend';
import { View, Text, Pressable, Alert, TextInput, Image, Modal as RNModal, Linking, Platform, useWindowDimensions } from 'react-native';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { WEB_APP_URL } from '@/lib/webUrl';
import * as ImagePicker from 'expo-image-picker';
import {
  Building2,
  Check,
  Globe,
  User as UserIcon,
  Lock,
  LogOut,
  Briefcase,
  Users,
  Plus,
  Pencil,
  Trash2,
  Sliders,
  Cloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Bell,
  Eye,
  EyeOff,
  X,
  Contrast,
} from 'lucide-react-native';
import { hasClipboardImage, readClipboardImageToFile, type PhotoSource } from '@/lib/clipboardPhoto';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { useApp } from '@/lib/AppContext';
import { useAuthStore } from '@/lib/auth/store';
import { isValidEmail } from '@amixos/shared/lib/validation';
import { pathFromPublicUrl, PUBLIC_ASSETS_BUCKET } from '@amixos/shared/lib/storageUrls';
import { logAudit } from '@amixos/shared/lib/audit';
import { PASSWORD_MIN_LENGTH, passwordMeetsPolicy, classifyPasswordError } from '@amixos/shared/lib/passwordErrors';
import { InvoiceDesigner } from './InvoiceDesigner';
import { normalizeBundle, activeBundleConfig, invoiceDefaultLanguage, setBundleDefaultLanguage, DEFAULT_INVOICE_START_NUMBER, type InvoiceThemeBundle, type InvoiceBranding, type InvoiceLang } from '@amixos/shared/lib/invoiceTemplate';
import { formatPhoneInput } from '@amixos/shared/lib/format';
import { usStateName } from '@amixos/shared/lib/usStates';
import { INVOICE_EMAIL_TOKENS } from '@amixos/shared/lib/invoiceEmail';
import { roleLabel } from '@amixos/shared/lib/permissions';
import { createSupabaseClient } from '@/lib/supabase';
import { Input, Button, Modal, Toggle, Select, DatePicker } from '@amixos/shared/ui';
import {
  DAY_KEYS,
  DEFAULT_OPERATING_HOURS,
  normalizeOperatingHours,
  type OperatingHours,
} from '@amixos/shared/lib/operatingHours';
import { linkGoogleContacts } from '@/lib/oauth';
import { getApiBaseUrl, getJwt } from '@/lib/apiClient';
import { useGoogleSyncBanner } from '@amixos/shared/lib/googleSyncBanner';
import { PricingModal } from '@/components/PricingModal';
import { AccountDangerZone } from '@/components/AccountDangerZone';
import { UbicacionesSection } from '@/components/UbicacionesSection';
import {
  isInTrial,
  isTrialExpired,
  trialDaysLeft,
  activePlanKey,
  type SubscriptionInfo,
} from '@amixos/shared/lib/subscription';
import { PLANS } from '@amixos/shared/lib/plans';
import { useSettingsSaveAction, useSettingsStatusReporter } from '@/components/SettingsPageWrapper';
import { moveTemplate, parseFieldConfig, primaryFieldLabel, localizeTemplates } from '@amixos/shared/lib/fieldTemplates';
import { diffById, isDirty, isTempId, newTempId } from '@amixos/shared/lib/draftList';
import {
  JOB_ALERT_COLORS,
  JOB_ALERT_STYLE,
  normalizeJobAlertThresholds,
  type JobAlertColor,
  type JobAlertThresholds,
} from '@amixos/shared/lib/jobAlerts';
import { parseHiddenFields, JOB_FIELDS_ALWAYS_SHOWN, parseJobLayout, fieldsInSection, JOB_LAYOUT_SECTIONS, type JobFieldEntry, type JobLayoutSection } from '@amixos/shared/lib/jobSections';
import { sameFieldMap } from '@amixos/shared/lib/fieldMaps';
import {
  CLIENT_FIELD_SECTIONS,
  CLIENT_FIELDS_ALWAYS_SHOWN,
  CLIENT_SECTION_FIELDS,
  parseClientLayout,
  clientFieldsInSection,
  type ClientFieldSection,
} from '@amixos/shared/lib/clientFieldSections';
import {
  EMPLOYEE_FIELD_SECTIONS,
  EMPLOYEE_FIELDS_ALWAYS_SHOWN,
  EMPLOYEE_SECTION_FIELDS,
  parseEmployeeLayout,
  employeeFieldsInSection,
  type EmployeeFieldSection,
} from '@amixos/shared/lib/employeeFieldSections';
import {
  INVOICE_FIELD_SECTIONS,
  INVOICE_FIELDS_ALWAYS_SHOWN,
  INVOICE_SECTION_FIELDS,
  parseInvoiceLayout,
  invoiceFieldsInSection,
  type InvoiceFieldSection,
} from '@amixos/shared/lib/invoiceFieldSections';
import type { FieldEntry } from '@amixos/shared/lib/fieldLayout';

// Settings-only labels for the layout section headers (the form draws its own).
const JOB_SECTION_LABELS: Record<JobLayoutSection, { es: string; en: string }> = {
  general: { es: 'General', en: 'General' },
  location: { es: 'Ubicación', en: 'Location' },
  schedule: { es: 'Horario', en: 'Schedule' },
  workers: { es: 'Trabajadores', en: 'Workers' },
  notes: { es: 'Notas', en: 'Notes' },
  additional: { es: 'Detalles adicionales', en: 'Additional details' },
};

const CLIENT_SECTION_LABELS: Record<ClientFieldSection, { es: string; en: string }> = {
  general: { es: 'General', en: 'General' },
  contact: { es: 'Contacto', en: 'Contact' },
  location: { es: 'Ubicación', en: 'Location' },
  notes: { es: 'Notas', en: 'Notes' },
  additional: { es: 'Detalles adicionales', en: 'Additional details' },
};

const EMPLOYEE_SECTION_LABELS: Record<EmployeeFieldSection, { es: string; en: string }> = {
  general: { es: 'General', en: 'General' },
  contact: { es: 'Contacto', en: 'Contact' },
  employment: { es: 'Empleo', en: 'Employment' },
  location: { es: 'Ubicación', en: 'Location' },
  emergency: { es: 'Emergencia', en: 'Emergency' },
  additional: { es: 'Detalles adicionales', en: 'Additional details' },
};

const INVOICE_SECTION_LABELS: Record<InvoiceFieldSection, { es: string; en: string }> = {
  general: { es: 'General', en: 'General' },
  notes: { es: 'Notas', en: 'Notes' },
  additional: { es: 'Detalles adicionales', en: 'Additional details' },
};

// Standard field keys for each entity, flattened in section order. These drive
// the grouped layout (which built-ins exist + their default home section).
const CLIENT_STANDARD_KEYS = CLIENT_FIELD_SECTIONS.flatMap((s) => CLIENT_SECTION_FIELDS[s]);
const EMPLOYEE_STANDARD_KEYS = EMPLOYEE_FIELD_SECTIONS.flatMap((s) => EMPLOYEE_SECTION_FIELDS[s]);
const INVOICE_STANDARD_KEYS = INVOICE_FIELD_SECTIONS.flatMap((s) => INVOICE_SECTION_FIELDS[s]);
import { SortableList } from '@/components/SortableList';
import { useRouter } from 'expo-router';
import { ChevronUp, ChevronDown, ChevronRight, Palette, Sparkles, GripVertical, FolderInput, CreditCard, ExternalLink, Send } from 'lucide-react-native';

import { fetchAllById } from '@amixos/shared/lib/supabaseFetch';
import { useSheetSides } from '@amixos/shared/ui/useSheetSides';
type FieldType = 'text' | 'note' | 'number' | 'date' | 'boolean' | 'select';

interface FieldTemplate {
  id: string;
  field_key: string;
  field_label: string;
  field_label_es: string | null;
  field_label_en: string | null;
  field_type: FieldType;
  field_options: string[] | null;
  required: boolean;
  sort_order: number;
  field_config: { integerOnly?: boolean; multi?: boolean; thousands?: boolean } | null;
}

const PIPELINE_STEP_KEYS = [
  'proposal', 'sent', 'accepted', 'scheduled', 'in_progress', 'completed', 'invoiced',
] as const;

const DEFAULT_CLIENT_FIELD_KEYS = [
  'first_name', 'last_name', 'company', 'phone_cell', 'phone_office',
  'email_office', 'email_home', 'address', 'city', 'state', 'zip_code',
] as const;

const DEFAULT_EMPLOYEE_FIELD_KEYS = [
  'first_name', 'last_name', 'check_name', 'phone', 'email',
  'hire_date', 'birthday',
  'pay_type', 'pay_rate',
  'address', 'city', 'state', 'zip_code',
  'emergency_contact_name', 'emergency_contact_phone',
] as const;

// Standard job fields exposed to the settings UI. `title` is omitted on
// purpose — a job without a title isn't usable.
const DEFAULT_JOB_FIELD_KEYS = [
  'client_id', 'priority', 'description',
  'job_address', 'job_city', 'job_state', 'coordinates',
  'scheduled_date', 'time_start', 'total_hours',
  'assigned_workers', 'worker_notes', 'internal_notes',
] as const;

const toKey = (label: string) =>
  label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

// ─── Shared helpers ───────────────────────────────────────────────────────
function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <View className="flex-row items-start gap-3">
      <View className="w-9 h-9 rounded-xl bg-primary/10 items-center justify-center mt-0.5">
        {icon}
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-ink">{title}</Text>
        <Text className="text-xs text-muted mt-0.5">{subtitle}</Text>
      </View>
    </View>
  );
}

/**
 * Save result for a settings section.
 *
 * Inside a SettingsPageWrapper this renders NOTHING here and hands the message
 * to the wrapper, which shows it under the header next to the Save button.
 * It used to render inline at the bottom of the section: on any page taller
 * than the screen you tapped Save in the top-right and saw no confirmation at
 * all unless you thought to scroll down and look for it.
 *
 * Outside a wrapper (a section embedded elsewhere) it still renders inline,
 * so no call site loses its feedback.
 */
function StatusMsg({ msg }: { msg: { text: string; isError: boolean } | null }) {
  const report = useSettingsStatusReporter();
  useEffect(() => {
    if (!report) return;
    report(msg);
    // Clear on unmount so a message cannot outlive the screen that produced it.
    return () => report(null);
  }, [report, msg?.text, msg?.isError]);

  if (report) return null;
  if (!msg) return null;
  return (
    <View
      className={`rounded-xl px-4 py-3 ${
        msg.isError
          ? 'bg-red-500/10 border border-red-100'
          : 'bg-green-500/10 border border-green-100'
      }`}
    >
      <Text className={`text-sm ${msg.isError ? 'text-red-600' : 'text-green-700'}`}>
        {msg.text}
      </Text>
    </View>
  );
}

// ─── Business section ─────────────────────────────────────────────────────
const BUSINESS_US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA',
  'ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK',
  'OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
];

function GroupLabel({ children }: { children: string }) {
  return <Text className="text-xs font-semibold text-faint uppercase mt-2">{children}</Text>;
}

// Shared legend for the field-config lists (Clientes / Trabajos / Empleados /
// Facturas). One tidy left-aligned column — each control on its own row with a
// fixed-width icon gutter so the labels line up. Explains all three row
// controls (drag handle, eye = show/hide, switch = required).
function FieldListLegend() {
  const { locale } = useLang();
  const c = useThemeColors();
  const en = locale === 'en';
  const rows: { icon: React.ReactNode; text: string }[] = [
    {
      icon: <GripVertical size={13} color={c.faint} />,
      text: en ? 'Hold a row to reorder' : 'Mantén presionada una fila para mover',
    },
    {
      icon: <Eye size={13} color={c.faint} />,
      text: en ? 'Tap the eye to show or hide a field' : 'Toca el ojo para mostrar u ocultar un campo',
    },
    {
      icon: (
        <View className="w-7 h-4 rounded-full bg-primary flex-row items-center justify-end px-0.5">
          <View className="w-3 h-3 rounded-full bg-card" />
        </View>
      ),
      text: en ? 'Switch makes the field required' : 'El interruptor lo hace obligatorio',
    },
  ];
  return (
    <View className="gap-1.5 px-1">
      {rows.map((r, i) => (
        <View key={i} className="flex-row items-center gap-2">
          <View className="w-7 items-center">{r.icon}</View>
          <Text className="text-[11px] text-faint">{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

export function BusinessSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;

  const [name, setName] = useState(business?.name ?? '');
  const [email, setEmail] = useState(business?.email ?? '');
  const [phone, setPhone] = useState(business?.phone ?? '');
  const [website, setWebsite] = useState(business?.website ?? '');
  const [address, setAddress] = useState(business?.address ?? '');
  const [city, setCity] = useState(business?.city ?? '');
  const [usState, setUsState] = useState(business?.state ?? '');
  const [zip, setZip] = useState(business?.postal_code ?? '');
  const [taxId, setTaxId] = useState(business?.tax_id ?? '');
  const [license, setLicense] = useState(business?.license_number ?? '');
  const [coiAgentName, setCoiAgentName] = useState(business?.policy_agents?.coi?.name ?? '');
  const [coiAgentEmail, setCoiAgentEmail] = useState(business?.policy_agents?.coi?.email ?? '');
  const [wcAgentName, setWcAgentName] = useState(business?.policy_agents?.workcomp?.name ?? '');
  const [wcAgentEmail, setWcAgentEmail] = useState(business?.policy_agents?.workcomp?.email ?? '');
  const [operatingHours, setOperatingHours] = useState<OperatingHours>(
    normalizeOperatingHours(business?.operating_hours) ?? DEFAULT_OPERATING_HOURS,
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoViewerOpen, setLogoViewerOpen] = useState(false);
  // Viewer backdrop: dark by default; toggle to white so dark/black logos
  // (which vanish on a dark backdrop) are visible.
  const [logoViewerLight, setLogoViewerLight] = useState(false);

  // Logo upload is immediate (pick → upload → persist → refetch), separate
  // from the form's save pill — same flow + bucket path as onboarding.
  // Probed on mount — the Paste button only appears when the clipboard
  // actually holds an image, so it never sits there dead.
  const [canPasteLogo, setCanPasteLogo] = useState(false);
  useEffect(() => { void hasClipboardImage().then(setCanPasteLogo); }, []);

  const pickAndUploadLogo = async (source: PhotoSource = 'library') => {
    if (!business) return;
    let asset: { uri: string; fileSize?: number | null; mimeType?: string | null } | undefined;
    if (source === 'paste') {
      // A logo copied off a website or a designer's email — no save-first step.
      const uri = await readClipboardImageToFile();
      if (!uri) return;
      asset = { uri, mimeType: 'image/jpeg' };
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { setMsg({ text: t.business.logoError, isError: true }); return; }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
      });
      if (result.canceled) return;
      asset = result.assets?.[0];
    }
    if (!asset) return;
    if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) {
      setMsg({ text: t.business.logoSizeError, isError: true });
      return;
    }
    setUploadingLogo(true);
    setMsg(null);
    try {
      const blob = await fetch(asset.uri).then((r) => r.blob());
      const arrayBuffer = await new Response(blob).arrayBuffer();
      const ext = (asset.uri.split('.').pop() || 'jpg').toLowerCase();
      // Business-scoped folder so only this business can overwrite/delete it
      // (155 policy).
      const path = `logos/${business.id}/${Date.now()}.${ext}`;
      const contentType = asset.mimeType || `image/${ext === 'jpg' ? 'jpeg' : ext}`;
      const { error: upErr } = await supabase.storage
        .from('business-assets')
        .upload(path, arrayBuffer, { upsert: true, contentType });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('business-assets').getPublicUrl(path);
      const { error: updErr } = await supabase.from('businesses').update({ logo_url: data.publicUrl }).eq('id', business.id);
      if (updErr) throw updErr;
      await refetchBusiness();
    } catch {
      setMsg({ text: t.business.logoError, isError: true });
    } finally {
      setUploadingLogo(false);
    }
  };

  // Remove the logo: delete the storage object (best-effort) then clear logo_url.
  const removeLogo = () => {
    if (!business?.logo_url) return;
    Alert.alert(t.business.logoLabel, t.business.logoRemoveConfirm, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      {
        text: t.business.logoRemoveBtn,
        style: 'destructive',
        onPress: async () => {
          if (!business) return;
          setUploadingLogo(true);
          setMsg(null);
          try {
            const path = pathFromPublicUrl(business.logo_url);
            if (path) {
              await supabase.storage.from(PUBLIC_ASSETS_BUCKET).remove([path]);
            }
            const { error: updErr } = await supabase.from('businesses').update({ logo_url: null }).eq('id', business.id);
            if (updErr) throw updErr;
            await refetchBusiness();
          } catch {
            setMsg({ text: t.business.logoError, isError: true });
          } finally {
            setUploadingLogo(false);
          }
        },
      },
    ]);
  };

  useEffect(() => {
    if (!business) return;
    setName(business.name ?? '');
    setEmail(business.email ?? '');
    setPhone(business.phone ?? '');
    setWebsite(business.website ?? '');
    setAddress(business.address ?? '');
    setCity(business.city ?? '');
    setUsState(business.state ?? '');
    setZip(business.postal_code ?? '');
    setTaxId(business.tax_id ?? '');
    setLicense(business.license_number ?? '');
    setCoiAgentName(business.policy_agents?.coi?.name ?? '');
    setCoiAgentEmail(business.policy_agents?.coi?.email ?? '');
    setWcAgentName(business.policy_agents?.workcomp?.name ?? '');
    setWcAgentEmail(business.policy_agents?.workcomp?.email ?? '');
    setOperatingHours(normalizeOperatingHours(business.operating_hours) ?? DEFAULT_OPERATING_HOURS);
  }, [business]);

  const onSave = async () => {
    if (!business) return;
    if (email.trim() && !isValidEmail(email)) {
      setMsg({ text: full.common.validation.invalidEmail, isError: true });
      return;
    }
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from('businesses')
      .update({
        name,
        email: email.trim() || null,
        phone: phone.trim() || null,
        website: website.trim() || null,
        address: address.trim() || null,
        city: city.trim() || null,
        state: usState || null,
        postal_code: zip.trim() || null,
        tax_id: taxId.trim() || null,
        license_number: license.trim() || null,
        policy_agents: {
          coi: { name: coiAgentName.trim(), email: coiAgentEmail.trim() },
          workcomp: { name: wcAgentName.trim(), email: wcAgentEmail.trim() },
        },
        operating_hours: operatingHours,
      })
      .eq('id', business.id);
    // Refetch before clearing `saving` so `dirty` clears while the pill is
    // still disabled (prevents the pill re-appearing for a stray second tap).
    if (!error) {
      void logAudit(supabase, business.id, 'business.updated', 'business', business.id, { name });
      await refetchBusiness();
    }
    setMsg({
      text: error ? t.business.saveError : t.business.saveSuccess,
      isError: !!error,
    });
    setSaving(false);
  };

  // Full state names for display — the DB keeps the 2-letter code.
  const stateOptions = [
    { value: '', label: '—' },
    ...BUSINESS_US_STATES.map((s) => ({ value: s, label: usStateName(s, locale) })),
  ];

  // Surface the save action to the page header (top-right pill) like the
  // other settings sections, instead of a bottom button. Dirty = any field
  // differs from what's currently persisted on the business.
  const dirty =
    name !== (business?.name ?? '') ||
    email !== (business?.email ?? '') ||
    phone !== (business?.phone ?? '') ||
    website !== (business?.website ?? '') ||
    address !== (business?.address ?? '') ||
    city !== (business?.city ?? '') ||
    usState !== (business?.state ?? '') ||
    zip !== (business?.postal_code ?? '') ||
    taxId !== (business?.tax_id ?? '') ||
    license !== (business?.license_number ?? '') ||
    coiAgentName !== (business?.policy_agents?.coi?.name ?? '') ||
    coiAgentEmail !== (business?.policy_agents?.coi?.email ?? '') ||
    wcAgentName !== (business?.policy_agents?.workcomp?.name ?? '') ||
    wcAgentEmail !== (business?.policy_agents?.workcomp?.email ?? '') ||
    JSON.stringify(operatingHours) !==
      JSON.stringify(normalizeOperatingHours(business?.operating_hours) ?? DEFAULT_OPERATING_HOURS);
  useSettingsSaveAction({ dirty, saving, onSave });

  return (
    <View className="gap-5">
      <View className="bg-card rounded-2xl border border-border-soft p-5 gap-4">
        <SectionHeader
          icon={<Building2 size={18} color={c.primary} />}
          title={t.business.heading}
          subtitle={t.business.subtitle}
        />

        {/* Logo — centered, `contain` so round/wide logos aren't clipped.
           Uploads immediately on pick. */}
        <View className="items-center gap-3 py-1">
          {business?.logo_url ? (
            <Pressable onPress={() => setLogoViewerOpen(true)}>
              <Image source={{ uri: business.logo_url }} className="w-32 h-32 rounded-2xl bg-surface" resizeMode="contain" />
            </Pressable>
          ) : (
            <View className="w-32 h-32 rounded-2xl bg-border-soft items-center justify-center">
              <Building2 size={40} color={c.faint} />
            </View>
          )}
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => void pickAndUploadLogo('library')}
              disabled={uploadingLogo}
              className={`px-3.5 py-1.5 rounded-xl ${uploadingLogo ? 'bg-primary/5' : 'bg-primary/10 active:bg-primary/20'}`}
            >
              <Text className="text-sm font-semibold text-primary">
                {uploadingLogo ? t.business.logoUploading : (business?.logo_url ? t.business.logoChangeBtn : t.business.logoUploadBtn)}
              </Text>
            </Pressable>
            {canPasteLogo && !uploadingLogo ? (
              <Pressable
                onPress={() => void pickAndUploadLogo('paste')}
                className="px-3.5 py-1.5 rounded-xl bg-primary/10 active:bg-primary/20"
              >
                <Text className="text-sm font-semibold text-primary">{full.dashboard.jobs.detail.photos.pastePhoto}</Text>
              </Pressable>
            ) : null}
            {business?.logo_url && !uploadingLogo && (
              <Pressable
                onPress={removeLogo}
                className="px-3.5 py-1.5 rounded-xl active:bg-red-500/10"
              >
                <Text className="text-sm font-semibold text-red-500">{t.business.logoRemoveBtn}</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Full-screen logo viewer — tap the logo to zoom; tap anywhere / the X
           to close. Explicit dark backdrop via style (reliable full-screen
           dim) + statusBarTranslucent so it covers the status bar too. */}
        <RNModal
          visible={logoViewerOpen}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setLogoViewerOpen(false)}
        >
          <Pressable
            onPress={() => setLogoViewerOpen(false)}
            className="items-center justify-center px-8"
            style={{ flex: 1, backgroundColor: logoViewerLight ? '#FFFFFF' : 'rgba(0,0,0,0.92)' }}
          >
            {/* Background toggle (dark ⇄ white) for dark logos. */}
            <Pressable
              onPress={() => setLogoViewerLight((v) => !v)}
              hitSlop={12}
              style={{ position: 'absolute', top: 56, left: 20 }}
            >
              <Contrast size={24} color={logoViewerLight ? '#111827' : '#FFFFFF'} />
            </Pressable>
            <Pressable
              onPress={() => setLogoViewerOpen(false)}
              hitSlop={12}
              style={{ position: 'absolute', top: 56, right: 20 }}
            >
              <X size={26} color={logoViewerLight ? '#111827' : '#FFFFFF'} />
            </Pressable>
            {business?.logo_url ? (
              <Image source={{ uri: business.logo_url }} style={{ width: '85%', height: '55%' }} resizeMode="contain" />
            ) : null}
          </Pressable>
        </RNModal>

        <Input label={t.business.nameLabel} value={name} onChangeText={setName} autoCapitalize="words" />

        <GroupLabel>{t.business.contactHeading}</GroupLabel>
        <Input
          label={t.business.emailLabel}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Input
          label={t.business.phoneLabel}
          value={formatPhoneInput(phone)}
          onChangeText={v => setPhone(formatPhoneInput(v))}
          keyboardType="phone-pad"
        />
        <Input
          label={t.business.websiteLabel}
          value={website}
          onChangeText={setWebsite}
          autoCapitalize="none"
        />

        <GroupLabel>{t.business.addressHeading}</GroupLabel>
        <Input label={t.business.addressLabel} value={address} onChangeText={setAddress} autoCapitalize="words" />
        <Input label={t.business.cityLabel} value={city} onChangeText={setCity} autoCapitalize="words" />
        <Select label={t.business.stateLabel} value={usState} onValueChange={setUsState} options={stateOptions} />
        <Input label={t.business.zipLabel} value={zip} onChangeText={v => setZip(v.replace(/[^0-9]/g, '').slice(0, 5))} keyboardType="number-pad" />

        <GroupLabel>{t.business.legalHeading}</GroupLabel>
        <Input label={t.business.taxIdLabel} value={taxId} onChangeText={setTaxId} />
        <Input label={t.business.licenseLabel} value={license} onChangeText={setLicense} />

        {/* Insurance agent contacts — feed the client "Enviar póliza" request emails. */}
        <GroupLabel>{t.business.policyAgentsHeading}</GroupLabel>
        <Text className="text-xs text-faint -mt-2">{t.business.policyAgentsHint}</Text>
        <Text className="text-xs font-semibold text-muted">{t.business.coiAgentLabel}</Text>
        <Input label={t.business.agentNameLabel} value={coiAgentName} onChangeText={setCoiAgentName} autoCapitalize="words" />
        <Input label={t.business.agentEmailLabel} value={coiAgentEmail} onChangeText={setCoiAgentEmail} autoCapitalize="none" keyboardType="email-address" />
        <Text className="text-xs font-semibold text-muted">{t.business.workcompAgentLabel}</Text>
        <Text className="text-xs text-faint -mt-2">{t.business.workcompFallbackHint}</Text>
        <Input label={t.business.agentNameLabel} value={wcAgentName} onChangeText={setWcAgentName} autoCapitalize="words" />
        <Input label={t.business.agentEmailLabel} value={wcAgentEmail} onChangeText={setWcAgentEmail} autoCapitalize="none" keyboardType="email-address" />

        <GroupLabel>{t.business.operatingHoursHeading}</GroupLabel>
        <Text className="text-xs text-faint -mt-2">{t.business.operatingHoursSub}</Text>
        <View>
          {DAY_KEYS.map((dk) => {
            const d = operatingHours[dk];
            const setDay = (patch: Partial<typeof d>) =>
              setOperatingHours((prev) => ({ ...prev, [dk]: { ...prev[dk], ...patch } }));
            return (
              <View key={dk} className="flex-row items-center py-2.5">
                <Text className="w-24 text-sm text-ink">{t.business.days[dk]}</Text>
                <Toggle value={d.enabled} onValueChange={(v) => setDay({ enabled: v })} />
                <View className="flex-1" />
                {d.enabled ? (
                  <View className="flex-row items-center gap-1.5">
                    <DatePicker variant="ghost" mode="time" value={d.start} onChange={(v) => setDay({ start: v })} />
                    <Text className="text-faint text-sm">–</Text>
                    <DatePicker variant="ghost" mode="time" value={d.end} onChange={(v) => setDay({ end: v })} />
                  </View>
                ) : (
                  <Text className="text-sm text-faint">{t.business.closedLabel}</Text>
                )}
              </View>
            );
          })}
        </View>
      </View>

      <StatusMsg msg={msg} />

      {/* Locations / branches — managed inline under Negocio (not its own screen). */}
      <UbicacionesSection />
    </View>
  );
}

// ─── Facturas section — default due window + terms (moved out of Negocio) ──
export function FacturasSection() {
  const router = useRouter();
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;

  const tNew = full.dashboard.invoices.new;
  const secLabel = (s: InvoiceFieldSection) => (locale === 'en' ? INVOICE_SECTION_LABELS[s].en : INVOICE_SECTION_LABELS[s].es);

  // Standard invoice field labels (keyed) — section/order now come from the
  // grouped layout. The new/edit invoice form enforces the required flags.
  const FIELD_LABELS: Record<string, string> = {
    invoice_number: tNew.invoiceNumberLabel,
    client: tNew.clientsLabel,
    issue_date: tNew.issueDateLabel,
    due_date: tNew.dueDateLabel,
    notes: tNew.notesLabel,
  };

  // Draft-until-save: working copy + db snapshot for every batched field.
  const [dueDays, setDueDays] = useState(
    business?.invoice_due_days != null ? String(business.invoice_due_days) : '',
  );
  const [dbDueDays, setDbDueDays] = useState(
    business?.invoice_due_days != null ? String(business.invoice_due_days) : '',
  );
  const [notes, setNotes] = useState(business?.invoice_notes_default ?? '');
  const [dbNotes, setDbNotes] = useState(business?.invoice_notes_default ?? '');
  const startNumInit = String(business?.invoice_start_number ?? DEFAULT_INVOICE_START_NUMBER);
  const [startNumber, setStartNumber] = useState(startNumInit);
  const [dbStartNumber, setDbStartNumber] = useState(startNumInit);
  const taxRateInit = business?.invoice_tax_rate ? String(business.invoice_tax_rate) : '';
  const [taxRate, setTaxRate] = useState(taxRateInit);
  const [dbTaxRate, setDbTaxRate] = useState(taxRateInit);
  const [qtyField, setQtyField] = useState(business?.invoice_qty_field ?? '');
  const [dbQtyField, setDbQtyField] = useState(business?.invoice_qty_field ?? '');
  // Job custom fields — options for the "quantity field" picker.
  const [jobFields, setJobFields] = useState<{ field_key: string; field_label: string }[]>([]);
  useEffect(() => {
    if (!business) return;
    void supabase.from('job_field_templates').select('field_key, field_label, field_label_es, field_label_en').eq('business_id', business.id).order('sort_order')
      .then(({ data }: { data: { field_key: string; field_label: string }[] | null }) => setJobFields(localizeTemplates(data ?? [], locale)));
  }, [business?.id, locale]); // eslint-disable-line react-hooks/exhaustive-deps
  const [emailSubject, setEmailSubject] = useState(business?.invoice_email_subject ?? '');
  const [dbEmailSubject, setDbEmailSubject] = useState(business?.invoice_email_subject ?? '');
  const [emailBody, setEmailBody] = useState(business?.invoice_email_body ?? '');
  // Chip taps insert {{tokens}} at the last known cursor position, tracked
  // via onSelectionChange (null = field never touched → append at the end).
  // We don't force the caret back afterwards — controlled `selection` on RN
  // TextInput is unreliable — so consecutive taps chain via the stored pos.
  const emailSelRef = useRef<{ subject: { s: number; e: number } | null; body: { s: number; e: number } | null }>({ subject: null, body: null });
  const insertEmailToken = (field: 'subject' | 'body', token: string) => {
    const value = field === 'subject' ? emailSubject : emailBody;
    const set = field === 'subject' ? setEmailSubject : setEmailBody;
    const sel = emailSelRef.current[field];
    const start = sel ? Math.min(sel.s, value.length) : value.length;
    const end = sel ? Math.min(sel.e, value.length) : value.length;
    set(value.slice(0, start) + token + value.slice(end));
    const pos = start + token.length;
    emailSelRef.current[field] = { s: pos, e: pos };
  };
  const emailTokenChips = (field: 'subject' | 'body') => (
    <View className="flex-row flex-wrap gap-1.5 mt-1.5">
      {INVOICE_EMAIL_TOKENS.map(tok => {
        const label = locale === 'en' ? tok.en : tok.es;
        return (
          <Pressable
            key={tok.key}
            onPress={() => insertEmailToken(field, label)}
            className="rounded-full bg-primary/15 px-2.5 py-1 active:opacity-70"
          >
            <Text className="text-[11px] font-mono text-primary">{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
  const [dbEmailBody, setDbEmailBody] = useState(business?.invoice_email_body ?? '');
  const [emailDelivery, setEmailDelivery] = useState(business?.invoice_email_delivery || 'pdf');
  const [dbEmailDelivery, setDbEmailDelivery] = useState(business?.invoice_email_delivery || 'pdf');
  const [required, setRequired] = useState<Record<string, boolean>>(
    business?.invoice_field_required ?? {},
  );
  const [dbRequired, setDbRequired] = useState<Record<string, boolean>>(
    business?.invoice_field_required ?? {},
  );
  const [localOrder, setLocalOrder] = useState<string[]>(
    Array.isArray(business?.invoice_field_order) ? (business!.invoice_field_order as string[]) : [],
  );
  const [dbOrder, setDbOrder] = useState<string[]>(
    Array.isArray(business?.invoice_field_order) ? (business!.invoice_field_order as string[]) : [],
  );
  // Grouped section layout (section + within-section order).
  const [localLayout, setLocalLayout] = useState<FieldEntry<InvoiceFieldSection>[]>(
    Array.isArray(business?.invoice_field_layout) ? (business!.invoice_field_layout as FieldEntry<InvoiceFieldSection>[]) : [],
  );
  const [dbLayout, setDbLayout] = useState<FieldEntry<InvoiceFieldSection>[]>(
    Array.isArray(business?.invoice_field_layout) ? (business!.invoice_field_layout as FieldEntry<InvoiceFieldSection>[]) : [],
  );
  // Per-field show/hide (eye toggle). Part of the draft — flipping it only edits
  // local state; persisted by the shared save action (onSave).
  const [hidden, setHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.invoice_field_hidden));
  const [dbHidden, setDbHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.invoice_field_hidden));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const [templates, setTemplates] = useState<FieldTemplate[]>([]);
  const [dbTemplates, setDbTemplates] = useState<FieldTemplate[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FieldTemplate | null>(null);

  useEffect(() => {
    if (!business) return;
    const d = business.invoice_due_days != null ? String(business.invoice_due_days) : '';
    setDueDays(d); setDbDueDays(d);
    const n = business.invoice_notes_default ?? '';
    setNotes(n); setDbNotes(n);
    const sn = String(business.invoice_start_number ?? DEFAULT_INVOICE_START_NUMBER);
    setStartNumber(sn); setDbStartNumber(sn);
    const tx = business.invoice_tax_rate ? String(business.invoice_tax_rate) : '';
    setTaxRate(tx); setDbTaxRate(tx);
    const qf = business.invoice_qty_field ?? '';
    setQtyField(qf); setDbQtyField(qf);
    const esub = business.invoice_email_subject ?? '';
    setEmailSubject(esub); setDbEmailSubject(esub);
    const ebody = business.invoice_email_body ?? '';
    setEmailBody(ebody); setDbEmailBody(ebody);
    const edel = business.invoice_email_delivery || 'pdf';
    setEmailDelivery(edel); setDbEmailDelivery(edel);
    const r = business.invoice_field_required ?? {};
    setRequired(r); setDbRequired(r);
    const o = Array.isArray(business.invoice_field_order) ? (business.invoice_field_order as string[]) : [];
    setLocalOrder(o); setDbOrder(o);
    const lay = Array.isArray(business.invoice_field_layout) ? (business.invoice_field_layout as FieldEntry<InvoiceFieldSection>[]) : [];
    setLocalLayout(lay); setDbLayout(lay);
    const h = parseHiddenFields(business.invoice_field_hidden);
    setHidden(h); setDbHidden(h);
  }, [business]);

  const toggleHidden = (key: string) => {
    setHidden((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key]; else next[key] = true;
      return next;
    });
    setMsg(null);
  };

  const loadTemplates = useCallback(async () => {
    if (!business) return;
    const { data } = await supabase
      .from('invoice_field_templates')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order');
    const fetched = (data as FieldTemplate[] | null) ?? [];
    setTemplates(fetched);
    setDbTemplates(fetched);
  }, [business, supabase]);

  useEffect(() => {
    if (!business) return;
    void loadTemplates();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const toggleRequired = (key: string) => {
    setRequired((prev) => ({ ...prev, [key]: !prev[key] }));
    setMsg(null);
  };

  const removeTemplate = (id: string) => {
    Alert.alert('', t.invoices.confirmDeleteField, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      {
        text: full.common.buttons.delete,
        style: 'destructive',
        onPress: () => {
          setTemplates((prev) => prev.filter((tpl) => tpl.id !== id));
          setLocalOrder((prev) => prev.filter((k) => k !== `custom:${id}`));
        },
      },
    ]);
  };

  // Local-only template insert/update from the modal.
  const onTemplateSubmit = (data: {
    field_label: string;
    field_label_es: string | null;
    field_label_en: string | null;
    field_type: FieldType;
    field_options: string[] | null;
    required: boolean;
    field_key: string;
    field_config: { integerOnly?: boolean; multi?: boolean; thousands?: boolean };
  }) => {
    if (editing) {
      setTemplates((prev) =>
        prev.map((tpl) =>
          tpl.id === editing.id
            ? { ...tpl, field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en, field_type: data.field_type, field_options: data.field_options, required: data.required, field_config: data.field_config }
            : tpl,
        ),
      );
    } else {
      const newTpl: FieldTemplate = {
        id: newTempId(),
        field_key: data.field_key,
        field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en,
        field_type: data.field_type,
        field_options: data.field_options,
        required: data.required,
        sort_order: templates.length,
        field_config: data.field_config,
      };
      setTemplates((prev) => [...prev, newTpl]);
      setLocalOrder((prev) => prev.includes(`custom:${newTpl.id}`) ? prev : [...prev, `custom:${newTpl.id}`]);
    }
    setModalOpen(false);
  };

  // One save covers everything on the page: due window, terms, required
  // flags, templates (diff), and the unified field order.
  const onSave = async () => {
    if (!business) return;
    const trimmed = dueDays.trim();
    const days = trimmed === '' ? null : Number(trimmed);
    if (days != null && (!Number.isInteger(days) || days < 0)) {
      setMsg({ text: t.invoices.saveError, isError: true });
      return;
    }
    // Starting invoice number: positive integer; empty falls back to the default.
    const startTrim = startNumber.trim();
    const startNum = startTrim === '' ? DEFAULT_INVOICE_START_NUMBER : Number(startTrim);
    if (!Number.isInteger(startNum) || startNum < 1) {
      setMsg({ text: t.invoices.saveError, isError: true });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const ops = diffById(dbTemplates, templates);
      const tempToReal: Record<string, string> = {};

      if (ops.inserts.length > 0) {
        const rows = ops.inserts.map((tpl, i) => ({
          business_id: business.id,
          field_key: tpl.field_key,
          field_label: tpl.field_label, field_label_es: tpl.field_label_es, field_label_en: tpl.field_label_en,
          field_type: tpl.field_type,
          field_options: tpl.field_options,
          required: tpl.required,
          sort_order: dbTemplates.length + i,
          field_config: tpl.field_config ?? {},
        }));
        const { data: created, error } = await supabase
          .from('invoice_field_templates').insert(rows).select();
        if (error) throw error;
        ops.inserts.forEach((tmp, i) => {
          const realId = (created as { id: string }[] | null)?.[i]?.id;
          if (realId) tempToReal[tmp.id] = realId;
        });
      }
      for (const u of ops.updates) {
        const { id, ...rest } = u;
        const { error } = await supabase.from('invoice_field_templates').update(rest).eq('id', id);
        if (error) throw error;
      }
      if (ops.deletes.length > 0) {
        const { error } = await supabase.from('invoice_field_templates').delete().in('id', ops.deletes);
        if (error) throw error;
      }

      const resolvedOrder = localOrder
        .map((key) => {
          if (key.startsWith('custom:') && isTempId(key.slice('custom:'.length))) {
            const tempId = key.slice('custom:'.length);
            const realId = tempToReal[tempId];
            return realId ? `custom:${realId}` : null;
          }
          return key;
        })
        .filter((k): k is string => k !== null);

      const resolvedLayout: FieldEntry<InvoiceFieldSection>[] = displayLayout
        .map((e) => {
          if (e.key.startsWith('custom:') && isTempId(e.key.slice('custom:'.length))) {
            const realId = tempToReal[e.key.slice('custom:'.length)];
            return realId ? { key: `custom:${realId}`, section: e.section } : null;
          }
          return e;
        })
        .filter((e): e is FieldEntry<InvoiceFieldSection> => e !== null);

      // Default tax %: 0–100; blank = 0 (no tax).
      const taxNum = taxRate.trim() === '' ? 0 : Number(taxRate);
      const safeTax = Number.isFinite(taxNum) && taxNum >= 0 && taxNum <= 100
        ? Math.round(taxNum * 100) / 100
        : 0;
      const { error: bizErr } = await supabase.from('businesses').update({
        invoice_due_days: days,
        invoice_start_number: startNum,
        invoice_tax_rate: safeTax,
        invoice_qty_field: qtyField || null,
        invoice_email_subject: emailSubject.trim() || null,
        invoice_email_body: emailBody.trim() || null,
        invoice_email_delivery: emailDelivery || 'pdf',
        invoice_notes_default: notes.trim() || null,
        invoice_field_required: required,
        invoice_field_order: resolvedOrder,
        invoice_field_layout: resolvedLayout,
        invoice_field_hidden: hidden,
      }).eq('id', business.id);
      if (bizErr) throw bizErr;

      await refetchBusiness();
      await loadTemplates();
      setLocalOrder(resolvedOrder);
      setDbOrder(resolvedOrder);
      setLocalLayout(resolvedLayout);
      setDbLayout(resolvedLayout);
      setDbRequired(required);
      setDbHidden(hidden);
      setDbDueDays(dueDays);
      setDbNotes(notes);
      setStartNumber(String(startNum));
      setDbStartNumber(String(startNum));
      setDbTaxRate(taxRate);
      setDbQtyField(qtyField);
      setDbEmailSubject(emailSubject);
      setDbEmailBody(emailBody);
      setDbEmailDelivery(emailDelivery);
      setMsg({ text: t.invoices.saveSuccess, isError: false });
    } catch {
      setMsg({ text: t.invoices.saveError, isError: true });
    }
    setSaving(false);
  };

  const dirty = useMemo(
    () =>
      dueDays !== dbDueDays ||
      notes !== dbNotes ||
      startNumber !== dbStartNumber ||
      taxRate !== dbTaxRate ||
      qtyField !== dbQtyField ||
      emailSubject !== dbEmailSubject ||
      emailBody !== dbEmailBody ||
      emailDelivery !== dbEmailDelivery ||
      !sameFieldMap(dbRequired, required) ||
      JSON.stringify(dbOrder) !== JSON.stringify(localOrder) ||
      JSON.stringify(dbLayout) !== JSON.stringify(localLayout) ||
      !sameFieldMap(dbHidden, hidden) ||
      isDirty(dbTemplates, templates),
    [dueDays, dbDueDays, notes, dbNotes, startNumber, dbStartNumber, taxRate, dbTaxRate, qtyField, dbQtyField, emailSubject, dbEmailSubject, emailBody, dbEmailBody, emailDelivery, dbEmailDelivery, dbRequired, required, dbOrder, localOrder, dbLayout, localLayout, dbHidden, hidden, dbTemplates, templates],
  );
  useSettingsSaveAction({ dirty, saving, onSave });

  // ── Field layout (section + within-section order) ──
  const allInvoiceKeys = useMemo(
    () => [...INVOICE_STANDARD_KEYS, ...templates.map((tpl) => `custom:${tpl.id}`)],
    [templates],
  );
  const displayLayout = useMemo(
    () => parseInvoiceLayout(localLayout, allInvoiceKeys),
    [localLayout, allInvoiceKeys],
  );

  const moveFieldToSection = (key: string, section: InvoiceFieldSection) => {
    const layout = displayLayout.filter((e) => e.key !== key);
    let insertAt = -1;
    for (let i = layout.length - 1; i >= 0; i--) if (layout[i].section === section) { insertAt = i + 1; break; }
    if (insertAt < 0) {
      const tIdx = INVOICE_FIELD_SECTIONS.indexOf(section);
      insertAt = layout.findIndex((e) => INVOICE_FIELD_SECTIONS.indexOf(e.section) > tIdx);
      if (insertAt < 0) insertAt = layout.length;
    }
    layout.splice(insertAt, 0, { key, section });
    setLocalLayout(layout); setMsg(null);
  };

  const reorderSection = (section: InvoiceFieldSection, nextKeys: string[]) => {
    let p = 0;
    const layout = displayLayout.map((e) =>
      e.section === section ? { key: nextKeys[p++], section } : e,
    );
    setLocalLayout(layout); setMsg(null);
  };

  const promptMoveSection = (key: string, current: InvoiceFieldSection) => {
    Alert.alert(
      locale === 'en' ? 'Move to section' : 'Mover a sección',
      undefined,
      [
        ...INVOICE_FIELD_SECTIONS.filter((s) => s !== current).map((s) => ({
          text: secLabel(s),
          onPress: () => moveFieldToSection(key, s),
        })),
        { text: full.common.buttons.cancel, style: 'cancel' as const },
      ],
    );
  };

  // Default invoice language lives on this settings card (persists on change).
  // It's stored in the invoice theme bundle, applied to both layout modes.
  const [defaultLang, setDefaultLang] = useState<InvoiceLang>(() => invoiceDefaultLanguage(business?.invoice_template, locale));
  useEffect(() => { setDefaultLang(invoiceDefaultLanguage(business?.invoice_template, locale)); }, [business?.invoice_template, locale]);
  const changeDefaultLang = async (lang: InvoiceLang) => {
    if (!business) return;
    setDefaultLang(lang);
    const nextBundle = setBundleDefaultLanguage(normalizeBundle(business.invoice_template), lang);
    await supabase.from('businesses').update({ invoice_template: nextBundle }).eq('id', business.id);
    await refetchBusiness();
  };

  return (
    <View className="gap-5">
      <View className="bg-card rounded-2xl border border-border-soft p-5 gap-4">
        <SectionHeader
          icon={<FileText size={18} color={c.primary} />}
          title={t.invoices.heading}
          subtitle={t.invoices.subtitle}
        />
        <Input
          label={t.invoices.dueDaysLabel}
          value={dueDays}
          onChangeText={(v) => setDueDays(v.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
        <Text className="text-xs text-faint -mt-2">{t.invoices.dueDaysHint}</Text>
        <Input
          label={t.invoices.taxRateLabel}
          value={taxRate}
          onChangeText={(v: string) => setTaxRate(v.replace(/[^0-9.]/g, ''))}
          keyboardType="decimal-pad"
        />
        <Text className="text-xs text-faint -mt-2">{t.invoices.taxRateHint}</Text>
        <Select
          label={t.invoices.qtyFieldLabel}
          value={qtyField}
          onValueChange={setQtyField}
          options={[{ value: '', label: t.invoices.qtyFieldNone }, ...jobFields.map(f => ({ value: f.field_key, label: f.field_label }))]}
        />
        <Text className="text-xs text-faint -mt-2">{t.invoices.qtyFieldHint}</Text>
        <Input
          label={t.invoices.startNumberLabel}
          value={startNumber}
          onChangeText={(v) => setStartNumber(v.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
        <Text className="text-xs text-faint -mt-2">{t.invoices.startNumberHint}</Text>
        <Select
          label={t.invoices.defaultLanguageLabel}
          value={defaultLang}
          onValueChange={(v) => changeDefaultLang(v as InvoiceLang)}
          options={[{ value: 'es', label: 'Español' }, { value: 'en', label: 'English' }]}
        />
        <Text className="text-xs text-faint -mt-2">{t.invoices.defaultLanguageHint}</Text>
        <View>
          <Text className="text-sm font-semibold text-ink mb-1.5">{t.invoices.notesLabel}</Text>
          <View className="rounded-2xl border border-border bg-card px-4 py-1">
            <TextInput
              multiline
              placeholder={t.invoices.notesPlaceholder}
              placeholderTextColor={c.faint}
              value={notes}
              onChangeText={setNotes}
              className="text-ink py-2"
              style={[{ fontSize: 16 }, { textAlignVertical: 'top', minHeight: 70 }]}
            />
          </View>
        </View>

      </View>

      {/* Invoice theme — a drill-in, placed right under the defaults it pairs with. */}
      <Pressable
        onPress={() => router.push('/dashboard/mas/ajustes/factura-tema' as never)}
        className="bg-card rounded-2xl border border-border-soft p-4 flex-row items-center gap-3 active:bg-surface"
      >
        <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center">
          <Palette size={18} color={c.primary} />
        </View>
        <View className="flex-1">
          <Text className="text-base font-semibold text-ink">{t.invoices.design.title}</Text>
          <Text className="text-xs text-muted mt-0.5" numberOfLines={2}>{t.invoices.design.subtitle}</Text>
        </View>
        <ChevronRight size={18} color={c.faint} />
      </Pressable>

      {/* Email al enviar factura — its OWN card: these fields customize the
         send email, not the invoice document (that's the card above). */}
      <View className="bg-card rounded-2xl border border-border-soft p-5 gap-4">
        <SectionHeader
          icon={<Send size={18} color={c.primary} />}
          title={t.invoices.emailHeading}
          subtitle={t.invoices.emailSubtitle}
        />
        <Select
          label={t.invoices.emailDeliveryLabel}
          value={emailDelivery}
          onValueChange={setEmailDelivery}
          options={[
            { value: 'pdf', label: t.invoices.emailDeliveryPdf },
            { value: 'link', label: t.invoices.emailDeliveryLink },
            { value: 'both', label: t.invoices.emailDeliveryBoth },
          ]}
        />
        <Text className="text-xs text-faint -mt-2">{t.invoices.emailDeliveryHint}</Text>
        <View>
          <Input
            label={t.invoices.emailSubjectLabel}
            value={emailSubject}
            onChangeText={setEmailSubject}
            onSelectionChange={e => { emailSelRef.current.subject = { s: e.nativeEvent.selection.start, e: e.nativeEvent.selection.end }; }}
            placeholder={full.dashboard.invoices.emailSubject}
          />
          {emailTokenChips('subject')}
        </View>
        <View>
          <Text className="text-sm font-semibold text-ink mb-1.5">{t.invoices.emailBodyLabel}</Text>
          <View className="rounded-2xl border border-border bg-card px-4 py-1">
            <TextInput
              multiline
              placeholder={full.dashboard.invoices.emailBody}
              placeholderTextColor={c.faint}
              value={emailBody}
              onChangeText={setEmailBody}
              onSelectionChange={e => { emailSelRef.current.body = { s: e.nativeEvent.selection.start, e: e.nativeEvent.selection.end }; }}
              className="text-ink py-2"
              style={[{ fontSize: 16 }, { textAlignVertical: 'top', minHeight: 90 }]}
            />
          </View>
          {emailTokenChips('body')}
          <Text className="text-xs text-faint mt-1.5">{t.invoices.emailVarsHint}</Text>
          {/* Warn on a link/message mismatch (either direction). Colors are
              inline (not `warning` utility classes) so they render even before
              Metro compiles a first-use class. */}
          {(() => {
            const hasLink = /\{\{(link|enlace)\}\}/.test(emailBody.trim() || full.dashboard.invoices.emailBody);
            const includeLink = emailDelivery === 'link' || emailDelivery === 'both';
            const msg = includeLink && !hasLink ? t.invoices.emailLinkMissingWarning
              : !includeLink && hasLink ? t.invoices.emailLinkUnusedWarning : null;
            return msg ? (
              <View className="rounded-xl px-3 py-2.5 mt-2 bg-card" style={{ borderWidth: 1, borderColor: c.warning }}>
                <Text className="text-xs leading-4" style={{ color: c.warning }}>{msg}</Text>
              </View>
            ) : null;
          })()}
        </View>
      </View>

      {/* Unified fields list: standard (required toggle) + custom
         (edit/delete), reorderable. Same UX as Trabajos. */}
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <SectionHeader
            icon={<Sliders size={18} color={c.primary} />}
            title={t.invoicesSection.title}
            subtitle={t.invoicesSection.subtitle}
          />
        </View>
        <Pressable
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-primary active:opacity-80"
        >
          <Plus size={14} color="#FFFFFF" />
          <Text className="text-white text-xs font-semibold">{t.customFields.addBtn}</Text>
        </Pressable>
      </View>

      {/* Legend: what the grip / eye / switch on each row mean. */}
      <FieldListLegend />

      <View className="gap-4">
        {INVOICE_FIELD_SECTIONS.map((section) => {
          const keys = invoiceFieldsInSection(displayLayout, section);
          if (keys.length === 0) return null;
          return (
            <View key={section}>
              <Text className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-1.5 px-1">{secLabel(section)}</Text>
              <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
                <SortableList<{ id: string }>
                  items={keys.map((k) => ({ id: k }))}
                  onReorder={(next) => reorderSection(section, next.map((n) => n.id))}
                  renderItem={(item, i) => {
                    const key = item.id;
                    const isCustom = key.startsWith('custom:');
                    const tpl = isCustom ? templates.find((it) => `custom:${it.id}` === key) : null;
                    const label = isCustom ? (tpl?.field_label ?? key) : (FIELD_LABELS[key] ?? key);
                    const lastInSec = i === keys.length - 1;
                    return (
                      <View className={`flex-row items-center gap-2 px-4 py-3 ${lastInSec ? '' : 'border-b border-border-soft'}`}>
                        <View className="p-1 -ml-1">
                          <GripVertical size={16} color={c.faint} />
                        </View>
                        <View className="flex-1">
                          <View className="flex-row items-center gap-1.5 flex-wrap">
                            {isCustom ? <Sparkles size={12} color={c.primary} /> : null}
                            <Text className="text-sm text-ink">{label}</Text>
                            {isCustom && tpl?.required ? (
                              <View className="bg-orange-500/10 px-2 py-0.5 rounded-full">
                                <Text className="text-[10px] text-orange-600 font-semibold">{t.customFields.requiredBadge}</Text>
                              </View>
                            ) : null}
                          </View>
                          {isCustom && tpl ? (
                            <Text className="text-xs text-faint mt-0.5">
                              {t.fieldTypes[tpl.field_type]}
                              {tpl.field_type === 'select' && tpl.field_options?.length ? ` · ${tpl.field_options.join(', ')}` : ''}
                            </Text>
                          ) : null}
                        </View>
                        {isCustom ? (
                          <Pressable onPress={() => promptMoveSection(key, section)} className="p-2 rounded-lg active:bg-border-soft" hitSlop={4}>
                            <FolderInput size={15} color={c.muted} />
                          </Pressable>
                        ) : null}
                        {!isCustom ? (
                          <View className="flex-row items-center gap-1">
                            {!INVOICE_FIELDS_ALWAYS_SHOWN.includes(key) && (
                              <Pressable onPress={() => toggleHidden(key)} className="p-2 rounded-lg active:bg-border-soft">
                                {hidden[key] ? <EyeOff size={16} color={c.faint} /> : <Eye size={16} color={c.muted} />}
                              </Pressable>
                            )}
                            <Toggle value={!!required[key]} onValueChange={() => toggleRequired(key)} />
                          </View>
                        ) : (
                          <>
                            <Pressable onPress={() => { if (tpl) { setEditing(tpl); setModalOpen(true); } }} className="p-2 rounded-lg active:bg-blue-500/10">
                              <Pencil size={14} color={c.primary} />
                            </Pressable>
                            <Pressable onPress={() => tpl && removeTemplate(tpl.id)} className="p-2 rounded-lg active:bg-red-500/10">
                              <Trash2 size={14} color={c.danger} />
                            </Pressable>
                          </>
                        )}
                      </View>
                    );
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>

      <StatusMsg msg={msg} />

      <FieldTemplateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
        templates={templates}
        onSubmit={onTemplateSubmit}
      />
    </View>
  );
}

// ─── Trabajos section — pipeline step toggles ─────────────────────────────
export function TrabajosSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;

  const [disabled, setDisabled] = useState<Record<string, boolean>>(
    business?.job_pipeline_disabled ?? {},
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (business) setDisabled(business.job_pipeline_disabled ?? {});
  }, [business]);

  const toggleStep = (key: string) => {
    setDisabled((prev) => ({ ...prev, [key]: !prev[key] }));
    setMsg(null);
  };

  const onSave = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from('businesses')
      .update({ job_pipeline_disabled: disabled })
      .eq('id', business.id);
    // Refetch BEFORE clearing `saving` so the dirty snapshot updates while the
    // header pill is still in its (disabled) saving state — otherwise the pill
    // briefly re-appears enabled and gets a stray second tap.
    if (!error) await refetchBusiness();
    setMsg({
      text: error ? t.pipeline.saveError : t.pipeline.saveSuccess,
      isError: !!error,
    });
    setSaving(false);
  };

  // Surface save to the page header (top-right pill) like the sibling
  // sections, instead of a bottom button. Dirty = any step toggle differs
  // from what's persisted (missing key == not disabled).
  const savedDisabled = business?.job_pipeline_disabled ?? {};
  const dirty = (() => {
    const keys = new Set([...Object.keys(disabled), ...Object.keys(savedDisabled)]);
    for (const k of keys) if (!!disabled[k] !== !!savedDisabled[k]) return true;
    return false;
  })();
  useSettingsSaveAction({ dirty, saving, onSave });

  return (
    <View className="gap-5">
      <SectionHeader
        icon={<Briefcase size={18} color={c.primary} />}
        title={t.pipeline.heading}
        subtitle={t.pipeline.subtitle}
      />

      <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
        {PIPELINE_STEP_KEYS.map((key, i) => {
          const step = t.pipelineSteps[key];
          const isDisabled = !!disabled[key];
          return (
            <View
              key={key}
              className={`flex-row items-center justify-between px-4 py-3 ${
                i < PIPELINE_STEP_KEYS.length - 1 ? 'border-b border-border-soft' : ''
              }`}
            >
              <View className="flex-1 mr-3">
                <Text
                  className={`text-sm font-medium ${
                    isDisabled ? 'text-faint' : 'text-ink'
                  }`}
                >
                  {step.label}
                </Text>
                <Text
                  className={`text-xs mt-0.5 ${
                    isDisabled ? 'text-faint' : 'text-muted'
                  }`}
                >
                  {step.description}
                </Text>
              </View>
              <Toggle value={!isDisabled} onValueChange={() => toggleStep(key)} />
            </View>
          );
        })}
      </View>

      <StatusMsg msg={msg} />
    </View>
  );
}

// ─── Clientes section ─────────────────────────────────────────────────────
// ─── Trabajos field config section ─────────────────────────────────────────
// Unified standard + custom job field list. Lives alongside TrabajosSection
// (which handles pipeline steps) on the Ajustes → Trabajos page.
export function TrabajosFieldsSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;
  const tJobNew = full.dashboard.jobs.new;
  const secLabel = (s: JobLayoutSection) => (locale === 'en' ? JOB_SECTION_LABELS[s].en : JOB_SECTION_LABELS[s].es);

  const FIELD_LABELS: Record<string, string> = {
    client_id: tJobNew.clientLabel,
    priority: tJobNew.priorityLabel,
    description: tJobNew.descriptionLabel,
    job_address: tJobNew.addressLabel,
    job_city: tJobNew.cityLabel,
    job_state: tJobNew.stateLabel,
    coordinates: tJobNew.coordinatesLabel,
    scheduled_date: tJobNew.dateFieldLabel,
    time_start: tJobNew.timeFieldLabel,
    total_hours: tJobNew.totalHoursLabel,
    assigned_workers: tJobNew.workersHeading,
    worker_notes: tJobNew.workerNoteLabel,
    internal_notes: tJobNew.internalNoteLabelJob,
  };

  // Draft pattern (mirrors Clientes/Facturas).
  const [required, setRequired] = useState<Record<string, boolean>>(business?.job_field_required ?? {});
  const [dbRequired, setDbRequired] = useState<Record<string, boolean>>(business?.job_field_required ?? {});
  const [localOrder, setLocalOrder] = useState<string[]>(
    Array.isArray(business?.job_field_order) ? (business!.job_field_order as string[]) : [],
  );
  const [dbOrder, setDbOrder] = useState<string[]>(
    Array.isArray(business?.job_field_order) ? (business!.job_field_order as string[]) : [],
  );
  const [localJobLayout, setLocalJobLayout] = useState<JobFieldEntry[]>(
    Array.isArray(business?.job_field_layout) ? (business!.job_field_layout as JobFieldEntry[]) : [],
  );
  const [dbJobLayout, setDbJobLayout] = useState<JobFieldEntry[]>(
    Array.isArray(business?.job_field_layout) ? (business!.job_field_layout as JobFieldEntry[]) : [],
  );
  const [savingReq, setSavingReq] = useState(false);
  const [reqMsg, setReqMsg] = useState<{ text: string; isError: boolean } | null>(null);
  // Per-field show/hide (eye toggle). Part of the draft — flipping it only edits
  // local state; persisted by the shared save action (saveRequired).
  const [hidden, setHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.job_field_hidden));
  const [dbHidden, setDbHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.job_field_hidden));

  const [templates, setTemplates] = useState<FieldTemplate[]>([]);
  const [dbTemplates, setDbTemplates] = useState<FieldTemplate[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FieldTemplate | null>(null);

  useEffect(() => {
    if (business) {
      const r = business.job_field_required ?? {};
      setRequired(r); setDbRequired(r);
      const o = Array.isArray(business.job_field_order) ? (business.job_field_order as string[]) : [];
      setLocalOrder(o); setDbOrder(o);
      const lay = Array.isArray(business.job_field_layout) ? (business.job_field_layout as JobFieldEntry[]) : [];
      setLocalJobLayout(lay); setDbJobLayout(lay);
      const h = parseHiddenFields(business.job_field_hidden);
      setHidden(h); setDbHidden(h);
    }
  }, [business]);

  const toggleHidden = (key: string) => {
    setHidden((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key]; else next[key] = true;
      return next;
    });
    setReqMsg(null);
  };

  const loadTemplates = useCallback(async () => {
    if (!business) return;
    const { data } = await supabase
      .from('job_field_templates')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order');
    const fetched = (data as FieldTemplate[] | null) ?? [];
    setTemplates(fetched);
    setDbTemplates(fetched);
  }, [business, supabase]);

  useEffect(() => {
    if (!business) return;
    void loadTemplates();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const toggleRequired = (key: string) => {
    setRequired((prev) => ({ ...prev, [key]: !prev[key] }));
    setReqMsg(null);
  };

  const saveRequired = async () => {
    if (!business) return;
    setSavingReq(true);
    setReqMsg(null);
    try {
      const ops = diffById(dbTemplates, templates);
      const tempToReal: Record<string, string> = {};

      if (ops.inserts.length > 0) {
        const rows = ops.inserts.map((tpl, i) => ({
          business_id: business.id,
          field_key: tpl.field_key,
          field_label: tpl.field_label, field_label_es: tpl.field_label_es, field_label_en: tpl.field_label_en,
          field_type: tpl.field_type,
          field_options: tpl.field_options,
          required: tpl.required,
          sort_order: dbTemplates.length + i,
          field_config: tpl.field_config ?? {},
        }));
        const { data: created, error } = await supabase
          .from('job_field_templates').insert(rows).select();
        if (error) throw error;
        ops.inserts.forEach((tmp, i) => {
          const realId = (created as { id: string }[] | null)?.[i]?.id;
          if (realId) tempToReal[tmp.id] = realId;
        });
      }
      for (const u of ops.updates) {
        const { id, ...rest } = u;
        const { error } = await supabase.from('job_field_templates').update(rest).eq('id', id);
        if (error) throw error;
      }
      if (ops.deletes.length > 0) {
        const { error } = await supabase.from('job_field_templates').delete().in('id', ops.deletes);
        if (error) throw error;
      }

      const resolvedOrder = localOrder
        .map((key) => {
          if (key.startsWith('custom:') && isTempId(key.slice('custom:'.length))) {
            const tempId = key.slice('custom:'.length);
            const realId = tempToReal[tempId];
            return realId ? `custom:${realId}` : null;
          }
          return key;
        })
        .filter((k): k is string => k !== null);

      const resolvedLayout: JobFieldEntry[] = displayLayout
        .map((e) => {
          if (e.key.startsWith('custom:') && isTempId(e.key.slice('custom:'.length))) {
            const realId = tempToReal[e.key.slice('custom:'.length)];
            return realId ? { key: `custom:${realId}`, section: e.section } : null;
          }
          return e;
        })
        .filter((e): e is JobFieldEntry => e !== null);

      const { error: bizErr } = await supabase.from('businesses').update({
        job_field_required: required,
        job_field_order: resolvedOrder,
        job_field_layout: resolvedLayout,
        job_field_hidden: hidden,
      }).eq('id', business.id);
      if (bizErr) throw bizErr;

      await refetchBusiness();
      await loadTemplates();
      setLocalOrder(resolvedOrder); setDbOrder(resolvedOrder); setDbRequired(required);
      setLocalJobLayout(resolvedLayout); setDbJobLayout(resolvedLayout);
      setDbHidden(hidden);
      setReqMsg({ text: t.requiredFields.saveSuccess, isError: false });
    } catch {
      setReqMsg({ text: t.requiredFields.saveError, isError: true });
    }
    setSavingReq(false);
  };

  const dirty = useMemo(
    () =>
      isDirty(dbTemplates, templates) ||
      !sameFieldMap(dbRequired, required) ||
      JSON.stringify(dbOrder) !== JSON.stringify(localOrder) ||
      JSON.stringify(dbJobLayout) !== JSON.stringify(localJobLayout) ||
      !sameFieldMap(dbHidden, hidden),
    [dbTemplates, templates, dbRequired, required, dbOrder, localOrder, dbJobLayout, localJobLayout, dbHidden, hidden],
  );

  useSettingsSaveAction({ dirty, saving: savingReq, onSave: saveRequired });

  type UnifiedItem =
    | { kind: 'standard'; key: string; label: string }
    | { kind: 'custom'; key: string; label: string; tpl: FieldTemplate };

  const items: UnifiedItem[] = useMemo(() => {
    const standardItems: UnifiedItem[] = DEFAULT_JOB_FIELD_KEYS.map((k) => ({
      kind: 'standard' as const, key: k, label: FIELD_LABELS[k] ?? k,
    }));
    const customItems: UnifiedItem[] = templates.map((tpl) => ({
      kind: 'custom' as const, key: `custom:${tpl.id}`, label: tpl.field_label, tpl,
    }));
    const all = [...standardItems, ...customItems];
    const byKey = new Map(all.map((it) => [it.key, it]));
    if (localOrder.length === 0) return all;
    const ordered: UnifiedItem[] = [];
    for (const k of localOrder) {
      const item = byKey.get(k);
      if (item) ordered.push(item);
    }
    const used = new Set(ordered.map((i) => i.key));
    return [...ordered, ...all.filter((i) => !used.has(i.key))];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates, localOrder, full]);

  const moveItem = (key: string, direction: 'up' | 'down') => {
    const idx = items.findIndex((it) => it.key === key);
    const otherIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || otherIdx < 0 || otherIdx >= items.length) return;
    const next = [...items];
    [next[idx], next[otherIdx]] = [next[otherIdx], next[idx]];
    setLocalOrder(next.map((i) => i.key));
    setReqMsg(null);
  };

  const onDragReorder = (next: { id: string }[]) => {
    setLocalOrder(next.map((i) => i.id));
    setReqMsg(null);
  };

  const removeTemplate = (id: string) => {
    Alert.alert('', t.customFields.confirmDelete, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      {
        text: full.common.buttons.delete,
        style: 'destructive',
        onPress: () => {
          setTemplates((prev) => prev.filter((tpl) => tpl.id !== id));
          setLocalOrder((prev) => prev.filter((k) => k !== `custom:${id}`));
        },
      },
    ]);
  };

  const onTemplateSubmit = (data: {
    field_label: string;
    field_label_es: string | null;
    field_label_en: string | null;
    field_type: FieldType;
    field_options: string[] | null;
    required: boolean;
    field_key: string;
    field_config: { integerOnly?: boolean; multi?: boolean; thousands?: boolean };
  }) => {
    if (editing) {
      setTemplates((prev) =>
        prev.map((tpl) =>
          tpl.id === editing.id
            ? { ...tpl, field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en, field_type: data.field_type, field_options: data.field_options, required: data.required, field_config: data.field_config }
            : tpl,
        ),
      );
    } else {
      const newTpl: FieldTemplate = {
        id: newTempId(),
        field_key: data.field_key,
        field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en,
        field_type: data.field_type,
        field_options: data.field_options,
        required: data.required,
        sort_order: templates.length,
        field_config: data.field_config,
      };
      setTemplates((prev) => [...prev, newTpl]);
      setLocalOrder((prev) => prev.includes(`custom:${newTpl.id}`) ? prev : [...prev, `custom:${newTpl.id}`]);
    }
    setModalOpen(false);
  };

  // ── Field layout (section + within-section order) ──
  const allJobKeys = useMemo(
    () => [...DEFAULT_JOB_FIELD_KEYS, ...templates.map((tpl) => `custom:${tpl.id}`)],
    [templates],
  );
  const displayLayout = useMemo(
    () => parseJobLayout(localJobLayout, allJobKeys),
    [localJobLayout, allJobKeys],
  );

  const moveFieldToSection = (key: string, section: JobLayoutSection) => {
    const layout = displayLayout.filter((e) => e.key !== key);
    let insertAt = -1;
    for (let i = layout.length - 1; i >= 0; i--) if (layout[i].section === section) { insertAt = i + 1; break; }
    if (insertAt < 0) {
      const tIdx = JOB_LAYOUT_SECTIONS.indexOf(section);
      insertAt = layout.findIndex((e) => JOB_LAYOUT_SECTIONS.indexOf(e.section) > tIdx);
      if (insertAt < 0) insertAt = layout.length;
    }
    layout.splice(insertAt, 0, { key, section });
    setLocalJobLayout(layout); setReqMsg(null);
  };

  // Drag-reorder within a section: refill that section's slots in place so the
  // other sections stay put. Cross-section moves stay on the 📁 button.
  const reorderJobSection = (section: JobLayoutSection, nextKeys: string[]) => {
    let p = 0;
    const layout = displayLayout.map((e) =>
      e.section === section ? { key: nextKeys[p++], section } : e,
    );
    setLocalJobLayout(layout); setReqMsg(null);
  };

  const promptMoveSection = (key: string, current: JobLayoutSection) => {
    Alert.alert(
      locale === 'en' ? 'Move to section' : 'Mover a sección',
      undefined,
      [
        ...JOB_LAYOUT_SECTIONS.filter((s) => s !== current).map((s) => ({
          text: secLabel(s),
          onPress: () => moveFieldToSection(key, s),
        })),
        { text: full.common.buttons.cancel, style: 'cancel' as const },
      ],
    );
  };

  return (
    <View className="gap-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <SectionHeader
            icon={<Sliders size={18} color={c.primary} />}
            title={t.jobsSection.title}
            subtitle={t.jobsSection.subtitle}
          />
        </View>
        <Pressable
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-primary active:opacity-80"
        >
          <Plus size={14} color="#FFFFFF" />
          <Text className="text-white text-xs font-semibold">{t.customFields.addBtn}</Text>
        </Pressable>
      </View>

      {/* Legend: what the grip / eye / switch on each row mean. */}
      <FieldListLegend />

      <View className="gap-4">
        {JOB_LAYOUT_SECTIONS.map((section) => {
          const keys = fieldsInSection(displayLayout, section);
          if (keys.length === 0) return null;
          return (
            <View key={section}>
              <Text className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-1.5 px-1">{secLabel(section)}</Text>
              <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
                <SortableList<{ id: string }>
                  items={keys.map((k) => ({ id: k }))}
                  onReorder={(next) => reorderJobSection(section, next.map((n) => n.id))}
                  renderItem={(item, i) => {
                  const key = item.id;
                  const isCustom = key.startsWith('custom:');
                  const tpl = isCustom ? templates.find((jt) => `custom:${jt.id}` === key) : null;
                  const label = isCustom ? (tpl?.field_label ?? key) : (FIELD_LABELS[key] ?? key);
                  const lastInSec = i === keys.length - 1;
                  return (
                    <View>
                    <View className={`flex-row items-center gap-2 px-4 py-3 ${lastInSec ? '' : 'border-b border-border-soft'}`}>
                      {/* Drag affordance — the whole row is the long-press
                         target; this grip just signals "hold to reorder". */}
                      <View className="p-1 -ml-1">
                        <GripVertical size={16} color={c.faint} />
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center gap-1.5 flex-wrap">
                          {isCustom ? <Sparkles size={12} color={c.primary} /> : null}
                          <Text className="text-sm text-ink">{label}</Text>
                          {isCustom && tpl?.required ? (
                            <View className="bg-orange-500/10 px-2 py-0.5 rounded-full">
                              <Text className="text-[10px] text-orange-600 font-semibold">{t.customFields.requiredBadge}</Text>
                            </View>
                          ) : null}
                        </View>
                        {isCustom && tpl ? (
                          <Text className="text-xs text-faint mt-0.5">
                            {t.fieldTypes[tpl.field_type]}
                            {tpl.field_type === 'select' && tpl.field_options?.length ? ` · ${tpl.field_options.join(', ')}` : ''}
                          </Text>
                        ) : null}
                      </View>
                      {isCustom ? (
                        <Pressable onPress={() => promptMoveSection(key, section)} className="p-2 rounded-lg active:bg-border-soft" hitSlop={4}>
                          <FolderInput size={15} color={c.muted} />
                        </Pressable>
                      ) : null}
                      {!isCustom ? (
                        <View className="flex-row items-center gap-1">
                          {!JOB_FIELDS_ALWAYS_SHOWN.includes(key) && (
                            <Pressable onPress={() => toggleHidden(key)} className="p-2 rounded-lg active:bg-border-soft">
                              {hidden[key] ? <EyeOff size={16} color={c.faint} /> : <Eye size={16} color={c.muted} />}
                            </Pressable>
                          )}
                          <Toggle value={!!required[key]} onValueChange={() => toggleRequired(key)} />
                        </View>
                      ) : (
                        <>
                          <Pressable onPress={() => { if (tpl) { setEditing(tpl); setModalOpen(true); } }} className="p-2 rounded-lg active:bg-blue-500/10">
                            <Pencil size={14} color={c.primary} />
                          </Pressable>
                          <Pressable onPress={() => tpl && removeTemplate(tpl.id)} className="p-2 rounded-lg active:bg-red-500/10">
                            <Trash2 size={14} color={c.danger} />
                          </Pressable>
                        </>
                      )}
                    </View>
                    {/* End-date sub-toggle: hiding it collapses the job form's
                        Date row to ONE picker (one-day-job businesses). Rides
                        the same job_field_hidden map under the pseudo-key
                        'end_date'; not draggable — it's part of the Date row. */}
                    {key === 'scheduled_date' && !hidden['scheduled_date'] ? (
                      <View className={`flex-row items-center gap-2 pl-12 pr-4 py-2.5 border-t border-border-soft ${lastInSec ? '' : 'border-b'}`}>
                        <View className="flex-1">
                          <Text className="text-sm text-ink">{tJobNew.endDateLabel}</Text>
                          <Text className="text-[11px] text-faint mt-0.5">{tJobNew.endDateHint}</Text>
                        </View>
                        <Pressable onPress={() => toggleHidden('end_date')} className="p-2 rounded-lg active:bg-border-soft">
                          {hidden['end_date'] ? <EyeOff size={16} color={c.faint} /> : <Eye size={16} color={c.muted} />}
                        </Pressable>
                      </View>
                    ) : null}
                    </View>
                  );
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
      <StatusMsg msg={reqMsg} />

      <FieldTemplateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
        templates={templates}
        onSubmit={onTemplateSubmit}
      />
    </View>
  );
}

// ─── Crew mode toggle ─────────────────────────────────────────────────────
// Single toggle that hides/shows the lead-picker + per-worker actuals across
// the rest of the app. Solo-tech businesses (mechanic, salon) flip it off.
export function CrewModeSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;

  const initial = business?.job_crew_mode ?? true;
  const [value, setValue] = useState<boolean>(initial);
  const [saved, setSaved] = useState<boolean>(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (business) {
      const fresh = business.job_crew_mode ?? true;
      setValue(fresh);
      setSaved(fresh);
    }
  }, [business]);

  const save = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from('businesses')
      .update({ job_crew_mode: value })
      .eq('id', business.id);
    setSaving(false);
    setMsg({
      text: error ? t.crewMode.saveError : t.crewMode.saveSuccess,
      isError: !!error,
    });
    if (!error) {
      setSaved(value);
      await refetchBusiness();
    }
  };

  const dirty = value !== saved;
  useSettingsSaveAction({ dirty, saving, onSave: save });

  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Users size={18} color={c.primary} />}
        title={t.crewMode.heading}
        subtitle={t.crewMode.subtitle}
      />
      <View className="bg-card rounded-2xl border border-border-soft px-4 py-3 flex-row items-center">
        <Text className="flex-1 text-sm text-ink">{t.crewMode.heading}</Text>
        <Toggle value={value} onValueChange={setValue} />
      </View>
      <StatusMsg msg={msg} />
    </View>
  );
}

// ─── Job item-type categories toggle ─────────────────────────────────────
// Labor/Material/Equipment/Other on job line items. Off for industries that
// bill flat / by qty × rate (mirrors the web Ajustes → Trabajos toggle).
export function JobItemTypesSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings.itemTypes;

  const initial = business?.job_item_types_enabled !== false;
  const [value, setValue] = useState<boolean>(initial);
  const [saved, setSaved] = useState<boolean>(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (business) {
      const fresh = business.job_item_types_enabled !== false;
      setValue(fresh);
      setSaved(fresh);
    }
  }, [business]);

  const save = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from('businesses')
      .update({ job_item_types_enabled: value })
      .eq('id', business.id);
    setSaving(false);
    setMsg({ text: error ? t.saveError : t.saveSuccess, isError: !!error });
    if (!error) {
      setSaved(value);
      await refetchBusiness();
    }
  };

  const dirty = value !== saved;
  useSettingsSaveAction({ dirty, saving, onSave: save });

  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Sliders size={18} color={c.primary} />}
        title={t.heading}
        subtitle={t.subtitle}
      />
      <View className="bg-card rounded-2xl border border-border-soft px-4 py-3 flex-row items-center">
        <Text className="flex-1 text-sm text-ink">{t.toggleLabel}</Text>
        <Toggle value={value} onValueChange={setValue} />
      </View>
      <StatusMsg msg={msg} />
    </View>
  );
}

// "Suggest crew" (Crew Finder) button toggle — off for companies that just
// assign their own team (mirrors the web Ajustes → Trabajos toggle).
export function CrewFinderSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings.crewFinderToggle;

  const initial = business?.crew_finder_enabled !== false;
  const [value, setValue] = useState<boolean>(initial);
  const [saved, setSaved] = useState<boolean>(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (business) {
      const fresh = business.crew_finder_enabled !== false;
      setValue(fresh);
      setSaved(fresh);
    }
  }, [business]);

  const save = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from('businesses')
      .update({ crew_finder_enabled: value })
      .eq('id', business.id);
    setSaving(false);
    setMsg({ text: error ? t.saveError : t.saveSuccess, isError: !!error });
    if (!error) {
      setSaved(value);
      await refetchBusiness();
    }
  };

  const dirty = value !== saved;
  useSettingsSaveAction({ dirty, saving, onSave: save });

  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Sliders size={18} color={c.primary} />}
        title={t.heading}
        subtitle={t.subtitle}
      />
      <View className="bg-card rounded-2xl border border-border-soft px-4 py-3 flex-row items-center">
        <Text className="flex-1 text-sm text-ink">{t.toggleLabel}</Text>
        <Toggle value={value} onValueChange={setValue} />
      </View>
      <StatusMsg msg={msg} />
    </View>
  );
}

// Auto-privatize jobs when invoiced (businesses.job_private_on_invoice,
// migration 117 — a DB trigger flips published_to_crew=false on every
// invoicing path). Mirrors the web Ajustes → Trabajos toggle.
export function JobPrivateOnInvoiceSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings.privateOnInvoice;

  const initial = business?.job_private_on_invoice === true;
  const [value, setValue] = useState<boolean>(initial);
  const [saved, setSaved] = useState<boolean>(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (business) {
      const fresh = business.job_private_on_invoice === true;
      setValue(fresh);
      setSaved(fresh);
    }
  }, [business]);

  const save = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from('businesses')
      .update({ job_private_on_invoice: value })
      .eq('id', business.id);
    setSaving(false);
    setMsg({ text: error ? 'No se pudo guardar' : 'Guardado', isError: !!error });
    if (!error) {
      setSaved(value);
      await refetchBusiness();
    }
  };

  const dirty = value !== saved;
  useSettingsSaveAction({ dirty, saving, onSave: save });

  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Sliders size={18} color={c.primary} />}
        title={t.heading}
        subtitle={t.subtitle}
      />
      <View className="bg-card rounded-2xl border border-border-soft px-4 py-3 flex-row items-center gap-3">
        <Text className="flex-1 text-sm text-ink">{t.toggleLabel}</Text>
        <Toggle value={value} onValueChange={setValue} />
      </View>
      <StatusMsg msg={msg} />
    </View>
  );
}

// Bill through another company (businesses.allow_bill_through, migration 240):
// lets this business's invoice lines be copied onto an invoice from the
// owner's other businesses. Only shown to people in 2+ businesses. The flag
// is read here rather than from the app-wide business query, so an
// un-migrated column can't break loading. Mirrors web Ajustes → Facturas.
export function InvoiceBillThroughSection() {
  const supabase = createSupabaseClient();
  const { business, businesses } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.invoices.billThrough;

  const [value, setValue] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (!business) return;
    void supabase.from('businesses').select('allow_bill_through').eq('id', business.id).single()
      .then(({ data }: { data: { allow_bill_through?: boolean } | null }) => {
        const v = !!data?.allow_bill_through;
        setValue(v);
        setSaved(v);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const save = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase.from('businesses').update({ allow_bill_through: value }).eq('id', business.id);
    setSaving(false);
    setMsg({ text: error ? full.dashboard.settings.itemTypes.saveError : full.dashboard.settings.itemTypes.saveSuccess, isError: !!error });
    if (!error) setSaved(value);
  };

  const dirty = value !== saved;
  useSettingsSaveAction({ dirty, saving, onSave: save });

  if (businesses.length < 2) return null;
  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Building2 size={18} color={c.primary} />}
        title={t.settingTitle}
        subtitle={t.settingHint}
      />
      <View className="bg-card rounded-2xl border border-border-soft px-4 py-3 flex-row items-center gap-3">
        <Text className="flex-1 text-sm text-ink">{t.settingTitle}</Text>
        <Toggle value={value} onValueChange={setValue} />
      </View>
      <StatusMsg msg={msg} />
    </View>
  );
}

// ─── Job alerts (upcoming-job tier highlight) ─────────────────────────────
// Owner-configured tiers (e.g. "1 day before = red, 3 days before = orange")
// that surface as a colored left border + chip on each job card. Schema:
// businesses.job_alert_thresholds (migration 046). Matching logic +
// rendering live in shared/lib/jobAlerts.ts.
export function JobAlertsSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;

  const initial = normalizeJobAlertThresholds(business?.job_alert_thresholds);
  const [value, setValue] = useState<JobAlertThresholds>(initial);
  const [saved, setSaved] = useState<JobAlertThresholds>(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (business) {
      const fresh = normalizeJobAlertThresholds(business.job_alert_thresholds);
      setValue(fresh);
      setSaved(fresh);
    }
  }, [business]);

  const toggleEnabled = () => {
    setValue(v => ({ ...v, enabled: !v.enabled }));
    setMsg(null);
  };
  const toggleOverdue = () => {
    setValue(v => ({ ...v, overdue: !v.overdue }));
    setMsg(null);
  };
  const addLevel = () => {
    setValue(v => ({ ...v, levels: [...v.levels, { days: 1, color: 'red' as JobAlertColor }] }));
    setMsg(null);
  };
  const updateLevel = (idx: number, patch: Partial<{ days: number; color: JobAlertColor }>) => {
    setValue(v => ({
      ...v,
      levels: v.levels.map((lvl, i) => i === idx ? { ...lvl, ...patch } : lvl),
    }));
    setMsg(null);
  };
  const removeLevel = (idx: number) => {
    setValue(v => ({ ...v, levels: v.levels.filter((_, i) => i !== idx) }));
    setMsg(null);
  };

  const save = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    // Persist with levels sorted ascending by days so matchJobAlert
    // (which assumes that order) sees the same shape on every read.
    const payload: JobAlertThresholds = {
      enabled: value.enabled,
      levels: [...value.levels].sort((a, b) => a.days - b.days),
      overdue: value.overdue,
    };
    const { error } = await supabase
      .from('businesses')
      .update({ job_alert_thresholds: payload })
      .eq('id', business.id);
    setSaving(false);
    setMsg({
      text: error ? t.jobAlerts.saveError : t.jobAlerts.saveSuccess,
      isError: !!error,
    });
    if (!error) {
      setValue(payload);
      setSaved(payload);
      await refetchBusiness();
    }
  };

  const dirty = JSON.stringify(saved) !== JSON.stringify(value);
  useSettingsSaveAction({ dirty, saving, onSave: save });

  const colorOptions = JOB_ALERT_COLORS.map(col => ({ value: col, label: t.jobAlerts.colors[col] }));

  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Bell size={18} color={c.primary} />}
        title={t.jobAlerts.heading}
        subtitle={t.jobAlerts.subtitle}
      />

      <View className="bg-card rounded-2xl border border-border-soft px-4 py-3 flex-row items-center">
        <View className="flex-1 mr-3">
          <Text className="text-sm font-medium text-ink">{t.jobAlerts.enabledLabel}</Text>
          <Text className="text-xs text-muted mt-0.5">{t.jobAlerts.enabledHint}</Text>
        </View>
        <Toggle value={value.enabled} onValueChange={toggleEnabled} />
      </View>

      {value.enabled && (
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-muted uppercase">
              {t.jobAlerts.levelsHeading}
            </Text>
            <Pressable
              onPress={addLevel}
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/10 active:opacity-80"
            >
              <Plus size={14} color={c.primary} />
              <Text className="text-xs font-semibold text-primary">{t.jobAlerts.addLevelBtn}</Text>
            </Pressable>
          </View>

          {value.levels.length === 0 ? (
            <Text className="text-xs text-faint italic py-2">{t.jobAlerts.levelsEmpty}</Text>
          ) : (
            value.levels.map((level, idx) => {
              const swatch = JOB_ALERT_STYLE[level.color as JobAlertColor];
              return (
                <View
                  key={idx}
                  className={`bg-card rounded-xl border border-border-soft border-l-4 px-3 py-3 ${
                    swatch?.borderClass ?? 'border-l-gray-300'
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <View className="flex-row items-center gap-2">
                      <TextInput
                        keyboardType="number-pad"
                        value={String(level.days)}
                        onChangeText={txt => {
                          const n = parseInt(txt.replace(/[^0-9]/g, ''), 10);
                          updateLevel(idx, { days: Number.isFinite(n) ? Math.max(0, n) : 0 });
                        }}
                        className="w-14 px-2 py-1.5 text-ink rounded-lg border border-border bg-card text-center" style={{ fontSize: 14 }} />
                      <Text className="text-xs text-muted">
                        {level.days === 1 ? t.jobAlerts.daysSuffixOne : t.jobAlerts.daysSuffixMany}
                      </Text>
                    </View>
                    <View className="flex-1" />
                    <Pressable
                      onPress={() => removeLevel(idx)}
                      accessibilityLabel={t.jobAlerts.removeLevelLabel}
                      className="p-2 rounded-lg active:bg-red-500/10"
                    >
                      <Trash2 size={14} color={c.danger} />
                    </Pressable>
                  </View>
                  <View className="mt-2">
                    <Select
                      value={level.color}
                      onValueChange={v => updateLevel(idx, { color: v as JobAlertColor })}
                      options={colorOptions}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}

      {/* Overdue indicator — independent of the day-tier levels above. */}
      <View className="bg-card rounded-2xl border border-border-soft px-4 py-3 flex-row items-center">
        <View className="flex-1 mr-3">
          <Text className="text-sm font-medium text-ink">{t.jobAlerts.overdueHeading}</Text>
          <Text className="text-xs text-muted mt-0.5">{t.jobAlerts.overdueSubtitle}</Text>
        </View>
        <Toggle value={value.overdue} onValueChange={toggleOverdue} />
      </View>

      <StatusMsg msg={msg} />
    </View>
  );
}

export function ClientesSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;
  const tFields = full.dashboard.clients.fields;
  const secLabel = (s: ClientFieldSection) => (locale === 'en' ? CLIENT_SECTION_LABELS[s].en : CLIENT_SECTION_LABELS[s].es);

  const FIELD_LABELS: Record<string, string> = {
    first_name: tFields.firstName,
    last_name: tFields.lastName,
    company: tFields.company,
    phone_cell: tFields.phoneCell,
    phone_office: tFields.phoneOffice,
    email_office: tFields.emailOffice,
    email_home: tFields.emailHome,
    address: tFields.addressLine1,
    city: tFields.city,
    state: tFields.state,
    zip_code: tFields.zipCode,
    notes: tFields.notes,
  };

  // Draft-until-save: each user-mutated value (templates, required-flags,
  // order) is paired with a `db*` snapshot. saveRequired() diffs the two
  // and persists everything in one batch; the header pill stays disabled
  // until something is dirty.
  const [required, setRequired] = useState<Record<string, boolean>>(
    business?.client_field_required ?? {},
  );
  const [dbRequired, setDbRequired] = useState<Record<string, boolean>>(
    business?.client_field_required ?? {},
  );
  const [localOrder, setLocalOrder] = useState<string[]>(
    Array.isArray(business?.client_field_order) ? (business!.client_field_order as string[]) : [],
  );
  const [dbOrder, setDbOrder] = useState<string[]>(
    Array.isArray(business?.client_field_order) ? (business!.client_field_order as string[]) : [],
  );
  const [localLayout, setLocalLayout] = useState<FieldEntry<ClientFieldSection>[]>(
    Array.isArray(business?.client_field_layout) ? (business!.client_field_layout as FieldEntry<ClientFieldSection>[]) : [],
  );
  const [dbLayout, setDbLayout] = useState<FieldEntry<ClientFieldSection>[]>(
    Array.isArray(business?.client_field_layout) ? (business!.client_field_layout as FieldEntry<ClientFieldSection>[]) : [],
  );
  // Per-field show/hide (eye toggle). Part of the draft — flipping it only edits
  // local state; persisted by the shared save action (saveRequired).
  const [hidden, setHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.client_field_hidden));
  const [dbHidden, setDbHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.client_field_hidden));
  const [savingReq, setSavingReq] = useState(false);
  const [reqMsg, setReqMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const [templates, setTemplates] = useState<FieldTemplate[]>([]);
  const [dbTemplates, setDbTemplates] = useState<FieldTemplate[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FieldTemplate | null>(null);

  // CSV import — lives here in Ajustes (instead of on the Clientes list)
  // because it's a one-time-per-onboarding op, not a daily action. After
  // import, refresh the counts so the user sees the new total.
  const [importOpen, setImportOpen] = useState(false);

  // Contacts summary — lets the user reconcile counts against Google Contacts.
  // Counts both clients and client_contacts because both mirror to Google
  // (one Google contact per row in each table). Employees do NOT sync.
  const [clientsCount, setClientsCount] = useState<number | null>(null);
  const [contactsCount, setContactsCount] = useState<number | null>(null);

  useEffect(() => {
    if (business) {
      const r = business.client_field_required ?? {};
      setRequired(r);
      setDbRequired(r);
      const o = Array.isArray(business.client_field_order) ? (business.client_field_order as string[]) : [];
      setLocalOrder(o);
      setDbOrder(o);
      const lay = Array.isArray(business.client_field_layout) ? (business.client_field_layout as FieldEntry<ClientFieldSection>[]) : [];
      setLocalLayout(lay); setDbLayout(lay);
      const h = parseHiddenFields(business.client_field_hidden);
      setHidden(h); setDbHidden(h);
    }
  }, [business]);

  const toggleHidden = (key: string) => {
    setHidden((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key]; else next[key] = true;
      return next;
    });
    setReqMsg(null);
  };

  const loadTemplates = useCallback(async () => {
    if (!business) return;
    const { data } = await supabase
      .from('client_field_templates')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order');
    const fetched = (data as FieldTemplate[] | null) ?? [];
    setTemplates(fetched);
    setDbTemplates(fetched);
  }, [business, supabase]);

  useEffect(() => {
    if (!business) return;
    void loadTemplates();
    void loadCounts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const loadCounts = async () => {
    if (!business) return;
    const [clientsRes, contactsRes] = await Promise.all([
      supabase
        .from('clients')
        .select('id', { count: 'exact', head: true })
        .eq('business_id', business.id),
      supabase
        .from('client_contacts')
        .select('id', { count: 'exact', head: true })
        .eq('business_id', business.id),
    ]);
    setClientsCount(clientsRes.count ?? 0);
    setContactsCount(contactsRes.count ?? 0);
  };

  const toggleRequired = (key: string) => {
    setRequired((prev) => ({ ...prev, [key]: !prev[key] }));
    setReqMsg(null);
  };

  // Full save: diff templates → insert/update/delete, then write the
  // business row with required-flags + resolved order (temp ids replaced
  // with the real ones returned from inserts).
  const saveRequired = async () => {
    if (!business) return;
    setSavingReq(true);
    setReqMsg(null);
    try {
      const ops = diffById(dbTemplates, templates);
      const tempToReal: Record<string, string> = {};

      if (ops.inserts.length > 0) {
        const rows = ops.inserts.map((tpl, i) => ({
          business_id: business.id,
          field_key: tpl.field_key,
          field_label: tpl.field_label, field_label_es: tpl.field_label_es, field_label_en: tpl.field_label_en,
          field_type: tpl.field_type,
          field_options: tpl.field_options,
          required: tpl.required,
          sort_order: dbTemplates.length + i,
          field_config: tpl.field_config ?? {},
        }));
        const { data: created, error } = await supabase
          .from('client_field_templates').insert(rows).select();
        if (error) throw error;
        ops.inserts.forEach((tmp, i) => {
          const realId = (created as { id: string }[] | null)?.[i]?.id;
          if (realId) tempToReal[tmp.id] = realId;
        });
      }
      for (const u of ops.updates) {
        const { id, ...rest } = u;
        const { error } = await supabase.from('client_field_templates').update(rest).eq('id', id);
        if (error) throw error;
      }
      if (ops.deletes.length > 0) {
        const { error } = await supabase.from('client_field_templates').delete().in('id', ops.deletes);
        if (error) throw error;
      }

      const resolvedOrder = localOrder
        .map((key) => {
          if (key.startsWith('custom:') && isTempId(key.slice('custom:'.length))) {
            const tempId = key.slice('custom:'.length);
            const realId = tempToReal[tempId];
            return realId ? `custom:${realId}` : null;
          }
          return key;
        })
        .filter((k): k is string => k !== null);

      const resolvedLayout: FieldEntry<ClientFieldSection>[] = displayLayout
        .map((e) => {
          if (e.key.startsWith('custom:') && isTempId(e.key.slice('custom:'.length))) {
            const realId = tempToReal[e.key.slice('custom:'.length)];
            return realId ? { key: `custom:${realId}`, section: e.section } : null;
          }
          return e;
        })
        .filter((e): e is FieldEntry<ClientFieldSection> => e !== null);

      const { error: bizErr } = await supabase.from('businesses').update({
        client_field_required: required,
        client_field_order: resolvedOrder,
        client_field_layout: resolvedLayout,
        client_field_hidden: hidden,
      }).eq('id', business.id);
      if (bizErr) throw bizErr;

      await refetchBusiness();
      await loadTemplates();
      setLocalOrder(resolvedOrder);
      setDbOrder(resolvedOrder);
      setLocalLayout(resolvedLayout);
      setDbLayout(resolvedLayout);
      setDbRequired(required);
      setDbHidden(hidden);
      setReqMsg({ text: t.requiredFields.saveSuccess, isError: false });
    } catch {
      setReqMsg({ text: t.requiredFields.saveError, isError: true });
    }
    setSavingReq(false);
  };

  // Dirty when any of templates / required / order / layout / hidden differs from its db snapshot.
  const dirty = useMemo(
    () =>
      isDirty(dbTemplates, templates) ||
      !sameFieldMap(dbRequired, required) ||
      JSON.stringify(dbOrder) !== JSON.stringify(localOrder) ||
      JSON.stringify(dbLayout) !== JSON.stringify(localLayout) ||
      !sameFieldMap(dbHidden, hidden),
    [dbTemplates, templates, dbRequired, required, dbOrder, localOrder, dbLayout, localLayout, dbHidden, hidden],
  );

  // Surface the save action to the wrapper's header. The pill auto-appears
  // when dirty=true and disappears once saveRequired clears the snapshot.
  useSettingsSaveAction({ dirty, saving: savingReq, onSave: saveRequired });

  // ── Field layout (section + within-section order) ──
  const allClientKeys = useMemo(
    () => [...CLIENT_STANDARD_KEYS, ...templates.map((tpl) => `custom:${tpl.id}`)],
    [templates],
  );
  const displayLayout = useMemo(
    () => parseClientLayout(localLayout, allClientKeys),
    [localLayout, allClientKeys],
  );

  const moveFieldToSection = (key: string, section: ClientFieldSection) => {
    const layout = displayLayout.filter((e) => e.key !== key);
    let insertAt = -1;
    for (let i = layout.length - 1; i >= 0; i--) if (layout[i].section === section) { insertAt = i + 1; break; }
    if (insertAt < 0) {
      const tIdx = CLIENT_FIELD_SECTIONS.indexOf(section);
      insertAt = layout.findIndex((e) => CLIENT_FIELD_SECTIONS.indexOf(e.section) > tIdx);
      if (insertAt < 0) insertAt = layout.length;
    }
    layout.splice(insertAt, 0, { key, section });
    setLocalLayout(layout); setReqMsg(null);
  };

  const reorderSection = (section: ClientFieldSection, nextKeys: string[]) => {
    let p = 0;
    const layout = displayLayout.map((e) =>
      e.section === section ? { key: nextKeys[p++], section } : e,
    );
    setLocalLayout(layout); setReqMsg(null);
  };

  const promptMoveSection = (key: string, current: ClientFieldSection) => {
    Alert.alert(
      locale === 'en' ? 'Move to section' : 'Mover a sección',
      undefined,
      [
        ...CLIENT_FIELD_SECTIONS.filter((s) => s !== current).map((s) => ({
          text: secLabel(s),
          onPress: () => moveFieldToSection(key, s),
        })),
        { text: full.common.buttons.cancel, style: 'cancel' as const },
      ],
    );
  };

  // Local-only — actual DB delete happens at Save time via the diff.
  const removeTemplate = (id: string) => {
    Alert.alert('', t.customFields.confirmDelete, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      {
        text: full.common.buttons.delete,
        style: 'destructive',
        onPress: () => {
          setTemplates((prev) => prev.filter((tpl) => tpl.id !== id));
          setLocalOrder((prev) => prev.filter((k) => k !== `custom:${id}`));
        },
      },
    ]);
  };

  // Local-only insert/update from the modal's onSubmit callback.
  const onTemplateSubmit = (data: {
    field_label: string;
    field_label_es: string | null;
    field_label_en: string | null;
    field_type: FieldType;
    field_options: string[] | null;
    required: boolean;
    field_key: string;
    field_config: { integerOnly?: boolean; multi?: boolean; thousands?: boolean };
  }) => {
    if (editing) {
      setTemplates((prev) =>
        prev.map((tpl) =>
          tpl.id === editing.id
            ? {
                ...tpl,
                field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en,
                field_type: data.field_type,
                field_options: data.field_options,
                required: data.required,
                field_config: data.field_config,
              }
            : tpl,
        ),
      );
    } else {
      const newTpl: FieldTemplate = {
        id: newTempId(),
        field_key: data.field_key,
        field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en,
        field_type: data.field_type,
        field_options: data.field_options,
        required: data.required,
        sort_order: templates.length,
        field_config: data.field_config,
      };
      setTemplates((prev) => [...prev, newTpl]);
      setLocalOrder((prev) =>
        prev.includes(`custom:${newTpl.id}`) ? prev : [...prev, `custom:${newTpl.id}`],
      );
    }
    setModalOpen(false);
  };

  const totalCount =
    clientsCount !== null && contactsCount !== null ? clientsCount + contactsCount : null;

  return (
    <View className="gap-4">
      {/* Import moved to Ajustes → Importar datos (the guided hub). */}
      {/* Contacts summary — total clients + employees so the user can
         reconcile against their Google Contacts count when sync is on. */}
      <View className="bg-card rounded-2xl border border-border-soft p-4">
        <Text className="text-sm font-semibold text-ink mb-3">
          {t.contactsStats.heading}
        </Text>
        <View className="flex-row gap-3">
          <View className="flex-1 bg-indigo-500/10 rounded-xl p-3 items-center">
            <Text className="text-xs text-indigo-600 font-medium">
              {t.contactsStats.clientsLabel}
            </Text>
            <Text className="text-2xl font-bold text-indigo-700 mt-1">
              {clientsCount ?? '—'}
            </Text>
          </View>
          <View className="flex-1 bg-emerald-500/10 rounded-xl p-3 items-center">
            <Text className="text-xs text-emerald-600 font-medium text-center">
              {t.contactsStats.contactsLabel}
            </Text>
            <Text className="text-2xl font-bold text-emerald-700 mt-1">
              {contactsCount ?? '—'}
            </Text>
          </View>
          <View className="flex-1 bg-border-soft rounded-xl p-3 items-center">
            <Text className="text-xs text-muted font-medium">
              {t.contactsStats.totalLabel}
            </Text>
            <Text className="text-2xl font-bold text-ink mt-1">
              {totalCount ?? '—'}
            </Text>
          </View>
        </View>
        <Text className="text-[11px] text-muted mt-3 leading-4">
          {t.contactsStats.googleHint}
        </Text>
      </View>

      {/* One header for the whole unified list. The user can interleave
         custom fields with standard ones via the up/down arrows below;
         custom items are marked with a Sparkles glyph. */}
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <SectionHeader
            icon={<Sliders size={18} color={c.primary} />}
            title={t.requiredFields.heading}
            subtitle={t.requiredFields.subtitle}
          />
        </View>
        <Pressable
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-primary active:opacity-80"
        >
          <Plus size={14} color="#FFFFFF" />
          <Text className="text-white text-xs font-semibold">{t.customFields.addBtn}</Text>
        </Pressable>
      </View>

      {/* Legend: what the grip / eye / switch on each row mean. */}
      <FieldListLegend />

      <View className="gap-4">
        {CLIENT_FIELD_SECTIONS.map((section) => {
          const keys = clientFieldsInSection(displayLayout, section);
          if (keys.length === 0) return null;
          return (
            <View key={section}>
              <Text className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-1.5 px-1">{secLabel(section)}</Text>
              <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
                <SortableList<{ id: string }>
                  items={keys.map((k) => ({ id: k }))}
                  onReorder={(next) => reorderSection(section, next.map((n) => n.id))}
                  renderItem={(item, i) => {
                    const key = item.id;
                    const isCustom = key.startsWith('custom:');
                    const tpl = isCustom ? templates.find((it) => `custom:${it.id}` === key) : null;
                    const label = isCustom ? (tpl?.field_label ?? key) : (FIELD_LABELS[key] ?? key);
                    const lastInSec = i === keys.length - 1;
                    return (
                      <View className={`flex-row items-center gap-2 px-4 py-3 ${lastInSec ? '' : 'border-b border-border-soft'}`}>
                        <View className="p-1 -ml-1">
                          <GripVertical size={16} color={c.faint} />
                        </View>
                        <View className="flex-1">
                          <View className="flex-row items-center gap-1.5 flex-wrap">
                            {isCustom ? <Sparkles size={12} color={c.primary} /> : null}
                            <Text className="text-sm text-ink">{label}</Text>
                            {isCustom && tpl?.required ? (
                              <View className="bg-orange-500/10 px-2 py-0.5 rounded-full">
                                <Text className="text-[10px] text-orange-600 font-semibold">{t.customFields.requiredBadge}</Text>
                              </View>
                            ) : null}
                          </View>
                          {isCustom && tpl ? (
                            <Text className="text-xs text-faint mt-0.5">
                              {t.fieldTypes[tpl.field_type]}
                              {tpl.field_type === 'select' && tpl.field_options?.length ? ` · ${tpl.field_options.join(', ')}` : ''}
                            </Text>
                          ) : null}
                        </View>
                        {isCustom ? (
                          <Pressable onPress={() => promptMoveSection(key, section)} className="p-2 rounded-lg active:bg-border-soft" hitSlop={4}>
                            <FolderInput size={15} color={c.muted} />
                          </Pressable>
                        ) : null}
                        {!isCustom ? (
                          <View className="flex-row items-center gap-1">
                            {!CLIENT_FIELDS_ALWAYS_SHOWN.includes(key) && (
                              <Pressable onPress={() => toggleHidden(key)} className="p-2 rounded-lg active:bg-border-soft">
                                {hidden[key] ? <EyeOff size={16} color={c.faint} /> : <Eye size={16} color={c.muted} />}
                              </Pressable>
                            )}
                            <Toggle value={!!required[key]} onValueChange={() => toggleRequired(key)} />
                          </View>
                        ) : (
                          <>
                            <Pressable onPress={() => { if (tpl) { setEditing(tpl); setModalOpen(true); } }} className="p-2 rounded-lg active:bg-blue-500/10">
                              <Pencil size={14} color={c.primary} />
                            </Pressable>
                            <Pressable onPress={() => tpl && removeTemplate(tpl.id)} className="p-2 rounded-lg active:bg-red-500/10">
                              <Trash2 size={14} color={c.danger} />
                            </Pressable>
                          </>
                        )}
                      </View>
                    );
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
      <StatusMsg msg={reqMsg} />

      <FieldTemplateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
        templates={templates}
        onSubmit={onTemplateSubmit}
      />
    </View>
  );
}

// ─── Empleados section ─────────────────────────────────────────────────────
// Unified standard + custom field list — same UX as ClientesSection. Users
// toggle which standard fields are required, add custom-field templates,
// and reorder everything in one mixed list (custom items get a Sparkles
// glyph). Saved order lives in businesses.employee_field_order; required
// flags in businesses.employee_field_required.
export function EmpleadosSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;
  const tEmpModal = full.dashboard.employees.modal;
  const secLabel = (s: EmployeeFieldSection) => (locale === 'en' ? EMPLOYEE_SECTION_LABELS[s].en : EMPLOYEE_SECTION_LABELS[s].es);

  const FIELD_LABELS: Record<string, string> = {
    first_name: tEmpModal.firstNameLabel.replace(' *', ''),
    last_name: tEmpModal.lastNameLabel,
    check_name: tEmpModal.checkNameLabel,
    phone: tEmpModal.phoneLabel,
    email: tEmpModal.emailLabel,
    birthday: tEmpModal.birthdayLabel,
    hire_date: tEmpModal.hireDateLabel,
    pay_type: tEmpModal.payTypeLabel,
    pay_rate: tEmpModal.payRateLabel.replace(' ({{unit}})', ''),
    address: tEmpModal.addressLabel,
    city: tEmpModal.cityLabel,
    state: tEmpModal.stateLabel,
    zip_code: tEmpModal.zipLabel,
    emergency_contact_name: `${tEmpModal.emergencyContactHeading} — ${tEmpModal.emergencyNameLabel}`,
    emergency_contact_phone: `${tEmpModal.emergencyContactHeading} — ${tEmpModal.emergencyPhoneLabel}`,
  };

  // Draft pattern (mirrors the other sections).
  const [required, setRequired] = useState<Record<string, boolean>>(business?.employee_field_required ?? {});
  const [dbRequired, setDbRequired] = useState<Record<string, boolean>>(business?.employee_field_required ?? {});
  const [localOrder, setLocalOrder] = useState<string[]>(
    Array.isArray(business?.employee_field_order) ? (business!.employee_field_order as string[]) : [],
  );
  const [dbOrder, setDbOrder] = useState<string[]>(
    Array.isArray(business?.employee_field_order) ? (business!.employee_field_order as string[]) : [],
  );
  const [localLayout, setLocalLayout] = useState<FieldEntry<EmployeeFieldSection>[]>(
    Array.isArray(business?.employee_field_layout) ? (business!.employee_field_layout as FieldEntry<EmployeeFieldSection>[]) : [],
  );
  const [dbLayout, setDbLayout] = useState<FieldEntry<EmployeeFieldSection>[]>(
    Array.isArray(business?.employee_field_layout) ? (business!.employee_field_layout as FieldEntry<EmployeeFieldSection>[]) : [],
  );
  // Per-field show/hide (eye toggle). Part of the draft — flipping it only edits
  // local state; persisted by the shared save action (saveRequired).
  const [hidden, setHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.employee_field_hidden));
  const [dbHidden, setDbHidden] = useState<Record<string, boolean>>(() => parseHiddenFields(business?.employee_field_hidden));
  const [savingReq, setSavingReq] = useState(false);
  const [reqMsg, setReqMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const [templates, setTemplates] = useState<FieldTemplate[]>([]);
  const [dbTemplates, setDbTemplates] = useState<FieldTemplate[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FieldTemplate | null>(null);

  useEffect(() => {
    if (business) {
      const r = business.employee_field_required ?? {};
      setRequired(r); setDbRequired(r);
      const o = Array.isArray(business.employee_field_order) ? (business.employee_field_order as string[]) : [];
      setLocalOrder(o); setDbOrder(o);
      const lay = Array.isArray(business.employee_field_layout) ? (business.employee_field_layout as FieldEntry<EmployeeFieldSection>[]) : [];
      setLocalLayout(lay); setDbLayout(lay);
      const h = parseHiddenFields(business.employee_field_hidden);
      setHidden(h); setDbHidden(h);
    }
  }, [business]);

  const toggleHidden = (key: string) => {
    setHidden((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key]; else next[key] = true;
      return next;
    });
    setReqMsg(null);
  };

  const loadTemplates = useCallback(async () => {
    if (!business) return;
    const { data } = await supabase
      .from('employee_field_templates')
      .select('*')
      .eq('business_id', business.id)
      .order('sort_order');
    const fetched = (data as FieldTemplate[] | null) ?? [];
    setTemplates(fetched);
    setDbTemplates(fetched);
  }, [business, supabase]);

  useEffect(() => {
    if (!business) return;
    void loadTemplates();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const toggleRequired = (key: string) => {
    setRequired((prev) => ({ ...prev, [key]: !prev[key] }));
    setReqMsg(null);
  };

  const saveRequired = async () => {
    if (!business) return;
    setSavingReq(true);
    setReqMsg(null);
    try {
      const ops = diffById(dbTemplates, templates);
      const tempToReal: Record<string, string> = {};

      if (ops.inserts.length > 0) {
        const rows = ops.inserts.map((tpl, i) => ({
          business_id: business.id,
          field_key: tpl.field_key,
          field_label: tpl.field_label, field_label_es: tpl.field_label_es, field_label_en: tpl.field_label_en,
          field_type: tpl.field_type,
          field_options: tpl.field_options,
          required: tpl.required,
          sort_order: dbTemplates.length + i,
          field_config: tpl.field_config ?? {},
        }));
        const { data: created, error } = await supabase
          .from('employee_field_templates').insert(rows).select();
        if (error) throw error;
        ops.inserts.forEach((tmp, i) => {
          const realId = (created as { id: string }[] | null)?.[i]?.id;
          if (realId) tempToReal[tmp.id] = realId;
        });
      }
      for (const u of ops.updates) {
        const { id, ...rest } = u;
        const { error } = await supabase.from('employee_field_templates').update(rest).eq('id', id);
        if (error) throw error;
      }
      if (ops.deletes.length > 0) {
        const { error } = await supabase.from('employee_field_templates').delete().in('id', ops.deletes);
        if (error) throw error;
      }

      const resolvedOrder = localOrder
        .map((key) => {
          if (key.startsWith('custom:') && isTempId(key.slice('custom:'.length))) {
            const tempId = key.slice('custom:'.length);
            const realId = tempToReal[tempId];
            return realId ? `custom:${realId}` : null;
          }
          return key;
        })
        .filter((k): k is string => k !== null);

      const resolvedLayout: FieldEntry<EmployeeFieldSection>[] = displayLayout
        .map((e) => {
          if (e.key.startsWith('custom:') && isTempId(e.key.slice('custom:'.length))) {
            const realId = tempToReal[e.key.slice('custom:'.length)];
            return realId ? { key: `custom:${realId}`, section: e.section } : null;
          }
          return e;
        })
        .filter((e): e is FieldEntry<EmployeeFieldSection> => e !== null);

      const { error: bizErr } = await supabase.from('businesses').update({
        employee_field_required: required,
        employee_field_order: resolvedOrder,
        employee_field_layout: resolvedLayout,
        employee_field_hidden: hidden,
      }).eq('id', business.id);
      if (bizErr) throw bizErr;

      await refetchBusiness();
      await loadTemplates();
      setLocalOrder(resolvedOrder); setDbOrder(resolvedOrder); setDbRequired(required);
      setLocalLayout(resolvedLayout); setDbLayout(resolvedLayout);
      setDbHidden(hidden);
      setReqMsg({ text: t.requiredFields.saveSuccess, isError: false });
    } catch {
      setReqMsg({ text: t.requiredFields.saveError, isError: true });
    }
    setSavingReq(false);
  };

  const dirty = useMemo(
    () =>
      isDirty(dbTemplates, templates) ||
      !sameFieldMap(dbRequired, required) ||
      JSON.stringify(dbOrder) !== JSON.stringify(localOrder) ||
      JSON.stringify(dbLayout) !== JSON.stringify(localLayout) ||
      !sameFieldMap(dbHidden, hidden),
    [dbTemplates, templates, dbRequired, required, dbOrder, localOrder, dbLayout, localLayout, dbHidden, hidden],
  );

  useSettingsSaveAction({ dirty, saving: savingReq, onSave: saveRequired });

  // ── Field layout (section + within-section order) ──
  const allEmployeeKeys = useMemo(
    () => [...EMPLOYEE_STANDARD_KEYS, ...templates.map((tpl) => `custom:${tpl.id}`)],
    [templates],
  );
  const displayLayout = useMemo(
    () => parseEmployeeLayout(localLayout, allEmployeeKeys),
    [localLayout, allEmployeeKeys],
  );

  const moveFieldToSection = (key: string, section: EmployeeFieldSection) => {
    const layout = displayLayout.filter((e) => e.key !== key);
    let insertAt = -1;
    for (let i = layout.length - 1; i >= 0; i--) if (layout[i].section === section) { insertAt = i + 1; break; }
    if (insertAt < 0) {
      const tIdx = EMPLOYEE_FIELD_SECTIONS.indexOf(section);
      insertAt = layout.findIndex((e) => EMPLOYEE_FIELD_SECTIONS.indexOf(e.section) > tIdx);
      if (insertAt < 0) insertAt = layout.length;
    }
    layout.splice(insertAt, 0, { key, section });
    setLocalLayout(layout); setReqMsg(null);
  };

  const reorderSection = (section: EmployeeFieldSection, nextKeys: string[]) => {
    let p = 0;
    const layout = displayLayout.map((e) =>
      e.section === section ? { key: nextKeys[p++], section } : e,
    );
    setLocalLayout(layout); setReqMsg(null);
  };

  const promptMoveSection = (key: string, current: EmployeeFieldSection) => {
    Alert.alert(
      locale === 'en' ? 'Move to section' : 'Mover a sección',
      undefined,
      [
        ...EMPLOYEE_FIELD_SECTIONS.filter((s) => s !== current).map((s) => ({
          text: secLabel(s),
          onPress: () => moveFieldToSection(key, s),
        })),
        { text: full.common.buttons.cancel, style: 'cancel' as const },
      ],
    );
  };

  const removeTemplate = (id: string) => {
    Alert.alert('', t.customFields.confirmDelete, [
      { text: full.common.buttons.cancel, style: 'cancel' },
      {
        text: full.common.buttons.delete,
        style: 'destructive',
        onPress: () => {
          setTemplates((prev) => prev.filter((tpl) => tpl.id !== id));
          setLocalOrder((prev) => prev.filter((k) => k !== `custom:${id}`));
        },
      },
    ]);
  };

  const onTemplateSubmit = (data: {
    field_label: string;
    field_label_es: string | null;
    field_label_en: string | null;
    field_type: FieldType;
    field_options: string[] | null;
    required: boolean;
    field_key: string;
    field_config: { integerOnly?: boolean; multi?: boolean; thousands?: boolean };
  }) => {
    if (editing) {
      setTemplates((prev) =>
        prev.map((tpl) =>
          tpl.id === editing.id
            ? { ...tpl, field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en, field_type: data.field_type, field_options: data.field_options, required: data.required, field_config: data.field_config }
            : tpl,
        ),
      );
    } else {
      const newTpl: FieldTemplate = {
        id: newTempId(),
        field_key: data.field_key,
        field_label: data.field_label, field_label_es: data.field_label_es, field_label_en: data.field_label_en,
        field_type: data.field_type,
        field_options: data.field_options,
        required: data.required,
        sort_order: templates.length,
        field_config: data.field_config,
      };
      setTemplates((prev) => [...prev, newTpl]);
      setLocalOrder((prev) => prev.includes(`custom:${newTpl.id}`) ? prev : [...prev, `custom:${newTpl.id}`]);
    }
    setModalOpen(false);
  };

  return (
    <View className="gap-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <SectionHeader
            icon={<Users size={18} color={c.primary} />}
            title={t.employeesSection.title}
            subtitle={t.employeesSection.subtitle}
          />
        </View>
        <Pressable
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-primary active:opacity-80"
        >
          <Plus size={14} color="#FFFFFF" />
          <Text className="text-white text-xs font-semibold">{t.customFields.addBtn}</Text>
        </Pressable>
      </View>

      {/* Legend: what the grip / eye / switch on each row mean. */}
      <FieldListLegend />

      <View className="gap-4">
        {EMPLOYEE_FIELD_SECTIONS.map((section) => {
          const keys = employeeFieldsInSection(displayLayout, section);
          if (keys.length === 0) return null;
          return (
            <View key={section}>
              <Text className="text-[11px] font-semibold uppercase tracking-wide text-faint mb-1.5 px-1">{secLabel(section)}</Text>
              <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
                <SortableList<{ id: string }>
                  items={keys.map((k) => ({ id: k }))}
                  onReorder={(next) => reorderSection(section, next.map((n) => n.id))}
                  renderItem={(item, i) => {
                    const key = item.id;
                    const isCustom = key.startsWith('custom:');
                    const tpl = isCustom ? templates.find((it) => `custom:${it.id}` === key) : null;
                    const label = isCustom ? (tpl?.field_label ?? key) : (FIELD_LABELS[key] ?? key);
                    const lastInSec = i === keys.length - 1;
                    return (
                      <View className={`flex-row items-center gap-2 px-4 py-3 ${lastInSec ? '' : 'border-b border-border-soft'}`}>
                        <View className="p-1 -ml-1">
                          <GripVertical size={16} color={c.faint} />
                        </View>
                        <View className="flex-1">
                          <View className="flex-row items-center gap-1.5 flex-wrap">
                            {isCustom ? <Sparkles size={12} color={c.primary} /> : null}
                            <Text className="text-sm text-ink">{label}</Text>
                            {isCustom && tpl?.required ? (
                              <View className="bg-orange-500/10 px-2 py-0.5 rounded-full">
                                <Text className="text-[10px] text-orange-600 font-semibold">{t.customFields.requiredBadge}</Text>
                              </View>
                            ) : null}
                          </View>
                          {isCustom && tpl ? (
                            <Text className="text-xs text-faint mt-0.5">
                              {t.fieldTypes[tpl.field_type]}
                              {tpl.field_type === 'select' && tpl.field_options?.length ? ` · ${tpl.field_options.join(', ')}` : ''}
                            </Text>
                          ) : null}
                        </View>
                        {isCustom ? (
                          <Pressable onPress={() => promptMoveSection(key, section)} className="p-2 rounded-lg active:bg-border-soft" hitSlop={4}>
                            <FolderInput size={15} color={c.muted} />
                          </Pressable>
                        ) : null}
                        {!isCustom ? (
                          <View className="flex-row items-center gap-1">
                            {!EMPLOYEE_FIELDS_ALWAYS_SHOWN.includes(key) && (
                              <Pressable onPress={() => toggleHidden(key)} className="p-2 rounded-lg active:bg-border-soft">
                                {hidden[key] ? <EyeOff size={16} color={c.faint} /> : <Eye size={16} color={c.muted} />}
                              </Pressable>
                            )}
                            <Toggle value={!!required[key]} onValueChange={() => toggleRequired(key)} />
                          </View>
                        ) : (
                          <>
                            <Pressable onPress={() => { if (tpl) { setEditing(tpl); setModalOpen(true); } }} className="p-2 rounded-lg active:bg-blue-500/10">
                              <Pencil size={14} color={c.primary} />
                            </Pressable>
                            <Pressable onPress={() => tpl && removeTemplate(tpl.id)} className="p-2 rounded-lg active:bg-red-500/10">
                              <Trash2 size={14} color={c.danger} />
                            </Pressable>
                          </>
                        )}
                      </View>
                    );
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
      <StatusMsg msg={reqMsg} />

      <FieldTemplateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
        templates={templates}
        onSubmit={onTemplateSubmit}
      />
    </View>
  );
}

// Draft-aware modal: collects the form data, runs the duplicate-key check,
// then hands the payload back to the section via onSubmit. The section
// decides whether this is an add (push a temp-id row into local state) or
// an update (replace by id) and is responsible for closing the modal.
function FieldTemplateModal({
  open,
  onClose,
  editing,
  templates,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  editing: FieldTemplate | null;
  templates: FieldTemplate[];
  onSubmit: (data: {
    field_label: string;
    field_label_es: string | null;
    field_label_en: string | null;
    field_type: FieldType;
    field_options: string[] | null;
    required: boolean;
    field_key: string;
    field_config: { integerOnly?: boolean; multi?: boolean; thousands?: boolean };
  }) => void;
}) {
  const { t: full, locale } = useLang();
  const t = full.dashboard.settings;

  const [labelEs, setLabelEs] = useState('');
  const [labelEn, setLabelEn] = useState('');
  const [type, setType] = useState<FieldType>('text');
  const [optionsRaw, setOptionsRaw] = useState('');
  const [required, setRequired] = useState(false);
  const [integerOnly, setIntegerOnly] = useState(false);
  const [thousands, setThousands] = useState(false);
  const [multi, setMulti] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editing) {
      // Legacy fields (no override yet) seed the current-locale box.
      setLabelEs(editing.field_label_es ?? (locale === 'es' ? editing.field_label : ''));
      setLabelEn(editing.field_label_en ?? (locale === 'en' ? editing.field_label : ''));
      setType(editing.field_type);
      setRequired(editing.required);
      setOptionsRaw(editing.field_options?.join('\n') ?? '');
      const cfg = parseFieldConfig(editing.field_config);
      setIntegerOnly(cfg.integerOnly === true);
      setThousands(cfg.thousands === true);
      setMulti(cfg.multi === true);
    } else {
      setLabelEs('');
      setLabelEn('');
      setType('text');
      setRequired(false);
      setOptionsRaw('');
      setIntegerOnly(false);
      setThousands(false);
      setMulti(false);
    }
    setError('');
  }, [editing, open, locale]);

  const FIELD_TYPE_OPTIONS = [
    { value: 'text', label: t.fieldTypes.text },
    { value: 'note', label: t.fieldTypes.note },
    { value: 'number', label: t.fieldTypes.number },
    { value: 'date', label: t.fieldTypes.date },
    { value: 'boolean', label: t.fieldTypes.boolean },
    { value: 'select', label: t.fieldTypes.select },
  ];

  const onSave = () => {
    if (!labelEs.trim() && !labelEn.trim()) {
      setError(t.customFields.errorNameRequired);
      return;
    }
    const primary = primaryFieldLabel(labelEs, labelEn);
    const key = toKey(primary);
    if (!editing && templates.some((tpl) => tpl.field_key === key)) {
      setError(t.customFields.errorDuplicate);
      return;
    }
    const options =
      type === 'select'
        ? optionsRaw.split('\n').map((s) => s.trim()).filter(Boolean)
        : null;
    const field_config: { integerOnly?: boolean; multi?: boolean; thousands?: boolean } = {};
    if (type === 'number' && integerOnly) field_config.integerOnly = true;
    if (type === 'number' && thousands) field_config.thousands = true;
    if (type === 'select' && multi) field_config.multi = true;
    onSubmit({
      field_label: primary,
      field_label_es: labelEs.trim() || null,
      field_label_en: labelEn.trim() || null,
      field_type: type,
      field_options: options,
      required,
      field_key: key,
      field_config,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? t.customFields.editModalTitle : t.customFields.addModalTitle}
    >
      <View className="gap-4">
        <Input
          label={t.customFields.fieldNameLabelEs}
          placeholder={t.customFields.fieldNamePlaceholder}
          value={labelEs}
          onChangeText={setLabelEs}
          autoCapitalize="sentences"
        />
        <Input
          label={t.customFields.fieldNameLabelEn}
          placeholder={t.customFields.fieldNamePlaceholder}
          value={labelEn}
          onChangeText={setLabelEn}
          autoCapitalize="sentences"
        />
        <Text className="text-xs text-faint -mt-2">{t.customFields.translationHint}</Text>

        <Select
          label={t.customFields.fieldTypeLabel}
          value={type}
          onValueChange={(v) => setType(v as FieldType)}
          options={FIELD_TYPE_OPTIONS}
        />

        {type === 'select' ? (
          <View>
            <Input
              label={t.customFields.optionsLabel}
              placeholder={t.customFields.optionsPlaceholder}
              value={optionsRaw}
              onChangeText={setOptionsRaw}
              multiline
              numberOfLines={4}
              style={{ minHeight: 80, textAlignVertical: 'top' }}
            />
            <Text className="text-xs text-faint mt-1">{t.customFields.optionsHint}</Text>
          </View>
        ) : null}

        {type === 'select' ? (
          <View className="flex-row items-center justify-between bg-surface rounded-xl px-4 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-sm text-ink">{t.customFields.multiToggleLabel}</Text>
              <Text className="text-xs text-faint mt-0.5">{t.customFields.multiHint}</Text>
            </View>
            <Toggle value={multi} onValueChange={setMulti} />
          </View>
        ) : null}

        {type === 'number' ? (
          <View className="flex-row items-center justify-between bg-surface rounded-xl px-4 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-sm text-ink">{t.customFields.integerOnlyToggleLabel}</Text>
              <Text className="text-xs text-faint mt-0.5">{t.customFields.integerOnlyHint}</Text>
            </View>
            <Toggle value={integerOnly} onValueChange={setIntegerOnly} />
          </View>
        ) : null}

        {type === 'number' ? (
          <View className="flex-row items-center justify-between bg-surface rounded-xl px-4 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-sm text-ink">{t.customFields.thousandsToggleLabel}</Text>
              <Text className="text-xs text-faint mt-0.5">{t.customFields.thousandsHint}</Text>
            </View>
            <Toggle value={thousands} onValueChange={setThousands} />
          </View>
        ) : null}

        <View className="flex-row items-center justify-between bg-surface rounded-xl px-4 py-3">
          <Text className="text-sm text-ink">{t.customFields.requiredToggleLabel}</Text>
          <Toggle value={required} onValueChange={setRequired} />
        </View>

        {error ? (
          <View className="bg-red-500/10 border border-red-100 rounded-xl px-4 py-3">
            <Text className="text-red-600 text-sm">{error}</Text>
          </View>
        ) : null}

        <Button onPress={onSave} fullWidth>
          <Text className="text-white font-semibold">{editing ? t.customFields.updateFieldBtn : t.customFields.addFieldBtn}</Text>
        </Button>
      </View>
    </Modal>
  );
}

// ─── Account section ──────────────────────────────────────────────────────
/**
 * Interface language. Mobile had NO in-app switcher at all — the only way to
 * change language was iOS Settings, which changes it for every app on the
 * phone. That also meant setLocale never ran, so syncUserLocale never ran, so
 * a mobile-only user's locale was never written to their profile and Supabase
 * sent their auth emails in the wrong language (LangProvider documents this).
 *
 * Precedence is deliberate: picking here writes to AsyncStorage, which wins
 * over the device locale on every later launch. Anyone who never touches it
 * keeps following their phone. Storage is per device, so one person can run
 * the app in English while their crew runs it in Spanish on the same business.
 *
 * No save button — setLocale applies immediately and persists itself.
 */
export function LanguageSection() {
  const { t: full, locale, setLocale, locales, labels, followingDevice, followDevice } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings.language;

  // Automatic first, then one row per locale. A radio list rather than pills:
  // three options don't fit side by side, and it stays readable if more
  // languages are added.
  const rows: Array<{ key: string; label: string; hint?: string; active: boolean; onPress: () => void }> = [
    ...(followDevice
      ? [{
          key: 'auto',
          label: t.autoOption,
          hint: t.autoHint,
          active: !!followingDevice,
          onPress: followDevice,
        }]
      : []),
    ...locales.map(l => ({
      key: l,
      label: labels[l],
      active: !followingDevice && l === locale,
      onPress: () => setLocale(l),
    })),
  ];

  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Globe size={18} color={c.primary} />}
        title={t.heading}
        subtitle={t.subtitle}
      />
      <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
        {rows.map((r, i) => (
          <Pressable
            key={r.key}
            onPress={r.onPress}
            className={`flex-row items-center px-4 py-3.5 active:bg-border-soft ${
              i > 0 ? 'border-t border-border-soft' : ''
            }`}
          >
            <View className="flex-1">
              <Text className="text-sm text-ink">{r.label}</Text>
              {r.hint ? <Text className="text-xs text-faint mt-0.5">{r.hint}</Text> : null}
            </View>
            {r.active ? <Check size={18} color={c.primary} /> : null}
          </Pressable>
        ))}
      </View>
      <Text className="text-xs text-faint">{t.savedNote}</Text>
    </View>
  );
}

/** `children` render between the password card and the danger zone — the page
 *  composes what goes there (today: the Ami consent card). Anything passed as a
 *  plain sibling AFTER <AccountSection /> would land below "Cerrar sesión", which
 *  is the wrong place for an ordinary setting. */
export function AccountSection({ children }: { children?: ReactNode }) {
  const sheetSides = useSheetSides();
  const supabase = createSupabaseClient();
  const router = useRouter();
  const { user, currentRole } = useApp();
  const logout = useAuthStore((s) => s.logout);
  const businesses = useAuthStore((s) => s.businesses);
  const business = useAuthStore((s) => s.business);
  const activeBusinessId = useAuthStore((s) => s.activeBusinessId);
  const roles = useAuthStore((s) => s.roles);
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;

  // GoTrue answers in English and names raw character classes; map its
  // rejection onto the localized strings instead of surfacing error.message.
  const passwordErrorText = (error: unknown) => {
    switch (classifyPasswordError(error as { code?: string; message?: string; reasons?: string[] })) {
      case 'pwned':         return t.password.errorPwned;
      case 'characters':    return t.password.errorWeak;
      case 'length':        return t.password.errorMinLength;
      case 'same':          return t.password.errorSamePassword;
      case 'current-wrong': return t.password.errorCurrentWrong;
      default: {
        // Nothing matched — fall back to the server's own wording rather than
        // swallowing a real error into a vague one.
        const msg = (error as { message?: string } | null)?.message ?? '';
        return t.password.errorPrefix.replace('{{message}}', msg);
      }
    }
  };

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ text: string; isError: boolean } | null>(null);
  // Collapsed until asked for — the fields aren't sitting there on every visit.
  const [pwOpen, setPwOpen] = useState(false);

  // ── Profile name (first/last) — lives in public.profiles, editable here.
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name')
        .eq('id', user.id)
        .maybeSingle();
      if (cancelled || !data) return;
      setFirstName(data.first_name ?? '');
      setLastName(data.last_name ?? '');
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const onSaveName = async () => {
    if (!user) return;
    setSavingName(true);
    setNameMsg(null);
    const { error } = await supabase
      .from('profiles')
      .update({ first_name: firstName.trim(), last_name: lastName.trim() })
      .eq('id', user.id);
    setSavingName(false);
    setNameMsg(
      error
        ? { text: t.account.nameSaveError, isError: true }
        : { text: t.account.nameSaveSuccess, isError: false },
    );
  };

  const onSavePassword = async () => {
    if (!currentPw) {
      setPwMsg({ text: t.password.errorCurrentRequired, isError: true });
      return;
    }
    if (newPw.length < PASSWORD_MIN_LENGTH) {
      setPwMsg({ text: t.password.errorMinLength, isError: true });
      return;
    }
    // Same character classes the Supabase project enforces — checked here so
    // the user is corrected in Spanish instead of by GoTrue's English list.
    if (!passwordMeetsPolicy(newPw)) {
      setPwMsg({ text: t.password.errorWeak, isError: true });
      return;
    }
    setSavingPw(true);
    setPwMsg(null);
    // Re-authenticate with the current password first — updateUser() alone
    // doesn't verify the old password, so without this anyone on an unlocked
    // session could reset it.
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user?.email ?? '',
      password: currentPw,
    });
    if (verifyError) {
      setSavingPw(false);
      setPwMsg({ text: t.password.errorCurrentWrong, isError: true });
      return;
    }
    // current_password is required by the project ("Require current password
    // when updating"): without it the server rejects, and more importantly
    // WITH it the check is server-side, so a stolen access token can no longer
    // change the password by calling the API and skipping this form.
    const { error } = await supabase.auth.updateUser({
      password: newPw,
      current_password: currentPw,
    });
    setSavingPw(false);
    if (error) {
      setPwMsg({ text: passwordErrorText(error), isError: true });
    } else {
      setPwMsg({ text: t.password.successMsg, isError: false });
      setCurrentPw('');
      setNewPw('');
      setPwOpen(false);
    }
  };

  // One-handed: a bottom sheet instead of a centered iOS alert.
  const [logoutOpen, setLogoutOpen] = useState(false);
  const confirmLogout = () => setLogoutOpen(true);

  // Plans & pricing bottom sheet. Subscriptions are bought/managed on the WEB
  // (iOS/Android can't sell digital subs in-app); this sheet shows the catalog
  // and the web CTA.
  const [pricingOpen, setPricingOpen] = useState(false);

  // ── Subscription status — derived from the active business via shared
  // helpers. Manage/buy actions hand off to the web billing page.
  const openWebBilling = () =>
    Linking.openURL(
      `${WEB_APP_URL}/dashboard/ajustes?tab=cuenta`,
    ).catch(() => {});

  const sub: SubscriptionInfo | null = business
    ? {
        plan: business.plan,
        subscription_status: business.subscription_status,
        trial_ends_at: business.trial_ends_at,
        current_period_end: business.current_period_end,
      }
    : null;

  // When a canceled plan ends (migration 244) — its own query, not the app-wide
  // business select, so the column missing can't break loading.
  const [planEndsAt, setPlanEndsAt] = useState<string | null>(null);
  useEffect(() => {
    if (!business?.id) return;
    let cancelled = false;
    void supabase.from('businesses').select('subscription_cancel_at').eq('id', business.id).single()
      .then(({ data }: { data: { subscription_cancel_at?: string | null } | null }) => {
        if (!cancelled) setPlanEndsAt(data?.subscription_cancel_at ?? null);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id, business?.subscription_status, business?.current_period_end]);

  const subState = (() => {
    if (!sub) return null;
    const status = sub.subscription_status;
    if (status === 'trialing' && isInTrial(sub)) {
      const days = trialDaysLeft(sub) ?? 0;
      return {
        title: locale === 'en' ? 'Free trial' : 'Prueba gratis',
        detail:
          locale === 'en'
            ? `${days} ${days === 1 ? 'day' : 'days'} left`
            : `te quedan ${days} ${days === 1 ? 'día' : 'días'}`,
        action: 'plans' as const,
      };
    }
    if (status === 'active') {
      const planKey = activePlanKey(sub);
      const plan = PLANS.find((p) => p.key === planKey);
      const planName = plan ? plan.copy[locale].name : null;
      // Only show a period when we actually have one (a real paid sub). A
      // grandfathered/free 'active' business has no plan + no period — don't
      // invent "· Mensual".
      const period =
        business?.billing_period === 'annual'
          ? locale === 'en' ? 'Annual' : 'Anual'
          : business?.billing_period === 'monthly'
            ? locale === 'en' ? 'Monthly' : 'Mensual'
            : null;
      // Show WHICH plan is active: known plan name, else the raw plan key
      // (capitalized — e.g. a custom/legacy key), else "custom plan" for
      // grandfathered actives with no plan set.
      const rawPlan = (sub.plan ?? '').trim();
      const fallbackName = rawPlan
        ? rawPlan.charAt(0).toUpperCase() + rawPlan.slice(1)
        : locale === 'en' ? 'Custom plan' : 'Plan personalizado';
      const shownName = planName ?? fallbackName;
      const detail = period ? `${shownName} · ${period}` : shownName;
      // Canceled, still active until the paid period runs out. States the date
      // only — no "renew" prompt: App Store 3.1.1 bars steering to purchases
      // outside the app (web Ajustes carries the renew hint).
      const ending = planEndsAt
        ? (() => {
            const d = new Date(planEndsAt).toLocaleDateString(locale === 'en' ? 'en-US' : 'es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
            return locale === 'en' ? `Canceled — your plan ends on ${d}` : `Cancelado — tu plan termina el ${d}`;
          })()
        : null;
      return {
        title: locale === 'en' ? 'Plan' : 'Plan',
        detail,
        ending,
        action: 'web' as const,
      };
    }
    if (status === 'past_due') {
      return {
        title: locale === 'en' ? 'Payment pending' : 'Pago pendiente',
        detail: '',
        action: 'web' as const,
      };
    }
    // canceled / none / expired trial.
    return {
      title: locale === 'en' ? 'No active plan' : 'Sin plan activo',
      detail: isTrialExpired(sub)
        ? locale === 'en'
          ? 'Your trial ended'
          : 'Tu prueba terminó'
        : '',
      action: 'plans' as const,
    };
  })();

  return (
    <View className="gap-4">
      {/* Account info card */}
      <View className="bg-card rounded-2xl border border-border-soft p-5 gap-4">
        <SectionHeader
          icon={<UserIcon size={18} color={c.primary} />}
          title={t.account.heading}
          subtitle={t.account.subtitle}
        />
        <Input
          label={t.account.firstNameLabel}
          value={firstName}
          onChangeText={setFirstName}
          autoCapitalize="words"
        />
        <Input
          label={t.account.lastNameLabel}
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
        />
        <StatusMsg msg={nameMsg} />
        <Button onPress={onSaveName} loading={savingName} fullWidth>
          <Text className="text-white font-semibold">{t.account.saveNameBtn}</Text>
        </Button>
        <View className="gap-1 pt-2 border-t border-border-soft">
          <Text className="text-xs text-muted">{t.account.emailLabel}</Text>
          <Text className="text-sm font-medium text-ink">{user?.email ?? '—'}</Text>
        </View>
        <View className="gap-1">
          <Text className="text-xs text-muted">{t.account.roleLabel}</Text>
          <Text className="text-sm font-medium text-ink">
            {currentRole ? roleLabel(currentRole, locale) : '—'}
          </Text>
        </View>
      </View>

      {/* Businesses you belong to — shows every workspace the user is a member
          of, with their role per business. Read-only list; switching active
          business still happens via the header BusinessSwitcher. */}
      <View className="bg-card rounded-2xl border border-border-soft p-5 gap-3">
        <SectionHeader
          icon={<Building2 size={18} color={c.primary} />}
          title={t.account.businessesHeading}
          subtitle={t.account.businessesSubtitle}
        />
        {businesses.length === 0 ? (
          <Text className="text-sm text-muted">{t.account.businessesEmpty}</Text>
        ) : (
          <View className="bg-surface rounded-xl overflow-hidden">
            {businesses.map((b, i) => {
              const role = roles[b.id];
              const isActive = b.id === activeBusinessId;
              return (
                <View
                  key={b.id}
                  className={`flex-row items-center gap-3 px-4 py-3 ${
                    i < businesses.length - 1 ? 'border-b border-border-soft' : ''
                  }`}
                >
                  <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center shrink-0">
                    <Building2 size={14} color={c.primary} />
                  </View>
                  <Text className="flex-1 text-sm font-semibold text-ink">
                    {b.name}
                    {isActive ? ' •' : ''}
                  </Text>
                  {role ? (
                    <View className="bg-primary/10 rounded-full px-2.5 py-1 shrink-0">
                      <Text className="text-xs font-semibold text-primary">
                        {roleLabel(role, locale)}
                      </Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        {/* Create another business — reuses the existing onboarding flow. */}
        <Pressable
          onPress={() => router.push('/onboarding?adding=1' as never)}
          className="flex-row items-center gap-3 px-4 py-3 rounded-xl border border-primary/20 bg-primary/5 active:opacity-70"
        >
          <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center shrink-0">
            <Plus size={16} color={c.primary} />
          </View>
          <Text className="flex-1 text-sm font-semibold text-primary">
            {full.dashboard.workspaces.createBusiness}
          </Text>
        </Pressable>
      </View>

      {/* Subscription — reflects the active business' plan/trial. Buying and
          managing happen on the web (no in-app digital-subscription sale). */}
      {subState ? (
        <View className="bg-card rounded-2xl border border-border-soft p-5 gap-3">
          <SectionHeader
            icon={<CreditCard size={18} color={c.primary} />}
            title={locale === 'en' ? 'Subscription' : 'Suscripción'}
            subtitle={locale === 'en' ? 'Your plan and billing' : 'Tu plan y facturación'}
          />
          <View className="bg-surface rounded-xl px-4 py-3">
            <Text className="text-sm font-semibold text-ink">{subState.title}</Text>
            {subState.detail ? (
              <Text className="text-xs text-muted mt-0.5">{subState.detail}</Text>
            ) : null}
            {'ending' in subState && subState.ending ? (
              <Text className="text-xs font-medium text-amber-600 mt-1">{subState.ending}</Text>
            ) : null}
          </View>

          {/* Always available — a subscribed account can still browse the
              catalog (the sheet marks its current plan). */}
          <Pressable
            onPress={() => setPricingOpen(true)}
            className="flex-row items-center gap-3 px-4 py-3 rounded-xl border border-primary/20 bg-primary/5 active:opacity-70"
          >
            <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center shrink-0">
              <Sparkles size={16} color={c.primary} />
            </View>
            <Text className="flex-1 text-sm font-semibold text-primary">
              {locale === 'en' ? 'See plans' : 'Ver planes'}
            </Text>
            <ChevronRight size={18} color={c.faint} />
          </Pressable>

          {subState.action === 'plans' ? null : Platform.OS === 'ios' ? (
            // App Store guideline 3.1.1: no in-app link to an external (non-IAP)
            // purchase/management flow for digital subs. iOS shows a neutral,
            // non-tappable note instead of the "Manage on the web" link.
            <View className="flex-row items-center gap-3 px-4 py-3 rounded-xl border border-border-soft bg-surface">
              <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center shrink-0">
                <CreditCard size={16} color={c.primary} />
              </View>
              <Text className="flex-1 text-sm text-muted">
                {locale === 'en'
                  ? 'Manage your plan at amixos.com'
                  : 'Administra tu plan en amixos.com'}
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={openWebBilling}
              className="flex-row items-center gap-3 px-4 py-3 rounded-xl border border-border-soft bg-surface active:opacity-70"
            >
              <View className="w-8 h-8 rounded-lg bg-primary/10 items-center justify-center shrink-0">
                <ExternalLink size={16} color={c.primary} />
              </View>
              <Text className="flex-1 text-sm font-semibold text-ink">
                {locale === 'en' ? 'Manage on the web' : 'Administrar en la web'}
              </Text>
              <ChevronRight size={18} color={c.faint} />
            </Pressable>
          )}
        </View>
      ) : null}

      <PricingModal visible={pricingOpen} onClose={() => setPricingOpen(false)} />

      {/* Password card */}
      <View className="bg-card rounded-2xl border border-border-soft p-5 gap-4">
        <SectionHeader
          icon={<Lock size={18} color={c.primary} />}
          title={t.password.heading}
          subtitle={t.password.subtitle}
        />
        {!pwOpen ? (
          <>
            <StatusMsg msg={pwMsg} />
            <Button variant="secondary" onPress={() => { setPwMsg(null); setPwOpen(true); }} fullWidth>
              <Text className="text-ink font-semibold">{t.password.heading}</Text>
            </Button>
          </>
        ) : (
        <>
        <Input
          label={t.password.currentPasswordLabel}
          placeholder={t.password.currentPasswordPlaceholder}
          secureTextEntry={!showCurrentPw}
          value={currentPw}
          onChangeText={setCurrentPw}
          rightIcon={
            <Pressable
              onPress={() => setShowCurrentPw(v => !v)}
              hitSlop={8}
              accessibilityLabel={showCurrentPw ? t.password.hidePassword : t.password.showPassword}
            >
              {showCurrentPw ? <EyeOff size={18} color={c.faint} /> : <Eye size={18} color={c.faint} />}
            </Pressable>
          }
        />
        <Input
          label={t.password.newPasswordLabel}
          placeholder={t.password.newPasswordPlaceholder}
          secureTextEntry={!showNewPw}
          value={newPw}
          onChangeText={setNewPw}
          rightIcon={
            <Pressable
              onPress={() => setShowNewPw(v => !v)}
              hitSlop={8}
              accessibilityLabel={showNewPw ? t.password.hidePassword : t.password.showPassword}
            >
              {showNewPw ? <EyeOff size={18} color={c.faint} /> : <Eye size={18} color={c.faint} />}
            </Pressable>
          }
        />
        {/* State the rule up front — the project rejects passwords missing a
            character class, and being told after a failed submit is the worse
            way to learn it. */}
        <Text className="text-xs -mt-2 mb-1" style={{ color: c.faint }}>
          {t.password.requirementsHint}
        </Text>
        <StatusMsg msg={pwMsg} />
        <Button onPress={onSavePassword} loading={savingPw} fullWidth>
          <Text className="text-white font-semibold">{t.password.saveBtn}</Text>
        </Button>
        <Button
          variant="secondary"
          onPress={() => { setPwOpen(false); setCurrentPw(''); setNewPw(''); setPwMsg(null); }}
          disabled={savingPw}
          fullWidth
        >
          <Text className="text-ink font-semibold">{full.common.buttons.cancel}</Text>
        </Button>
        </>
        )}
      </View>

      {children}

      {/* Account + business deletion (App Store 5.1.1(v)). */}

      <AccountDangerZone />


      <Pressable
        onPress={confirmLogout}
        className="flex-row items-center justify-center gap-2 py-4 rounded-2xl bg-card border border-red-100 active:bg-red-500/10"
      >
        <LogOut size={18} color={c.danger} />
        <Text className="text-sm font-semibold text-red-600">
          {full.dashboard.sidebar.logout}
        </Text>
      </Pressable>

      {/* Sign-out confirmation — bottom sheet (one-handed) */}
      <RNModal visible={logoutOpen} transparent animationType="fade" onRequestClose={() => setLogoutOpen(false)}>
        {/* Backdrop is an absolute FIRST child and the card a plain sibling,
            per the sheet contract in CLAUDE.md: nesting the card inside the
            backdrop Pressable stops its ScrollView receiving drags. */}
        <View className="flex-1 justify-end">
          <Pressable
            onPress={() => setLogoutOpen(false)}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' }}
          />
          <View className="bg-card rounded-t-3xl px-5 pb-10 pt-4" style={sheetSides}>
            <View className="items-center mb-4">
              <View className="w-10 h-1 bg-border rounded-full" />
            </View>
            <View className="items-center mb-5 gap-2">
              <View className="w-12 h-12 rounded-2xl bg-red-500/10 items-center justify-center">
                <LogOut size={22} color={c.danger} />
              </View>
              <Text className="text-lg font-bold text-ink">{full.dashboard.sidebar.logout}</Text>
              <Text className="text-sm text-muted text-center">{t.account.logoutConfirm}</Text>
            </View>
            <View className="gap-2.5">
              <Pressable
                onPress={() => { setLogoutOpen(false); logout(); }}
                style={{ backgroundColor: '#DC2626' }}
                className="py-3.5 rounded-2xl items-center active:opacity-90"
              >
                <Text className="text-base font-semibold text-white">{full.dashboard.sidebar.logout}</Text>
              </Pressable>
              <Pressable
                onPress={() => setLogoutOpen(false)}
                className="py-3.5 rounded-2xl bg-border-soft items-center active:bg-border"
              >
                <Text className="text-base font-semibold text-ink">{full.common.buttons.cancel}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </RNModal>
    </View>
  );
}

// ─── Connections section ──────────────────────────────────────────────────
export function ConnectionsSection() {
  return (
    <View className="gap-7">
      <GoogleSyncSection />
    </View>
  );
}

interface GoogleStatus {
  connected: boolean;
  enabled?: boolean;
  contactGroupId?: string | null;
  contactGroupName?: string | null;
  lastSyncAt?: string | null;
  lastSyncError?: string | null;
  // Migration 286 — Gmail sending + Gmail-only connections.
  gmailSend?: boolean;
  googleEmail?: string | null;
  contactsSync?: boolean;
  contactsScope?: boolean;
  /** Business sending account (287): set by the owner, used by everyone. */
  businessSender?: { email: string | null; ok: boolean; isMe: boolean } | null;
  isOwner?: boolean;
}

function GoogleSyncSection() {
  const { t: full } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings.google;
  // Per-business sync: every Google Sync action targets the currently active
  // business. Switching workspaces (via the business switcher) automatically
  // re-fetches the status for the new business and shows its connection
  // state independently.
  const { business } = useApp();

  const [status, setStatus] = useState<GoogleStatus>({ connected: false });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  // True when the status CHECK failed (missing API config, network, non-2xx)
  // — rendered differently from a real "disconnected" answer so a transport
  // problem doesn't masquerade as a disconnected account.
  const [statusError, setStatusError] = useState(false);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  // Notes-template state — lets the user stuff custom-field values into the
  // Google biography for iPhone Contacts visibility.
  const [notesTemplate, setNotesTemplate] = useState<string>('');
  const [templateLoaded, setTemplateLoaded] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateMsg, setTemplateMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [availableFields, setAvailableFields] = useState<string[]>([]);

  const supabase = createSupabaseClient();
  const apiBaseUrl = getApiBaseUrl();
  const businessId = business?.id ?? null;

  const fetchStatus = async () => {
    if (!businessId) return;
    if (!apiBaseUrl) {
      setStatusError(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const jwt = await getJwt();
      const res = await fetch(`${apiBaseUrl}/api/v1/google-sync/status?business_id=${businessId}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      });
      if (res.ok) {
        const json = await res.json();
        setStatus(json.data ?? { connected: false });
        setStatusError(false);
      } else {
        setStatusError(true);
      }
    } catch {
      setStatus({ connected: false });
      setStatusError(true);
    }
    setLoading(false);
  };

  const fetchGroups = async () => {
    if (!apiBaseUrl || !businessId) return;
    try {
      const jwt = await getJwt();
      const res = await fetch(`${apiBaseUrl}/api/v1/google-sync/contact-groups?business_id=${businessId}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      });
      if (res.ok) {
        const json = await res.json();
        setGroups(json.data ?? []);
      }
    } catch {
      setGroups([]);
    }
  };

  // Re-fetch status whenever the active business changes — connection state
  // is per-business, so switching workspaces should immediately reflect
  // that business's own credentials.
  useEffect(() => {
    void fetchStatus();
  }, [businessId]);

  useEffect(() => {
    if (status.connected) void fetchGroups();
  }, [status.connected, businessId]);

  // Load the saved template + available custom field labels (so we can
  // show the user which placeholders are valid). Runs once the business
  // is known. Loading state lets us avoid wiping a user-typed value
  // before the saved one comes back.
  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    (async () => {
      const [{ data: biz }, { data: tpl }] = await Promise.all([
        supabase
          .from('businesses')
          .select('google_sync_notes_template')
          .eq('id', businessId)
          .maybeSingle(),
        supabase
          .from('client_field_templates')
          .select('field_label')
          .eq('business_id', businessId)
          .order('sort_order'),
      ]);
      if (cancelled) return;
      setNotesTemplate(((biz as { google_sync_notes_template: string | null } | null)
        ?.google_sync_notes_template) ?? '');
      setTemplateLoaded(true);
      // {{Notas}} is always offered as a default placeholder so the user
      // can position their own notes anywhere in the template. Show it
      // first; custom-field labels follow.
      const customLabels = ((tpl as { field_label: string }[] | null) ?? [])
        .map(r => r.field_label)
        .filter(Boolean);
      setAvailableFields(['Notas', ...customLabels]);
    })();
    return () => {
      cancelled = true;
    };
  }, [businessId, supabase]);

  const onSaveTemplate = async () => {
    if (!businessId) return;
    setSavingTemplate(true);
    setTemplateMsg(null);
    const trimmed = notesTemplate.trim();
    const { error } = await supabase
      .from('businesses')
      .update({ google_sync_notes_template: trimmed === '' ? null : notesTemplate })
      .eq('id', businessId);
    setSavingTemplate(false);
    if (error) {
      // Show the underlying supabase error so missing columns / RLS denials
      // are diagnosable instead of being lumped into a generic message.
      setTemplateMsg({ text: `${t.templateSaveError} (${error.message})`, isError: true });
    } else {
      setTemplateMsg({ text: t.templateSaved, isError: false });
    }
  };

  // Re-apply the current template to every already-synced Google contact.
  // Queries the synced subset, confirms the count with the user, then
  // hands the IDs to the banner's update queue — throttled, persisted,
  // and cancellable just like the import flow.
  const syncBanner = useGoogleSyncBanner();
  const onReapplyTemplate = async () => {
    if (!businessId) return;
    // Pull synced clients AND synced client_contacts in parallel — the
    // notes template now renders on both surfaces (the parent client's
    // rendered template gets appended to each contact's bio), so the
    // reapply flow has to cover both to keep them in sync.
    // Paged: a plain select stops at 1000 synced rows (PostgREST cap).
    const syncedIds = (table: 'clients' | 'client_contacts') =>
      fetchAllById<{ id: string }>((afterId, pageSize) => {
        let q = supabase.from(table).select('id').eq('business_id', businessId)
          .not('google_resource_name', 'is', null).order('id', { ascending: true }).limit(pageSize);
        if (afterId) q = q.gt('id', afterId);
        return q;
      }).then(data => ({ data }));
    const [clientsRes, contactsRes] = await Promise.all([syncedIds('clients'), syncedIds('client_contacts')]);
    const clientIds = ((clientsRes.data as { id: string }[] | null) ?? []).map(r => r.id);
    const contactIds = ((contactsRes.data as { id: string }[] | null) ?? []).map(r => r.id);
    const total = clientIds.length + contactIds.length;
    if (total === 0) {
      setTemplateMsg({ text: t.templateReapplyEmpty, isError: false });
      return;
    }
    Alert.alert(
      t.templateReapplyConfirmTitle,
      t.templateReapplyConfirmBody.replace('{{count}}', String(total)),
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: t.templateReapplyConfirmBtn,
          onPress: () => {
            syncBanner.runUpdateBatch(clientIds, contactIds);
          },
        },
      ],
    );
  };

  // After connect, fetch the count of un-synced clients. If > 0, prompt
  // the user to backfill them now. Best-effort — failures are silent
  // (the user can always re-connect or sync clients individually).
  const maybeOfferBackfill = async () => {
    const jwt = await getJwt();
    if (!jwt || !apiBaseUrl || !businessId) return;
    let count = 0;
    try {
      const r = await fetch(`${apiBaseUrl}/api/v1/google-sync/unsynced-count?business_id=${businessId}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      });
      if (r.ok) {
        const j = await r.json();
        count = j?.data?.count ?? 0;
      }
    } catch {
      return;
    }
    if (count === 0) return;

    Alert.alert(
      t.backfillTitle,
      t.backfillBody.replace('{{count}}', String(count)),
      [
        { text: t.backfillSkipBtn, style: 'cancel' },
        {
          text: t.backfillSyncBtn,
          onPress: async () => {
            setBusy(true);
            setMsg({ text: t.backfillProgress.replace('{{count}}', String(count)), isError: false });
            try {
              const jwt2 = await getJwt();
              const res = await fetch(`${apiBaseUrl}/api/v1/google-sync/backfill`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt2}` },
                body: JSON.stringify({ business_id: businessId }),
              });
              if (res.ok) {
                const json = await res.json();
                const { created = 0, linked = 0 } = json?.data ?? {};
                setMsg({
                  text: `${t.backfillDoneTitle} ${t.backfillDoneBody
                    .replace('{{created}}', String(created))
                    .replace('{{linked}}', String(linked))}`,
                  isError: false,
                });
              } else {
                setMsg({ text: t.backfillFailedToast, isError: true });
              }
            } catch {
              setMsg({ text: t.backfillFailedToast, isError: true });
            }
            setBusy(false);
          },
        },
      ],
    );
  };

  // "Sync contacts" switch. Turning it on for a Gmail-only connection needs the
  // Contacts permission first → run the Contacts connect instead.
  const onContactsSyncChange = async (on: boolean) => {
    if (!businessId) return;
    if (on && !status.contactsScope) { void onConnect(); return; }
    setBusy(true);
    try {
      await fetch(`${apiBaseUrl}/api/v1/google-sync/contacts-sync`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getJwt()}` },
        body: JSON.stringify({ business_id: businessId, enabled: on }),
      });
    } finally {
      await fetchStatus();
      setBusy(false);
    }
  };

  // Owner: make (or stop making) their Gmail the business sending account (287).
  const onBusinessSenderChange = async (on: boolean) => {
    if (!businessId) return;
    setBusy(true);
    try {
      await fetch(`${apiBaseUrl}/api/v1/google-sync/business-sender`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getJwt()}` },
        body: JSON.stringify({ business_id: businessId, enabled: on }),
      });
    } finally {
      invalidateGmailSender(businessId);
      await fetchStatus();
      setBusy(false);
    }
  };

  // features 'gmail' = the "Send emails from Gmail" row.
  const onConnect = async (features?: 'gmail' | 'both') => {
    console.log('[connect] start. apiBaseUrl:', apiBaseUrl || '(EMPTY!)');
    setBusy(true);
    setMsg(null);
    const result = await linkGoogleContacts(features);
    console.log('[connect] linkGoogleContacts returned. ok:', result.ok, 'reason:', 'reason' in result ? result.reason : 'n/a');
    if (!result.ok) {
      setBusy(false);
      // `in` narrows to the failure variant. `if (!result.ok)` alone doesn't
      // narrow reliably with the project's `strict: false` tsconfig.
      if (!('reason' in result)) return;
      if (result.reason === 'cancelled') {
        setMsg({ text: t.cancelled, isError: false });
      } else {
        // Show the underlying message when present so we can see which
        // branch of linkGoogleContacts threw — otherwise every failure
        // surfaces as the unhelpful `[generic]`.
        const detail = 'message' in result && result.message ? `: ${result.message}` : '';
        setMsg({ text: `${t.connectError} [${result.reason}]${detail}`, isError: true });
      }
      return;
    }
    const jwt = await getJwt();
    console.log('[connect] jwt present:', !!jwt, 'sending to:', `${apiBaseUrl}/api/v1/google-sync/connect`);
    try {
      const res = await fetch(`${apiBaseUrl}/api/v1/google-sync/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({
          business_id: businessId,
          refresh_token: result.refresh_token,
          client_id: result.client_id,
          scopes: result.scopes,
          ...(features ? { features } : {}),
        }),
      });
      console.log('[connect] /connect response status:', res.status);
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        console.log('[connect] error body:', text);
        setMsg({ text: `${t.connectError} [HTTP ${res.status}]`, isError: true });
      } else {
        await fetchStatus();
        // Load the contact groups now. On a RECONNECT, status.connected was
        // already true (the old token was revoked, not disconnected), so the
        // status-driven effect below won't re-fire to load them — fetch them
        // explicitly so the group dropdown populates without navigating away
        // and back in.
        void fetchGroups();
        if (businessId) invalidateGmailSender(businessId);
        // Prompt to backfill existing clients. We do this AFTER refreshing
        // status so the UI is already in the connected state behind the alert.
        // Not after a Gmail-only connect — Contacts sync is off for them.
        if (features !== 'gmail') await maybeOfferBackfill();
      }
    } catch (err) {
      console.log('[connect] fetch threw:', err);
      setMsg({ text: `${t.connectError} [network]`, isError: true });
    }
    setBusy(false);
  };

  // Performs the actual disconnect API call. Split out so the dialog can
  // wire up "Keep" vs "Also remove" buttons to the same code path.
  const performDisconnect = async (deleteContacts: boolean) => {
    if (!businessId) return;
    setBusy(true);
    const jwt = await getJwt();
    try {
      await fetch(`${apiBaseUrl}/api/v1/google-sync/disconnect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({ delete_contacts: deleteContacts, business_id: businessId }),
      });
    } catch {}
    await fetchStatus();
    setBusy(false);
  };

  const onDisconnect = async () => {
    if (!businessId) return;
    // First, look up how many synced contacts will be affected so the user
    // sees the real impact in the confirmation dialog. If the count fetch
    // fails we just show "your contacts" generically.
    setBusy(true);
    let syncedCount = 0;
    try {
      const jwt = await getJwt();
      const r = await fetch(`${apiBaseUrl}/api/v1/google-sync/synced-count?business_id=${businessId}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      });
      if (r.ok) {
        const json = await r.json();
        syncedCount = json?.data?.count ?? 0;
      }
    } catch {}
    setBusy(false);

    const countLabel = syncedCount > 0
      ? t.disconnectCountWithNumber.replace('{{count}}', String(syncedCount))
      : t.disconnectCountGeneric;

    Alert.alert(
      t.disconnectTitle,
      `${t.disconnectBody}\n\n${countLabel}`,
      [
        { text: full.common.buttons.cancel, style: 'cancel' },
        { text: t.disconnectKeepBtn, onPress: () => performDisconnect(false) },
        { text: t.disconnectDeleteBtn, style: 'destructive', onPress: () => performDisconnect(true) },
      ],
    );
  };

  const onGroupChange = async (groupId: string) => {
    const found = groups.find((g) => g.id === groupId);
    setBusy(true);
    const jwt = await getJwt();
    if (!businessId) return;
    try {
      await fetch(`${apiBaseUrl}/api/v1/google-sync/contact-group`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
        body: JSON.stringify({
          business_id: businessId,
          contact_group_id: groupId || null,
          contact_group_name: found?.name ?? null,
        }),
      });
    } catch {}
    await fetchStatus();
    setBusy(false);
  };

  const needsReconnect = status.connected && status.enabled === false;
  const contactsOn = status.connected && status.enabled !== false && status.contactsSync !== false;
  const gmailOn = status.connected && status.enabled !== false && !!status.gmailSend;
  // Someone else's Gmail is the business sending account → no own connect.
  const usingBizSender = !!status.businessSender && !status.businessSender.isMe;

  const statusLabel = !status.connected
    ? t.disconnected
    : status.enabled === false
      ? t.reconnectNeeded
      : t.connected;

  const statusColor = !status.connected
    ? '#9CA3AF'
    : status.enabled === false
      ? '#F59E0B'
      : '#10B981';

  return (
    <View className="gap-3">
      <SectionHeader
        icon={<Cloud size={18} color={c.primary} />}
        title={t.heading}
        subtitle={t.subtitle}
      />

      {business?.name ? (
        <Text className="text-xs font-medium text-muted">
          {t.scopeNote.replace('{{name}}', business.name)}
        </Text>
      ) : null}

      {statusError ? (
        <View className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-100">
          <Text className="text-sm text-amber-700">{t.statusCheckError}</Text>
        </View>
      ) : null}

      {/* Nothing connected yet: one Google screen for both. */}
      {!status.connected && !loading && !usingBizSender ? (
        <Button onPress={() => void onConnect('both')} loading={busy} fullWidth>
          <Text className="text-white font-semibold">{t.connectBothBtn}</Text>
        </Button>
      ) : null}

      {/* Google Contacts card — its own status + action. */}
      <View className="bg-card border border-border rounded-2xl px-4 py-3 gap-2">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-sm font-semibold text-ink">{t.contactsSyncLabel}</Text>
          <View className="flex-row items-center gap-1.5">
            {contactsOn ? <CheckCircle2 size={14} color="#10B981" /> : needsReconnect ? <AlertCircle size={14} color="#F59E0B" /> : null}
            <Text className="text-xs font-semibold" style={{ color: contactsOn ? '#10B981' : needsReconnect ? '#F59E0B' : c.muted }}>
              {loading ? '…' : needsReconnect ? t.reconnectNeeded : contactsOn ? t.connected : status.connected ? t.contactsOff : t.disconnected}
            </Text>
          </View>
        </View>
        <Text className="text-xs text-muted">{t.contactsSyncHint}</Text>
        {contactsOn && status.lastSyncAt ? (
          <Text className="text-xs text-muted">{t.lastSyncedAt}: {new Date(status.lastSyncAt).toLocaleString()}</Text>
        ) : null}
        {contactsOn && status.lastSyncError ? (
          <Text className="text-xs text-red-500">{t.lastSyncError}: {status.lastSyncError}</Text>
        ) : null}
        {contactsOn ? (
          <>
            <Select
              label={t.contactGroupLabel}
              value={status.contactGroupId ?? ''}
              onValueChange={onGroupChange}
              options={[
                { value: '', label: t.contactGroupNoneOption },
                ...groups.map((g) => ({ value: g.id, label: g.name })),
              ]}
            />
            {/* Re-pushes every synced client + contact with the current template. */}
            <PressableScale scaleTo={0.97}
              onPress={onReapplyTemplate}
              disabled={busy}
              className="py-3 rounded-2xl bg-primary items-center active:opacity-80"
            >
              <Text className="text-sm font-semibold text-white">{t.forceSyncBtn}</Text>
            </PressableScale>
            <Pressable onPress={() => void onContactsSyncChange(false)} disabled={busy} className="py-1.5 items-center active:opacity-60">
              <Text className="text-xs font-semibold text-muted">{t.turnOffBtn}</Text>
            </Pressable>
          </>
        ) : (
          <Button
            onPress={() => void (status.connected && !needsReconnect ? onContactsSyncChange(true) : onConnect())}
            loading={busy}
            fullWidth
            variant={status.connected || usingBizSender ? 'primary' : 'secondary'}
          >
            {/* Nothing connected: "Connect Contacts + Gmail" above leads; this is the quieter "only" option. */}
            <Text className={`font-semibold ${status.connected || usingBizSender ? 'text-white' : 'text-ink'}`}>
              {needsReconnect ? t.reconnectBtn : status.connected || usingBizSender ? t.contactsConnectBtn : t.onlyContactsBtn}
            </Text>
          </Button>
        )}
      </View>

      {/* Gmail card (migration 286) — invoices / estimates / reminders. */}
      <View className="bg-card border border-border rounded-2xl px-4 py-3 gap-2">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-sm font-semibold text-ink">{t.gmailTitle}</Text>
          {usingBizSender ? (
            <Text className="text-xs font-semibold" style={{ color: status.businessSender!.ok ? '#10B981' : '#F59E0B' }}>
              {status.businessSender!.ok ? t.connected : t.reconnectNeeded}
            </Text>
          ) : (
            <View className="flex-row items-center gap-1.5">
              {gmailOn ? <CheckCircle2 size={14} color="#10B981" /> : status.gmailSend && needsReconnect ? <AlertCircle size={14} color="#F59E0B" /> : null}
              <Text className="text-xs font-semibold" style={{ color: gmailOn ? '#10B981' : status.gmailSend && needsReconnect ? '#F59E0B' : c.muted }}>
                {loading ? '…' : gmailOn ? t.connected : status.gmailSend && needsReconnect ? t.reconnectNeeded : t.disconnected}
              </Text>
            </View>
          )}
        </View>
        {usingBizSender ? (
          <Text className="text-xs" style={{ color: status.businessSender!.ok ? '#059669' : '#D97706' }}>
            {status.businessSender!.ok
              ? t.gmailBusinessActive.replace('{{email}}', status.businessSender!.email ?? '')
              : t.gmailBusinessReconnect}
          </Text>
        ) : (
          <Text className="text-xs" style={{ color: gmailOn ? '#059669' : c.muted }}>
            {gmailOn && status.googleEmail ? t.gmailSendingFrom.replace('{{email}}', status.googleEmail) : t.gmailHint}
          </Text>
        )}
        {/* Owner: one Gmail for everyone who sends invoices (287). */}
        {status.isOwner && gmailOn ? (
          <View className="flex-row items-center justify-between gap-3 border-t border-border-soft pt-3">
            <View className="flex-1">
              <Text className="text-sm font-medium text-ink">{t.gmailBusinessToggle}</Text>
              <Text className="text-xs text-muted">{t.gmailBusinessToggleHint}</Text>
            </View>
            <Toggle value={!!status.businessSender?.isMe} onValueChange={v => void onBusinessSenderChange(v)} />
          </View>
        ) : null}
        {!gmailOn && !usingBizSender ? (
          <Button onPress={() => void onConnect('gmail')} loading={busy} fullWidth variant={status.connected ? 'primary' : 'secondary'}>
            <Text className={`font-semibold ${status.connected ? 'text-white' : 'text-ink'}`}>
              {status.gmailSend ? t.reconnectBtn : status.connected ? t.gmailConnectBtn : t.onlyGmailBtn}
            </Text>
          </Button>
        ) : null}
      </View>

      {/* Notes template editor — only meaningful when connected. Lets the
          user stuff custom-field values into the Google biography so they
          show up on iPhone Contacts (which doesn't render userDefined fields). */}
      {status.connected && status.enabled !== false && status.contactsSync !== false && templateLoaded ? (
        <View className="gap-2 bg-card rounded-2xl border border-border-soft p-4">
          <Text className="text-sm font-semibold text-ink">{t.templateTitle}</Text>
          <Text className="text-xs text-muted leading-5">{t.templateHint}</Text>
          <TextInput
            value={notesTemplate}
            onChangeText={setNotesTemplate}
            multiline
            placeholder={t.templatePlaceholder}
            placeholderTextColor={c.faint}
            className="border border-border rounded-xl px-3 py-2 text-ink bg-card"
            style={[{ fontSize: 14 }, { minHeight: 100, textAlignVertical: 'top' }]}
          />
          {availableFields.length > 0 ? (
            <View className="flex-row flex-wrap gap-1.5 pt-1">
              <Text className="text-xs text-muted mr-1">{t.templateAvailable}:</Text>
              {availableFields.map(label => (
                <Pressable
                  key={label}
                  onPress={() => setNotesTemplate(prev => {
                    const sep = prev && !prev.endsWith('\n') ? '\n' : '';
                    // Notas is multiline free-form text — drop a bare
                    // placeholder. Custom fields render single-line so the
                    // "Label: {{Label}}" shortcut is friendlier.
                    const insertion = label === 'Notas'
                      ? `{{${label}}}`
                      : `${label}: {{${label}}}`;
                    return `${prev}${sep}${insertion}`;
                  })}
                  className="px-2 py-0.5 rounded-md bg-border-soft active:bg-border"
                >
                  <Text className="text-xs text-ink">{`{{${label}}}`}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <StatusMsg msg={templateMsg} />
          <Pressable
            onPress={onSaveTemplate}
            disabled={savingTemplate}
            className={`mt-1 py-2.5 rounded-xl items-center ${savingTemplate ? 'bg-primary/40' : 'bg-primary active:opacity-80'}`}
          >
            <Text className="text-sm font-semibold text-white">
              {savingTemplate ? t.templateSaving : t.templateSaveBtn}
            </Text>
          </Pressable>
          <Pressable
            onPress={onReapplyTemplate}
            className="py-2.5 rounded-xl items-center border border-border bg-card active:bg-surface"
          >
            <Text className="text-sm font-semibold text-ink">{t.templateReapplyBtn}</Text>
          </Pressable>
        </View>
      ) : null}

      <StatusMsg msg={msg} />

      {/* One Google connection carries both — disconnecting stops both. */}
      {status.connected ? (
        <View className="gap-1">
          <Pressable
            onPress={onDisconnect}
            disabled={busy}
            className="py-3 rounded-2xl bg-card border border-border items-center active:bg-surface"
          >
            <Text className="text-sm font-semibold text-red-500">{t.disconnectAllBtn}</Text>
          </Pressable>
          <Text className="text-xs text-faint text-center">{t.disconnectAllHint}</Text>
        </View>
      ) : null}
    </View>
  );
}

// ── Invoice theme — its own settings screen (separate from Facturas fields) ──
export function InvoiceThemeSection() {
  const supabase = createSupabaseClient();
  const { business, refetchBusiness } = useApp();
  const { t: full, locale } = useLang();
  const c = useThemeColors();
  const t = full.dashboard.settings;

  const [bundle, setBundle] = useState<InvoiceThemeBundle>(() => normalizeBundle(business?.invoice_template));
  const [dbBundle, setDbBundle] = useState<InvoiceThemeBundle>(() => normalizeBundle(business?.invoice_template));
  const [customFields, setCustomFields] = useState<{ key: string; label: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (!business) return;
    const b = normalizeBundle(business.invoice_template);
    setBundle(b);
    setDbBundle(b);
    let cancelled = false;
    supabase
      .from('invoice_field_templates')
      .select('field_key, field_label')
      .eq('business_id', business.id)
      .then(({ data }) => {
        if (!cancelled && data) {
          setCustomFields(
            data
              .filter((r: { field_key: string | null }) => r.field_key)
              .map((r: { field_key: string; field_label: string }) => ({ key: r.field_key, label: r.field_label })),
          );
        }
      });
    return () => { cancelled = true; };
  }, [business]);

  const onSave = async () => {
    if (!business) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase.from('businesses').update({ invoice_template: bundle }).eq('id', business.id);
    if (!error) {
      await refetchBusiness();
      setDbBundle(bundle);
      setMsg({ text: t.invoices.saveSuccess, isError: false });
    } else {
      setMsg({ text: t.invoices.saveError, isError: true });
    }
    setSaving(false);
  };

  const dirty = useMemo(() => JSON.stringify(dbBundle) !== JSON.stringify(bundle), [dbBundle, bundle]);
  // Keep the dirty/unsaved-changes back-guard, but render our own Save button at
  // the bottom instead of the top-right header pill.
  useSettingsSaveAction({ dirty, saving, onSave, hideHeaderButton: true });

  const branding: InvoiceBranding = {
    name: business?.name ?? '',
    logoUrl: business?.logo_url ?? null,
    city: business?.city ?? null,
    state: business?.state ?? null,
    address: business?.address ?? null,
    postalCode: business?.postal_code ?? null,
    taxId: business?.tax_id ?? null,
    licenseNumber: business?.license_number ?? null,
    email: business?.email ?? null,
    phone: business?.phone ?? null,
    website: business?.website ?? null,
  };

  return (
    <View className="gap-5">
      <View className="bg-card rounded-2xl border border-border-soft p-5 gap-4">
        <SectionHeader
          icon={<FileText size={18} color={c.primary} />}
          title={t.invoices.design.title}
          subtitle={t.invoices.design.subtitle}
        />
        <InvoiceDesigner
          key={bundle.active}
          // Seed the preview language from the explicit choice, else the app
          // locale (English-app business → English example).
          value={{ ...activeBundleConfig(bundle), defaultLanguage: invoiceDefaultLanguage(business?.invoice_template, locale) }}
          onChange={(c) => { setBundle(b => ({ ...b, [b.active]: c })); setMsg(null); }}
          onSwitchMode={(m) => setBundle(b => ({ ...b, active: m }))}
          branding={branding}
          customFields={customFields}
        />
        {msg ? (
          <Text className={`text-xs ${msg.isError ? 'text-red-500' : 'text-emerald-600'}`}>{msg.text}</Text>
        ) : null}
      </View>
      <Button onPress={onSave} loading={saving} disabled={!dirty}>
        {full.common.buttons.save}
      </Button>
    </View>
  );
}
