import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { PressableScale } from './PressableScale';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DatePicker } from './DatePicker';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react-native';
import type { DateRangePreset, PayPeriodOption } from '../lib/dateRangePresets';
import { useThemeColors } from '../theme';
import { SHEET_BACKDROP } from './sheetBackdrop';

interface Props {
  open: boolean;
  onClose: () => void;
  from: string | null;
  to: string | null;
  /** `preset` is set only when a quick-preset chip was tapped. */
  onChange: (next: { from: string | null; to: string | null; preset?: DateRangePreset }) => void;
  title: string;
  /** Optional caption under the title — e.g. WHICH date the filter matches. */
  subtitle?: string;
  fromLabel: string;
  toLabel: string;
  clearLabel: string;
  applyLabel: string;
  /**
   * Optional quick-fill presets (Hoy / Ayer / Últimos N días) rendered as a
   * chip row above the pickers — build with buildDateRangePresets so web and
   * mobile offer the identical set.
   */
  presets?: DateRangePreset[];
  /** Optional pay-period list (buildPayPeriodOptions) behind a "Choose pay
   *  period" row — picking one sets From/To and closes. */
  periodOptions?: PayPeriodOption[];
  periodPickLabel?: string;
  currentPeriodLabel?: string;
}

/**
 * One-hand-friendly bottom sheet for a date range (mirrors the jobs sort/group
 * sheet). Rendered as an ABSOLUTE OVERLAY rather than an RN <Modal> on purpose:
 * the DatePicker inside opens its OWN iOS modal, and iOS only presents one modal
 * at a time — nesting it in a sheet-modal silently fails (the picker won't show).
 * As an overlay, the DatePicker's modal is the only one, so it works. Place it at
 * the screen ROOT (sibling of the ScrollView) so it covers the whole screen.
 */
export function DateRangeSheet({
  open,
  onClose,
  from,
  to,
  onChange,
  title,
  subtitle,
  fromLabel,
  toLabel,
  clearLabel,
  applyLabel,
  presets,
  periodOptions,
  periodPickLabel,
  currentPeriodLabel,
}: Props) {
  const c = useThemeColors();
  const [periodListOpen, setPeriodListOpen] = useState(false);
  const { height: winH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Reopening the sheet starts on the form, not the period list.
  useEffect(() => { if (!open) setPeriodListOpen(false); }, [open]);
  if (!open) return null;
  const active = !!from || !!to;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 1000 }]} className="justify-end">
      <Pressable onPress={onClose} style={SHEET_BACKDROP} />
      <View
        className="bg-card rounded-t-3xl px-5 pt-3"
        // Clear the floating dock so the buttons stay tappable.
        // No useSheetSides: this is an in-screen overlay, already inside the
        // safe area — the side inset applied again left a gap on the Duo/iPad.
        style={{ paddingBottom: insets.bottom + 96 }}
      >
        <View className="items-center mb-3">
          <View className="w-10 h-1 rounded-full bg-border" />
        </View>
        {periodListOpen && periodOptions?.length ? (
          // Period list replaces the form (an inline expand pushed the sheet off-screen).
          <>
            <View className="flex-row items-center gap-1 mb-3">
              <Pressable onPress={() => setPeriodListOpen(false)} hitSlop={10} accessibilityRole="button" className="p-1 -ml-1">
                <ChevronLeft size={22} color={c.ink} />
              </Pressable>
              <Text className="text-lg font-bold text-ink">{periodPickLabel}</Text>
            </View>
            <ScrollView style={{ maxHeight: Math.round(winH * 0.6) }} showsVerticalScrollIndicator={false}>
              {periodOptions.map((o, i) => {
                const sel = from === o.from && to === o.to;
                const header = i === 0 || periodOptions[i - 1].group !== o.group;
                const last = i === periodOptions.length - 1 || periodOptions[i + 1].group !== o.group;
                return (
                  <View key={o.from}>
                    {header ? <Text className="text-[11px] font-semibold text-faint uppercase tracking-wide mb-2 ml-1 mt-2">{o.group}</Text> : null}
                    <Pressable onPress={() => { onChange({ from: o.from, to: o.to }); setPeriodListOpen(false); onClose(); }}
                      accessibilityRole="button" accessibilityState={{ selected: sel }}
                      className="flex-row items-center gap-3 px-4 py-3.5 bg-card active:opacity-60"
                      style={[
                        { borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.border },
                        header ? { borderTopWidth: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16 } : { borderTopWidth: 1 },
                        last ? { borderBottomWidth: 1, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, marginBottom: 8 } : null,
                        sel ? { backgroundColor: `${c.primary}1A` } : null,
                      ]}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: o.current ? '#10B981' : sel ? c.primary : c.border }} />
                      <Text className="flex-1 text-[15px] text-ink" style={sel ? { color: c.primary, fontWeight: '700' } : o.current ? { fontWeight: '600' } : undefined}>{o.label}</Text>
                      {o.current ? (
                        <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: 'rgba(16,185,129,0.15)' }}>
                          <Text className="text-xs font-bold" style={{ color: '#10B981' }}>{currentPeriodLabel}</Text>
                        </View>
                      ) : null}
                      {sel ? <Check size={18} color={c.primary} /> : null}
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          </>
        ) : (<>
        <View className="flex-row items-center justify-between mb-1">
          <View className="flex-1 pr-3">
            <Text className="text-lg font-bold text-ink">{title}</Text>
          </View>
          {/* Clear sits where Done used to be; disabled when nothing is set. */}
          <Pressable onPress={() => onChange({ from: null, to: null })} disabled={!active} hitSlop={8}>
            <Text className={`text-sm font-semibold ${active ? 'text-red-500' : 'text-faint'}`}>
              {clearLabel}
            </Text>
          </Pressable>
        </View>
        {subtitle ? <Text className="text-xs text-faint mb-3">{subtitle}</Text> : <View className="mb-3" />}

        {/* Quick presets — own row above the pickers (mirrors the web modal).
           The chip matching the current range renders selected. */}
        {presets?.length ? (
          <View className="flex-row flex-wrap gap-2 mb-4">
            {presets.map(p => {
              const selected = from === p.from && to === p.to;
              return (
                <Pressable
                  key={p.label}
                  onPress={() => onChange({ from: p.from, to: p.to, preset: p })}
                  className={`px-3.5 py-1.5 rounded-full border ${selected ? 'border-primary bg-primary/10' : 'border-border bg-card'}`}
                >
                  <Text className={`text-sm font-semibold ${selected ? 'text-primary' : 'text-muted'}`}>{p.label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {periodOptions?.length ? (
          <Pressable onPress={() => setPeriodListOpen(true)} accessibilityRole="button"
            className="mb-4 flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
            <Text className="text-sm font-semibold text-ink">{periodPickLabel}</Text>
            <ChevronRight size={16} color={c.muted} />
          </Pressable>
        ) : null}

        <View className="gap-3">
          {([[fromLabel, from, (v: string) => onChange({ from: v || null, to })], [toLabel, to, (v: string) => onChange({ from, to: v || null })]] as const).map(([lbl, val, set]) => {
            // Flag a year other than this one — a preset (e.g. Last year) leaves
            // the calendar on that year, so a custom day is easily picked there.
            const yr = val ? val.slice(0, 4) : '';
            const otherYear = !!yr && yr !== String(new Date().getFullYear());
            return (
              <View key={lbl}>
                <View className="flex-row items-center gap-2 mb-1.5">
                  <Text className="text-sm font-medium text-ink">{lbl}</Text>
                  {otherYear ? (
                    <View className="rounded-full px-2 py-0.5" style={{ backgroundColor: `${c.warning}26` }}>
                      <Text className="text-[11px] font-bold" style={{ color: c.warning }}>{yr}</Text>
                    </View>
                  ) : null}
                </View>
                <DatePicker value={val ?? ''} onChange={set} />
              </View>
            );
          })}
        </View>

        {/* Primary action — applying is just closing (filtering is live). */}
        <PressableScale scaleTo={0.97}
          onPress={onClose}
          className="mt-4 py-3.5 rounded-2xl bg-primary items-center active:opacity-90"
        >
          <Text className="text-sm font-semibold text-white">{applyLabel}</Text>
        </PressableScale>
        </>)}
      </View>
    </View>
  );
}
