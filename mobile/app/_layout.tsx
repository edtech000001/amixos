// Polyfill crypto.getRandomValues FIRST (before anything that generates
// tokens) so secureShareToken() uses a cryptographic RNG on RN/Hermes instead
// of its Math.random fallback. Must precede all other imports.
import { EmailPreviewHost } from '@/components/EmailPreviewHost';
import 'react-native-get-random-values';
import '../global.css';
import { LogBox, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { cssInterop } from 'nativewind';
import * as Lucide from 'lucide-react-native';
import * as SplashScreen from 'expo-splash-screen';
import { LangProvider } from '@/lib/i18n/LangProvider';
import { ThemeProvider, useTheme, useThemeColors } from '@/lib/ThemeProvider';
import { useProtectedRoute } from '@/lib/auth/gate';
import { UpdateBanner } from '@/components/UpdateBanner';
import { ErrorBoundary } from '@/components/ErrorBoundary';
// Importing the auth store at module load wires up the single
// onAuthStateChange listener and the safety timeout.
import '@/lib/auth/store';
import { useWindowControlsInset } from '@/lib/useWindowControlsInset';

// SafeAreaView from react-native-safe-area-context is a third-party component,
// so NativeWind v4 does NOT auto-apply `className` to it. Screens using
// `<SafeAreaView className="flex-1">` had the class silently dropped, collapsing
// the root and leaving the body blank (forms, detail, and Más screens). Register
// it once here so className → style works app-wide.
cssInterop(SafeAreaView, { className: 'style' });

// Same for lucide icons: `<DollarSign className="text-primary" />` colors the
// icon via className. NativeWind 4.0 happened to reach them (lucide renders
// its Svg with plain createElement); 4.2 only converts className on
// registered components, so every className-colored icon fell back to black
// after the SDK 54 upgrade. Register each icon, mapping the resolved style
// `color` onto lucide's `color` prop (its stroke). Icons that pass `color`
// explicitly are unaffected. Deduped: lucide also exports alias names
// (CheckCircle / CircleCheck) that point at the same component.
const seenIcons = new Set<unknown>();
for (const Icon of Object.values(Lucide) as unknown[]) {
  // forwardRef components are { $$typeof, render } objects.
  if (typeof Icon !== 'object' || Icon === null || !('render' in Icon) || seenIcons.has(Icon)) continue;
  seenIcons.add(Icon);
  cssInterop(Icon as never, { className: { target: 'style', nativeStyleToProp: { color: true } } });
}

// expo-router calls SplashScreen._internal_preventAutoHideAsync() at startup.
// The native call throws "No native splash screen registered" because the
// dev client doesn't always have one wired — harmless functionally, but
// shows up as an unhandled-rejection warning in dev. Two-pronged swallow:
//   1. Wrap the public internal so OUR code path catches it.
//   2. Tell React Native's LogBox to ignore the warning by message, since
//      the rejection bubbles up from inside the expo-splash-screen module
//      via a code path our wrap can't reach.
LogBox.ignoreLogs([
  // NativeWind's CssInterop "upgrade warning": fires on any conditional
  // className that adds style features after first render — harmless (the
  // component just remounts) and dev-only, but dozens of copies bury real
  // warnings.
  /CssInterop upgrade warning/,
  /The previous warning was caused by a component/,
  // Plain text form (when the throw is caught + logged directly).
  'No native splash screen registered',
  // Rejection-envelope form. RegExp scoped to this specific cause so we
  // don't accidentally silence ALL unhandled rejections (which would hide
  // real bugs).
  /Possible unhandled promise rejection.*No native splash screen/,
]);

const _orig = (SplashScreen as { _internal_preventAutoHideAsync?: () => Promise<unknown> })._internal_preventAutoHideAsync;
if (_orig) {
  (SplashScreen as unknown as { _internal_preventAutoHideAsync: () => Promise<unknown> })._internal_preventAutoHideAsync = async () => {
    try {
      return await _orig();
    } catch (e: unknown) {
      const msg = (e as Error)?.message ?? '';
      if (msg.includes('No native splash screen')) return;
      throw e;
    }
  };
}

// Sub-component so useProtectedRoute can access expo-router's segments + router
// (those hooks must be called inside the router tree).
function AuthAwareApp() {
  useProtectedRoute();
  // iPad in a resizable window: keep every screen's title clear of the window
  // controls (lib/useWindowControlsInset). 0 everywhere else.
  const controlsInset = useWindowControlsInset();
  // Side safe areas: the unfolded iPhone Duo in landscape puts the status bar
  // (clock, Wi-Fi) in a strip down the side. Screens only handle the top
  // inset, so keep the whole app clear of the sides here. 0 on other devices.
  const { left, right } = useSafeAreaInsets();
  const c = useThemeColors();
  return (
    <>
      <View style={{ flex: 1, paddingTop: controlsInset, paddingLeft: left, paddingRight: right, backgroundColor: c.surface }}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
      {/* Sits above every screen. Renders nothing until an update is actually
          waiting, and hides itself while a form is focused. */}
      <UpdateBanner />
      {/* Send-from-Gmail preview (shared/src/lib/gmailSend.ts). */}
      <EmailPreviewHost />
    </>
  );
}

// Status-bar icons follow the theme: dark glyphs on the light bg, light glyphs
// on the dark bg. Must live inside ThemeProvider to read the resolved theme.
function ThemedStatusBar() {
  const { resolved } = useTheme();
  return <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {/* Outside the theme/i18n providers on purpose: if one of THEM throws,
            a boundary nested inside would never mount and we would be back to a
            black screen. It renders with plain styles for the same reason. */}
        <ErrorBoundary>
        <ThemeProvider>
          <LangProvider>
            <ThemedStatusBar />
            <AuthAwareApp />
          </LangProvider>
        </ThemeProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
