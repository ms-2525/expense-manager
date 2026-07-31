/**
 * Overflow pill row (PRD §28.10) — show as many as fit + trailing … sheet.
 * Order is the caller's saved sort_order (not forced alphabet).
 */

import { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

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
  /**
   * Hard cap on option pills in the row (does not count None or …).
   * e.g. cashback rates: 4 chips + None so … never wraps to a second line.
   */
  maxVisible?: number;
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

export type ComputeVisibleCountOptions = {
  /** Width already taken (e.g. None pill + its trailing gap). */
  reservedLeading?: number;
  /** Hard cap on option pills (None / … not included). */
  maxVisible?: number;
};

/**
 * How many leading options fit in one row, reserving room for … when needed.
 * Prefers keeping the selected option visible when it would otherwise overflow.
 */
export function computeVisibleCount(
  labels: string[],
  containerWidth: number,
  selectedIndex: number | null,
  opts?: ComputeVisibleCountOptions,
): number {
  if (containerWidth <= 0 || labels.length === 0) return 0;

  const reservedLeading = opts?.reservedLeading ?? 0;
  const maxVisible = opts?.maxVisible;
  const available = Math.max(0, containerWidth - reservedLeading);

  const widths = labels.map(estimatePillWidth);
  const total =
    widths.reduce((a, b) => a + b, 0) + PILL_GAP * Math.max(0, labels.length - 1);

  let count: number;
  if (total <= available) {
    count = labels.length;
  } else {
    // Need … — leave room for it.
    let used = ELLIPSIS_MIN;
    count = 0;
    for (let i = 0; i < labels.length; i++) {
      const next = used + (count > 0 ? PILL_GAP : 0) + widths[i];
      if (next > available) break;
      used = next;
      count += 1;
    }
    // Ensure at least one option when possible.
    if (count === 0 && labels.length > 0) count = 1;
  }

  // If selection is past the visible set, swap last visible slot for selected.
  if (
    selectedIndex != null &&
    selectedIndex >= count &&
    selectedIndex < labels.length &&
    count > 0
  ) {
    // Caller reorders for display; we just report count.
  }

  count = Math.min(count, labels.length);
  if (maxVisible != null && maxVisible >= 0) {
    count = Math.min(count, maxVisible);
  }
  return count;
}

export function OverflowPillRow({
  options,
  value,
  onChange,
  allowNone = true,
  noneLabel = 'None',
  disabled = false,
  maxVisible,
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

  const reservedLeading = allowNone
    ? estimatePillWidth(noneLabel) + PILL_GAP
    : 0;

  const visibleCount = computeVisibleCount(labels, width, selectedIndex, {
    reservedLeading,
    maxVisible,
  });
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

      <CenteredOverlay
        visible={sheetOpen}
        onDismiss={() => setSheetOpen(false)}
        bodyStyle={styles.sheet}
      >
        <Text style={styles.sheetTitle}>Choose type</Text>
        {showSearch ? (
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search…"
            placeholderTextColor={colors.textMuted}
            style={fieldStyles.sheetSearch}
            autoCorrect={false}
            autoCapitalize="none"
          />
        ) : null}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={styles.sheetList}
          removeClippedSubviews={false}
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
      </CenteredOverlay>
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
    // Single line only — overflow goes to … sheet, never a second pill row.
    flexWrap: 'nowrap',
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
  sheet: {
    paddingTop: space[16],
    paddingBottom: space[16],
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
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
    backgroundColor: 'rgba(28, 108, 255, 0.32)',
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
  },
  sheetRowLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.textSoft,
  },
  sheetRowLabelSelected: {
    color: colors.primaryBright,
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
