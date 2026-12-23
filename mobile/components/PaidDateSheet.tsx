// "Mark commission paid" bottom sheet: the amount, an inline calendar for the
// paid date (today by default), Save. Follows the RNModal sheet contract
// (CLAUDE.md): absolute backdrop first, card as a plain sibling.
//
// The calendar is inline (iOS) / the native dialog (Android) rather than the
// shared DatePicker — that one opens its own RNModal, and iOS refuses to
// present a second modal over this sheet.

import { useEffect, useState } from 'react';
import { View, Text, Pressable, Modal as RNModal, Platform } from 'react-native';
import { Calendar, X } from 'lucide-react-native';
import { useLang } from '@/lib/i18n/LangProvider';
import { useThemeColors } from '@/lib/ThemeProvider';
import { PressableScale } from '@amixos/shared/ui/PressableScale';
import { SHEET_BACKDROP } from '@amixos/shared/ui/sheetBackdrop';
import { useSheetSides } from '@amixos/shared/ui/useSheetSides';
import { formatDateLong } from '@amixos/shared/lib/format';
import { formatCommissionMoney, paidDateISO } from '@amixos/shared/lib/commissions';

// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const DTP = require('@react-native-community/datetimepicker');

const isDark = (hex: string) => {
  const h = hex.replace('#', '');
  if (h.length < 6) return false;
  return 0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16) < 128;
};
const toDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const toIso = (d: Date) => paidDateISO(d.toISOString());

export function PaidDateSheet({ open, amount, saveLabel, onClose, onSave }: {
  open: boolean;
  amount: number;
  saveLabel: string;
  onClose: () => void;
  onSave: (day: string) => void;
}) {
  const { t: full, locale } = useLang();
  const t = full.dashboard.commissions;
  const c = useThemeColors();
  const sides = useSheetSides();
  const [day, setDay] = useState(paidDateISO(null));
  useEffect(() => { if (open) setDay(paidDateISO(null)); }, [open]);

  return (
    <RNModal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable onPress={onClose} style={SHEET_BACKDROP} />
        <View className="bg-card rounded-t-3xl px-5 pt-5 pb-10" style={sides}>
          {/* Centered column, capped to phone width so it doesn't sprawl on wide screens (Duo open, iPad). */}
          <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <View className="items-center">
            <Text className="text-lg font-bold text-ink">{t.markPaidTitle}</Text>
            <Pressable onPress={onClose} hitSlop={8} className="p-1 active:opacity-60" style={{ position: 'absolute', right: -4, top: 0 }}>
              <X size={22} color={c.faint} />
            </Pressable>
          </View>
          <Text className="text-3xl font-bold text-ink mt-1 text-center">{formatCommissionMoney(amount)}</Text>

          <Text className="text-sm font-semibold text-muted mt-4 mb-1 text-center">{t.paidOnLabel}</Text>
          {Platform.OS === 'ios' ? (
            <DTP.default value={toDate(day)} mode="date" display="inline" maximumDate={new Date()} style={{ alignSelf: 'center' }}
              themeVariant={isDark(c.card) ? 'dark' : 'light'} accentColor={c.primary}
              onChange={(_: unknown, d?: Date) => { if (d) setDay(toIso(d)); }} />
          ) : (
            <Pressable onPress={() => DTP.DateTimePickerAndroid.open({ value: toDate(day), mode: 'date', maximumDate: new Date(),
                onChange: (e: { type: string }, d?: Date) => { if (e.type === 'set' && d) setDay(toIso(d)); } })}
              className="flex-row items-center justify-between rounded-xl border border-border bg-card px-4 py-3 active:opacity-80">
              <Text className="text-base text-ink">{formatDateLong(day, locale)}</Text>
              <Calendar size={18} color={c.faint} />
            </Pressable>
          )}

          <PressableScale scaleTo={0.97} onPress={() => onSave(day)} className="mt-5 py-3.5 rounded-2xl items-center bg-primary">
            <Text className="text-base font-semibold text-white">{saveLabel}</Text>
          </PressableScale>
          </View>
        </View>
      </View>
    </RNModal>
  );
}
