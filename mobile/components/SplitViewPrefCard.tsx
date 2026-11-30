// Settings → Navigation: pick split view or full page by tapping a preview
// of each layout. Only shown where split view applies (iPad, unfolded Duo).
import { View, Text, Pressable, useWindowDimensions } from 'react-native';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { useSplitViewPref } from '@/lib/splitViewPref';

export function SplitViewPrefCard() {
  const { t: full } = useLang();
  const t = full.dashboard.settings;
  const c = useThemeColors();
  const { width: winW } = useWindowDimensions();
  const [splitPref, setSplitPref] = useSplitViewPref();
  if (winW < 600) return null;
  return (
        <View className="bg-card rounded-2xl border border-border-soft p-5 gap-3">
          <Text className="text-base font-semibold text-ink">{t.display.heading}</Text>
          <Text className="text-xs text-muted -mt-1">{t.display.splitViewHint}</Text>
          {/* Pick a layout by tapping its preview. */}
          <View className="flex-row gap-3">
            {([true, false] as const).map(v => (
              <Pressable key={String(v)} onPress={() => setSplitPref(v)} accessibilityRole="button" accessibilityState={{ selected: splitPref === v }}
                className="rounded-xl p-2" style={{ width: 176, borderWidth: 2, borderColor: splitPref === v ? c.primary : c.border }}>
                <View className="h-24 rounded-lg bg-surface p-1.5 flex-row gap-1.5">
                  <View style={{ width: v ? '38%' : undefined, flex: v ? undefined : 1 }} className="gap-1">
                    {[0, 1, 2, 3].map(i => (
                      <View key={i} className="h-4 rounded" style={{ backgroundColor: v && i === 1 ? `${c.primary}66` : c.border }} />
                    ))}
                  </View>
                  {v ? (
                    <View className="flex-1 rounded bg-card border border-border-soft p-1.5 gap-1">
                      <View className="h-2.5 rounded" style={{ width: '66%', backgroundColor: `${c.primary}66` }} />
                      <View className="h-1.5 rounded" style={{ width: '100%', backgroundColor: c.border }} />
                      <View className="h-1.5 rounded" style={{ width: '83%', backgroundColor: c.border }} />
                      <View className="h-1.5 rounded" style={{ width: '75%', backgroundColor: c.border }} />
                    </View>
                  ) : null}
                </View>
                <Text className="text-xs font-semibold mt-1.5" style={{ color: splitPref === v ? c.primary : c.muted }}>
                  {v ? t.display.splitView : t.display.fullPage}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
  );
}
