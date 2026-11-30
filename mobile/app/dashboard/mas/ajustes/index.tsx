import { useState, type ComponentType } from 'react';
import { View, Text, Pressable, ScrollView, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronRight,
  ChevronLeft,
  Building2,
  Briefcase,
  Users,
  User as UserIcon,
  FileText,
  Cloud,
  Activity,
  LifeBuoy,
  LayoutGrid,
  Upload,
  Moon,
  Sun,
  Bell,
  Mail, type LucideIcon } from 'lucide-react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import { useLang } from '@/lib/i18n/LangProvider';
import { useTheme, useThemeColors } from '@/lib/ThemeProvider';
import { useApp } from '@/lib/AppContext';
import { useAppUpdate } from '@/lib/updates/useAppUpdate';
import { can } from '@amixos/shared/lib/permissions';
import { useBackToMore } from '@/lib/sectionNav';
import { SplitView, useSplitView, whenLeaveAllowed } from '@/components/SplitView';
import { SettingsEmbedContext } from '@/components/SettingsPageWrapper';
import NegocioPage from './negocio';
import TrabajosPage from './trabajos';
import ClientesPage from './clientes';
import EmpleadosSettingsPage from './empleados';
import FacturasPage from './facturas';
import ImportarDatosPage from './importar';
import NavegacionSettings from './navegacion';
import ConexionesPage from './conexiones';
import CorreosPage from './correos';
import ActividadPage from './actividad';
import CuentaPage from './cuenta';
import SoportePage from './soporte';

// Pages that open in the right pane on wide screens (iPad, Duo open). A row
// without one (Notificaciones, a route outside Ajustes) still pushes.
const PANE_PAGES: Record<string, ComponentType> = {
  negocio: NegocioPage,
  trabajos: TrabajosPage,
  clientes: ClientesPage,
  empleados: EmpleadosSettingsPage,
  facturas: FacturasPage,
  importar: ImportarDatosPage,
  navegacion: NavegacionSettings,
  conexiones: ConexionesPage,
  correos: CorreosPage,
  actividad: ActividadPage,
  cuenta: CuentaPage,
  soporte: SoportePage,
};

// Build identifier for the footer — app version (app.json) + native build
// number, PLUS the running OTA update's identity. The app version can't
// change per-OTA (runtimeVersion policy = appVersion: bumping it would orphan
// installed builds from updates), so the update id + publish date is what
// tells you an `eas update` actually landed. Shows nothing extra when running
// the bundle embedded in the binary (or Metro in dev).
const APP_VERSION = (() => {
  const v = Constants.expoConfig?.version;
  if (!v) return '';
  const build = Application.nativeBuildVersion;
  let s = build ? `v${v} (build ${build})` : `v${v}`;
  try {
    // Lazy require: keeps this screen safe if expo-updates is ever absent.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Updates = require('expo-updates') as typeof import('expo-updates');
    if (Updates.updateId && !Updates.isEmbeddedLaunch) {
      const d = Updates.createdAt;
      // MM/DD/YYYY — this line is read at a glance to confirm an `eas update`
      // landed, and US date order is what the reader expects.
      const stamp = d
        ? ` ${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`
        : '';
      s += `\nOTA ${Updates.updateId.slice(0, 8)}${stamp}`;
    }
  } catch { /* embedded / dev — no OTA line */ }
  return s;
})();

interface SettingsItem {
  key: string;
  label: string;
  description: string;
  icon: LucideIcon;
  // Either navigates to a screen (path) or runs an action (e.g. open mail).
  path?: string;
  action?: () => void;
}

export default function AjustesIndex() {
  const router = useRouter();
  const backToMore = useBackToMore();
  const { resolved, toggle } = useTheme();
  const c = useThemeColors();
  const { t: full, locale } = useLang();
  const { currentRole, user, business } = useApp();
  const t = full.dashboard.settings;
  const es = locale === 'es';
  const { split, listWidth } = useSplitView({ ignorePref: true });
  const [openKey, setOpenKey] = useState<string | null>(null);


  // Business-config sections are admin-only (managers+ down can't change
  // settings — see ROLE_DESCRIPTIONS). Cuenta (own account) + Soporte stay
  // visible to every member.
  const isAdmin = can.manageBusinessSettings(currentRole);
  const items: SettingsItem[] = [
    ...(isAdmin ? [
      {
        key: 'negocio',
        label: t.tabs.negocio,
        description: t.business.subtitle,
        icon: Building2,
        path: '/dashboard/mas/ajustes/negocio',
      },
      {
        key: 'trabajos',
        label: t.tabs.trabajos,
        description: t.pipeline.subtitle,
        icon: Briefcase,
        path: '/dashboard/mas/ajustes/trabajos',
      },
      {
        key: 'clientes',
        label: t.tabs.clientes,
        description: t.requiredFields.subtitle,
        icon: Users,
        path: '/dashboard/mas/ajustes/clientes',
      },
      {
        key: 'empleados',
        label: t.tabs.empleados,
        description: t.employeesSection.subtitle,
        icon: Briefcase,
        path: '/dashboard/mas/ajustes/empleados',
      },
      {
        key: 'facturas',
        label: t.tabs.facturas,
        description: t.invoices.subtitle,
        icon: FileText,
        path: '/dashboard/mas/ajustes/facturas',
      },
      {
        key: 'correos',
        label: t.tabs.correos,
        description: t.emails.subtitle,
        icon: Mail,
        path: '/dashboard/mas/ajustes/correos',
      },
      {
        key: 'importar',
        label: t.tabs.importar,
        description: t.importHub.subtitle,
        icon: Upload,
        path: '/dashboard/mas/ajustes/importar',
      },
    ] : []),
    // Roles y permisos lives INSIDE the Equipo (Team) screen, not as its own
    // settings row — see mas/ajustes/empleados.tsx.
    {
      key: 'navegacion',
      label: t.tabs.navegacion,
      description: t.navigation.subtitle,
      icon: LayoutGrid,
      path: '/dashboard/mas/ajustes/navegacion',
    },
    ...(isAdmin ? [{
      key: 'conexiones',
      label: t.tabs.conexiones,
      description: t.google.subtitle,
      icon: Cloud,
      path: '/dashboard/mas/ajustes/conexiones',
    }] : []),
    ...(can.seeAuditLog(currentRole) ? [{
      key: 'actividad',
      label: t.tabs.actividad,
      description: t.activity.subtitle,
      icon: Activity,
      path: '/dashboard/mas/ajustes/actividad',
    }] : []),
    {
      key: 'notificaciones',
      label: full.notifications.title,
      description: full.notifications.settingsSubtitle,
      icon: Bell,
      path: '/dashboard/notificaciones?prefs=1&from=ajustes',
    },
    {
      key: 'cuenta',
      label: t.tabs.cuenta,
      description: t.account.subtitle,
      icon: UserIcon,
      path: '/dashboard/mas/ajustes/cuenta',
    },
    {
      key: 'soporte',
      label: t.support.heading,
      description: t.support.subtitle,
      icon: LifeBuoy,
      // Opens the support SCREEN rather than firing a mailto: it also holds
      // the privacy policy and terms, which otherwise are only reachable from
      // the signup screen — a page nobody with an account sees again.
      path: '/dashboard/mas/ajustes/soporte',
    },
  ];

  // Split: like iOS Settings, the first page shows until another is picked.
  const paneKey = openKey ?? items.find(i => PANE_PAGES[i.key])?.key ?? null;
  const PanePage = paneKey ? PANE_PAGES[paneKey] : null;
  const openRow = (item: SettingsItem) => {
    if (item.action) return item.action();
    if (split && PANE_PAGES[item.key]) return whenLeaveAllowed(() => setOpenKey(item.key));
    router.push(item.path as never);
  };

  const list = (
      <ScrollView contentContainerClassName={split ? 'px-3 pt-6 pb-36' : 'px-6 pt-6 pb-36'}>
        {/* Back to the Más menu — a native pop (Ajustes lives in the Más stack). */}
        <View className="flex-row items-center mb-5 -ml-2">
          <Pressable
            onPress={backToMore}
            hitSlop={12}
            className="p-2 rounded-lg active:bg-border-soft"
          >
            <ChevronLeft size={24} color={c.ink} />
          </Pressable>
          <Text className="text-2xl font-bold text-ink ml-1">{t.title}</Text>
        </View>

        {/* Appearance — dark mode toggle. The CARD is inert: only the switch
            flips the theme. Making the whole row pressable meant brushing the
            card while scrolling could silently invert the app. */}
        <View className="flex-row items-center gap-3 px-4 py-4 mb-4 rounded-2xl border border-border-soft bg-card">
          <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center">
            {resolved === 'dark' ? <Moon size={18} color={c.primary} /> : <Sun size={18} color={c.primary} />}
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-ink">{es ? 'Apariencia' : 'Appearance'}</Text>
            <Text className="text-xs text-muted mt-0.5">
              {resolved === 'dark' ? (es ? 'Modo oscuro' : 'Dark mode') : (es ? 'Modo claro' : 'Light mode')}
            </Text>
          </View>
          {/* Pill switch — hitSlop keeps it comfortable to hit without
              enlarging the visible control. */}
          <Pressable
            onPress={toggle}
            hitSlop={12}
            accessibilityRole="switch"
            accessibilityState={{ checked: resolved === 'dark' }}
            accessibilityLabel={es ? 'Apariencia' : 'Appearance'}
            className="active:opacity-80"
          >
            <View className={`w-12 h-7 rounded-full p-0.5 ${resolved === 'dark' ? 'bg-primary' : 'bg-border'}`}>
              <View className={`w-6 h-6 rounded-full bg-card ${resolved === 'dark' ? 'ml-auto' : ''}`} />
            </View>
          </Pressable>
        </View>

        <View className="bg-card rounded-2xl border border-border-soft overflow-hidden">
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.key}
                onPress={() => openRow(item)}
                className={`flex-row items-center gap-3 px-4 py-4 active:bg-surface ${
                  i < items.length - 1 ? 'border-b border-border-soft' : ''
                }`}
                style={split && item.key === paneKey ? { backgroundColor: `${c.primary}1F` } : undefined}
              >
                <View className="w-10 h-10 rounded-xl bg-primary/10 items-center justify-center">
                  <Icon size={18} color={c.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-ink">{item.label}</Text>
                  <Text className="text-xs text-muted mt-0.5" numberOfLines={2}>
                    {item.description}
                  </Text>
                </View>
                <ChevronRight size={18} color={c.faint} />
              </Pressable>
            );
          })}
        </View>
        {APP_VERSION ? (
          <Text className="text-center text-[11px] text-faint mt-6">{APP_VERSION}</Text>
        ) : null}
        {/* Manual check. The app already checks on its own, but support needs
            something to point at: "tap this and tell me what it says". */}
        <UpdateCheckRow />
      </ScrollView>
  );

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {split ? (
        <SplitView
          expandable={false}
          listWidth={listWidth}
          list={list}
          detail={PanePage ? (
            <SettingsEmbedContext.Provider value>
              <PanePage key={paneKey} />
            </SettingsEmbedContext.Provider>
          ) : null}
        />
      ) : list}
    </SafeAreaView>
  );
}

/** "Check for update" + its result, under the version line. Restarting is a
 *  separate deliberate tap — finding an update never applies it. */
function UpdateCheckRow() {
  const { t } = useLang();
  const c = useThemeColors();
  const { check, restart, checking, downloading, otaReady, storeUpdate, checkedUpToDate, checkFailed } = useAppUpdate();
  const u = t.common.appUpdate;

  const status = downloading
    ? u.downloading
    : checking
      ? u.checking
      : checkFailed
        ? u.checkFailed
        : checkedUpToDate
          ? u.upToDate
          : null;

  return (
    <View className="items-center mt-2 mb-4">
      {otaReady ? (
        <Pressable onPress={() => void restart()} className="px-4 py-2 rounded-xl bg-primary active:opacity-80">
          <Text className="text-xs font-semibold text-white">{u.restartBtn}</Text>
        </Pressable>
      ) : storeUpdate ? (
        <Pressable onPress={() => void Linking.openURL(storeUpdate.url)} className="px-4 py-2 rounded-xl bg-primary active:opacity-80">
          <Text className="text-xs font-semibold text-white">{u.storeBtn}</Text>
        </Pressable>
      ) : (
        <Pressable onPress={() => void check(true)} disabled={checking} className="px-4 py-2 active:opacity-60">
          <Text className="text-xs font-medium text-primary">{u.checkBtn}</Text>
        </Pressable>
      )}
      {status ? <Text className="text-[11px] text-faint mt-1">{status}</Text> : null}
    </View>
  );
}
