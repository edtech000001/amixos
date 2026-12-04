import { useMemo, useState } from 'react';
import { View, Text, Pressable, TextInput, Modal as RNModal, ScrollView, Platform } from 'react-native';
import { ChevronDown, Check, Search, X } from 'lucide-react-native';
import { clsx } from 'clsx';
import { useThemeColors } from '../theme';
import { useLang } from '../i18n/context';
import { SHEET_BACKDROP } from './sheetBackdrop';
import { useSheetSides } from './useSheetSides';

export interface SelectOption {
  value: string;
  label: string;
  /** Optional second line in the sheet (e.g. a client's company · state).
   *  Searchable; the closed field still shows `label` only. */
  sublabel?: string;
}

interface SelectProps {
  label?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  // Soft amber-tinted border — used for "needs your attention" states
  // (e.g. CSV import field that didn't auto-match). Ignored if `error`
  // is set, since red error wins over amber attention.
  highlight?: boolean;
  // Adds a filter box at the top of the native picker — useful for long
  // lists (e.g. US states). Matches the option label or value. No effect on
  // web, where the native <select> already has built-in type-ahead.
  searchable?: boolean;
  searchPlaceholder?: string;
  searchEmptyText?: string;
  containerClassName?: string;
}

/**
 * Universal Select. On web (react-native-web), renders a native HTML <select>
 * for keyboard accessibility. On native, renders a Pressable that opens a
 * modal-based picker (works on iOS + Android without extra deps).
 */
export function Select({
  label,
  value,
  onValueChange,
  options,
  placeholder,
  error,
  highlight,
  searchable,
  searchPlaceholder,
  searchEmptyText,
  containerClassName,
}: SelectProps) {
  const sheetSides = useSheetSides();
  const c = useThemeColors();
  const en = useLang().locale === 'en';
  const borderClass = error
    ? 'border-red-300'
    : highlight
      ? 'border-amber-400 bg-amber-500/10'
      : 'border-border';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find(o => o.value === value);
  const displayText = selected?.label ?? placeholder ?? '';

  const hasSublabels = options.some(o => o.sublabel);
  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter(
      o => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)
        || !!o.sublabel?.toLowerCase().includes(q),
    );
  }, [searchable, query, options]);

  return (
    <View className={clsx('flex flex-col gap-2', containerClassName)}>
      {label ? <Text className="text-sm font-semibold text-ink">{label}</Text> : null}

      {Platform.OS === 'web' ? (
        // Native HTML select for web accessibility/keyboard support.
        <select
          value={value}
          onChange={(e: any) => onValueChange(e.target.value)}
          className={clsx(
            'w-full rounded-2xl border px-4 py-3.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-primary appearance-none',
            borderClass,
            !highlight && !error && 'bg-card',
          )}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map(o => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <>
          <Pressable
            onPress={() => { setQuery(''); setOpen(true); }}
            className={clsx(
              'flex-row items-center justify-between rounded-2xl border px-4 py-3.5',
              borderClass,
              !highlight && !error && 'bg-card',
            )}
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.04,
              shadowRadius: 8,
              elevation: 1,
            }}
          >
            <Text
              // One line: a long value in a narrow box truncates ("North
              // Caroli…") instead of wrapping and doubling the field height.
              numberOfLines={1}
              className={clsx(
                'text-base flex-1',
                selected ? 'text-ink' : 'text-faint',
              )}
            >
              {displayText}
            </Text>
            <ChevronDown size={16} color={c.faint} />
          </Pressable>

          <RNModal
            visible={open}
            transparent
            animationType="fade"
            onRequestClose={() => setOpen(false)}
          >
            {/* Backdrop first, card as a plain sibling (sheet contract in
                CLAUDE.md) — the card nested in the backdrop Pressable stopped
                the options list from scrolling unless a drag began on a row. */}
            <View className="flex-1 justify-end">
              <Pressable onPress={() => setOpen(false)} style={SHEET_BACKDROP} />
              <View
                className={clsx(
                  // No w-full: it fights the side margins (the column stretches it).
                  'bg-card rounded-t-3xl overflow-hidden pb-6',
                  // Fixed height when searchable so the sheet doesn't shrink /
                  // jump as results are filtered; tall because the keyboard
                  // covers its bottom half. Otherwise size to content.
                  searchable ? 'h-[90%]' : 'max-h-[75%]',
                )}
                style={sheetSides}
              >
                {/* Grab handle — one-hand bottom-sheet affordance. */}
                <View className="items-center pt-3 pb-1">
                  <View className="w-10 h-1 bg-border rounded-full" />
                </View>
                {label ? (
                  <View className="px-5 py-3 border-b border-border-soft flex-row items-center justify-between">
                    <Text className="text-base font-semibold text-ink">{label}</Text>
                    <Pressable onPress={() => setOpen(false)} hitSlop={8} className="p-1 -mr-1 active:opacity-60">
                      <X size={20} color={c.faint} />
                    </Pressable>
                  </View>
                ) : null}
                {searchable ? (
                  <View className="px-4 py-3 border-b border-border-soft flex-row items-center gap-2">
                    <Search size={16} color={c.faint} />
                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      placeholder={searchPlaceholder ?? (en ? 'Search…' : 'Buscar…')}
                      placeholderTextColor={c.faint}
                      autoFocus
                      autoCorrect={false}
                      autoCapitalize="none"
                      className="flex-1 text-ink py-1" style={{ fontSize: 16 }} />
                    {query.length > 0 ? (
                      <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear">
                        <X size={16} color={c.faint} />
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
                {/* flex-1 only in the searchable (fixed-height) sheet — on a
                    content-sized sheet it collapses the list to ~0 height,
                    making options unclickable. */}
                <ScrollView className={clsx(searchable && 'flex-1')} keyboardShouldPersistTaps="handled">
                  {filteredOptions.length === 0 ? (
                    <Text className="text-sm text-faint px-5 py-4">
                      {searchEmptyText ?? (en ? 'No results.' : 'Sin resultados.')}
                    </Text>
                  ) : null}
                  {filteredOptions.map(o => {
                    const isSelected = o.value === value;
                    return (
                      <Pressable
                        key={o.value}
                        onPress={() => {
                          onValueChange(o.value);
                          setOpen(false);
                        }}
                        className={clsx(
                          'flex-row items-center justify-between px-5 py-3.5 active:bg-surface',
                          isSelected && 'bg-primary/5',
                          // Hairline rows in long searchable lists so names
                          // don't run together.
                          searchable && 'border-b border-border-soft',
                        )}
                      >
                        <View className="flex-1">
                          <Text
                            numberOfLines={1}
                            className={clsx(
                              hasSublabels ? 'text-base' : 'text-sm',
                              isSelected ? 'text-primary font-semibold' : 'text-ink',
                            )}
                          >
                            {o.label}
                          </Text>
                          {/* Two-line list → every row keeps the second line
                             (blank when empty) so rows stay the same height. */}
                          {hasSublabels ? (
                            <Text numberOfLines={1} className="text-xs text-faint mt-0.5">{o.sublabel || ' '}</Text>
                          ) : null}
                        </View>
                        {isSelected ? <Check size={16} className="text-primary" /> : null}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
          </RNModal>
        </>
      )}

      {error ? <Text className="text-xs text-red-500">{error}</Text> : null}
    </View>
  );
}
