/**
 * Overflow pill row (PRD §28.10) — show as many as fit + trailing … sheet.
 * Order is the caller's saved sort_order (not forced alphabet).
 */

import { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type OverflowPillOption = {
  /** Stable value (type name, tag id, …). */
  value: string;
  label: string;
};

type OverflowPillRowProps = {
  options: OverflowPillOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  /** When true, include an explicit None/blank option. */
  allowNone?: boolean;
  noneLabel?: string;
  disabled?: boolean;
  /** Show search in the full sheet when options exceed this count. */
  searchThreshold?: number;
};

const PILL_H_PAD = space[14] * 2;
const PILL_GAP = space[8];
const ELLIPSIS_MIN = 44;
/** Approximate average glyph width for Manrope medium at ~13px. */
const CHAR_PX = 7.5;

function estimatePillWidth(label: string): number {
  return Math.ceil(label.length * CHAR_PX) + PILL_H_PAD + 4;
}

/**
 * How many leading options fit in one row, reserving room for … when needed.
 * Prefers keeping the selected option visible when it would otherwise overflow.
 */
export function computeVisibleCount(
  labels: string[],
  containerWidth: number,
  selectedIndex: number | null,
): number {
  if (containerWidth <= 0 || labels.length === 0) return 0;

  const widths = labels.map(estimatePillWidth);
  const total = widths.reduce((a, b) => a + b, 0) + PILL_GAP * (labels.length - 1);
  if (total <= containerWidth) return labels.length;

  // Need … — leave room for it.
  let used = ELLIPSIS_MIN;
  let count = 0;
  for (let i = 0; i < labels.length; i++) {
    const next = used + (count > 0 ? PILL_GAP : 0) + widths[i];
    if (next > containerWidth) break;
    used = next;
    count += 1;
  }

  // Ensure at least one option when possible.
  if (count === 0 && labels.length > 0) count = 1;

  // If selection is past the visible set, swap last visible slot for selected.
  if (
    selectedIndex != null &&
    selectedIndex >= count &&
    selectedIndex < labels.length &&
    count > 0
  ) {
    // Caller reorders for display; we just report count.
  }

  return Math.min(count, labels.length);
}

export function OverflowPillRow({
  options,
  value,
  onChange,
  allowNone = true,
  noneLabel = 'None',
  disabled = false,
  searchThreshold = 8,
}: OverflowPillRowProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState('');

  const width = containerWidth > 0 ? containerWidth : windowWidth - space[16] * 2;

  const selectedIndex = useMemo(() => {
    if (value == null) return null;
    const idx = options.findIndex((o) => o.value === value);
    return idx >= 0 ? idx : null;
  }, [options, value]);

  const labels = useMemo(() => options.map((o) => o.label), [options]);
  const visibleCount = computeVisibleCount(labels, width, selectedIndex);
  const needsOverflow = options.length > visibleCount;

  const visibleOptions = useMemo(() => {
    if (!needsOverflow) return options;
    const head = options.slice(0, visibleCount);
    // Keep selection on the row when it would otherwise be only in the sheet.
    if (
      selectedIndex != null &&
      selectedIndex >= visibleCount &&
      options[selectedIndex]
    ) {
      const selected = options[selectedIndex];
      if (head.length === 0) return [selected];
      return [...head.slice(0, -1), selected];
    }
    return head;
  }, [needsOverflow, options, selectedIndex, visibleCount]);

  const filteredSheetOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    // Filter keeps relative sort_order among matches.
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search]);

  const showSearch = options.length >= searchThreshold;

  const openSheet = useCallback(() => {
    setSearch('');
    setSheetOpen(true);
  }, []);

  function pick(next: string | null) {
    onChange(next);
    setSheetOpen(false);
  }

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      <View style={styles.row}>
        {allowNone ? (
          <Pill
            label={noneLabel}
            selected={value == null}
            disabled={disabled}
            onPress={() => onChange(null)}
          />
        ) : null}
        {visibleOptions.map((opt) => (
          <Pill
            key={opt.value}
            label={opt.label}
            selected={value === opt.value}
            disabled={disabled}
            onPress={() => onChange(opt.value)}
          />
        ))}
        {needsOverflow ? (
          <Pill
            label="…"
            selected={false}
            disabled={disabled}
            accessibilityLabel="More options"
            onPress={openSheet}
          />
        ) : null}
      </View>

      <Modal
        visible={sheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSheetOpen(false)}
      >
        <View style={styles.sheetRoot}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setSheetOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Choose type</Text>
            {showSearch ? (
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search…"
                placeholderTextColor={colors.textMuted}
                style={styles.search}
                autoCorrect={false}
                autoCapitalize="none"
              />
            ) : null}
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={styles.sheetList}
            >
              {allowNone ? (
                <SheetRow
                  label={noneLabel}
                  selected={value == null}
                  onPress={() => pick(null)}
                />
              ) : null}
              {filteredSheetOptions.map((opt) => (
                <SheetRow
                  key={opt.value}
                  label={opt.label}
                  selected={value === opt.value}
                  onPress={() => pick(opt.value)}
                />
              ))}
              {filteredSheetOptions.length === 0 ? (
                <Text style={styles.emptySearch}>No matches</Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Pill({
  label,
  selected,
  disabled,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      disabled={disabled}
      style={[styles.pill, selected && styles.pillSelected]}
    >
      <Text style={[styles.pillLabel, selected && styles.pillLabelSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function SheetRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.sheetRow, selected && styles.sheetRowSelected]}
    >
      <Text style={[styles.sheetRowLabel, selected && styles.sheetRowLabelSelected]}>
        {label}
      </Text>
      {selected ? <Text style={styles.check}>✓</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[16],
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: PILL_GAP,
  },
  pill: {
    paddingVertical: space[10],
    paddingHorizontal: space[14],
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  pillSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  pillLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textMuted,
  },
  pillLabelSelected: {
    color: colors.textPrimary,
  },
  sheetRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.backgroundElevated,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingTop: space[16],
    paddingBottom: space[24],
    paddingHorizontal: space[16],
  },
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[12],
  },
  search: {
    height: space[44],
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space[14],
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    marginBottom: space[12],
  },
  sheetList: {
    maxHeight: 360,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space[14],
    paddingHorizontal: space[12],
    borderRadius: radii.md,
    marginBottom: space[4],
  },
  sheetRowSelected: {
    backgroundColor: colors.primarySoft,
  },
  sheetRowLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textSoft,
  },
  sheetRowLabelSelected: {
    color: colors.textPrimary,
  },
  check: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.primaryBright,
  },
  emptySearch: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: space[20],
  },
});
