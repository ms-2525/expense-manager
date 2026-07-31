/**
 * Tags multi-select — DateField-like layout.
 *
 * Accent follows transaction type (same solid/soft as calendar + calculator).
 * - Left tag-icon well opens the sheet (no free typing).
 * - Thin well|display divider uses the field border color (not the accent).
 * - Right side shows selected chips or a placeholder.
 */

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import {ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldInputPaddingX, fieldStyles, fieldValueMutedTypography } from '@/ui/components/fieldStyles';
import type { OverflowPillOption } from '@/ui/components/OverflowPillRow';
import { type OverlayMotionVariant } from '@/ui/motion';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

type MultiSelectPillRowProps = {
  label?: string;
  options: OverflowPillOption[];
  values: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  searchThreshold?: number;
  sheetTitle?: string;
  /** Placeholder when nothing selected. */
  chooseLabel?: string;
  /**
   * Transaction type accent (same as DateField / AmountField).
   * Defaults to primary blue when not on a money-flow screen.
   */
  accentColor?: string;
  accentSoft?: string;
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
  /** Overlay enter/exit — default sheet (slide up). */
  motionVariant?: OverlayMotionVariant;
};

export function MultiSelectPillRow({
  label,
  options,
  values,
  onChange,
  disabled = false,
  searchThreshold = 8,
  sheetTitle = 'Tags',
  chooseLabel = 'Choose tags',
  accentColor = colors.primaryBright,
  accentSoft = colors.primarySoft,
  onGearPress,
  gearAccessibilityLabel,
  motionVariant = 'sheet',
}: MultiSelectPillRowProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selectedSet = useMemo(() => new Set(values), [values]);

  /** Selected chips in master sort_order (options array order). */
  const selectedOptions = useMemo(
    () => options.filter((o) => selectedSet.has(o.value)),
    [options, selectedSet],
  );

  const filteredSheet = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search]);

  const showSearch = options.length >= searchThreshold;
  const noMasters = options.length === 0;
  const chooseDisabled = disabled || noMasters;

  const openSheet = useCallback(() => {
    if (chooseDisabled) return;
    setSearch('');
    setSheetOpen(true);
  }, [chooseDisabled]);

  function toggle(id: string) {
    if (selectedSet.has(id)) {
      onChange(values.filter((v) => v !== id));
    } else {
      onChange([...values, id]);
    }
  }

  const a11ySummary =
    selectedOptions.length === 0
      ? noMasters
        ? 'No tags yet — add tags in Settings'
        : chooseLabel
      : `Tags: ${selectedOptions.map((o) => o.label).join(', ')}`;

  const iconColor = chooseDisabled ? colors.textMuted : accentColor;

  return (
    <View style={fieldStyles.wrap}>
      {label ? (
        <FieldLabel
          label={label}
          onGearPress={onGearPress}
          gearAccessibilityLabel={gearAccessibilityLabel}
        />
      ) : null}

      <View
        style={[
          fieldStyles.shellAffordance,
          styles.fieldGrow,
          chooseDisabled && fieldStyles.shellDisabled,
        ]}
      >
        <View style={[styles.iconWell, { backgroundColor: accentSoft }]}>
          {/* Same weight as DateField’s well edge, but field-border color (not accent). */}
          <View style={styles.iconWellDivider} pointerEvents="none" />
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Open tags"
            accessibilityState={{ disabled: chooseDisabled }}
            disabled={chooseDisabled}
            onPress={openSheet}
            style={({ pressed }) => [
              styles.iconWellHit,
              pressed &&
                !chooseDisabled && { backgroundColor: accentSoft },
            ]}
          >
            <Ionicons
              name="pricetags-outline"
              size={iconSize.tags}
              color={iconColor}
            />
          </AppPressable>
        </View>

        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={a11ySummary}
          accessibilityState={{ disabled: chooseDisabled }}
          disabled={chooseDisabled}
          onPress={openSheet}
          style={styles.displayHit}
        >
          {selectedOptions.length === 0 ? (
            <Text style={fieldValueMutedTypography} numberOfLines={1}>
              {noMasters ? 'No tags yet' : chooseLabel}
            </Text>
          ) : (
            <View style={styles.chipRow}>
              {selectedOptions.map((opt) => (
                <View
                  key={opt.value}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: accentSoft,
                      borderColor: accentColor,
                    },
                  ]}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  <Text style={styles.chipLabel} numberOfLines={1}>
                    {opt.label}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </AppPressable>
      </View>

      <CenteredOverlay
        visible={sheetOpen}
        onDismiss={() => setSheetOpen(false)}
        bodyStyle={styles.sheet}
        motionVariant={motionVariant}
      >
        <Text style={styles.sheetTitle}>{sheetTitle}</Text>
        <Text style={styles.sheetHint}>Tap to toggle · order from Settings</Text>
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
        >
          {filteredSheet.map((opt) => (
            <SheetRow
              key={opt.value}
              label={opt.label}
              selected={selectedSet.has(opt.value)}
              onPress={() => toggle(opt.value)}
            />
          ))}
          {filteredSheet.length === 0 ? (
            <Text style={styles.emptySearch}>
              {options.length === 0
                ? 'Add tags in Settings → Masters → Tags'
                : 'No matches'}
            </Text>
          ) : null}
        </ScrollView>
        <AppPressable
          onPress={() => setSheetOpen(false)}
          style={styles.doneBtn}
          accessibilityRole="button"
        >
          <Text style={styles.doneLabel}>Done</Text>
        </AppPressable>
      </CenteredOverlay>
    </View>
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
    <AppPressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.sheetRow, selected && styles.sheetRowSelected]}
    >
      <Text
        style={[styles.sheetRowLabel, selected && styles.sheetRowLabelSelected]}
      >
        {label}
      </Text>
      {selected ? <Text style={styles.check}>✓</Text> : null}
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  fieldGrow: {
    height: undefined,
    minHeight: space[52],
  },
  iconWell: {
    width: space[52],
    minWidth: space[52],
    minHeight: space[52],
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  /** Thin edge between well and value — matches outer field border, not type accent. */
  iconWellDivider: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: colors.fieldBorder,
  },
  iconWellHit: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  displayHit: {
    flex: 1,
    minWidth: 0,
    minHeight: space[52],
    paddingHorizontal: fieldInputPaddingX,
    paddingVertical: space[8],
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[6],
    alignItems: 'center',
  },
  chip: {
    paddingVertical: space[4],
    paddingHorizontal: space[10],
    borderRadius: radii.pill,
    borderWidth: 1,
    maxWidth: '100%',
  },
  chipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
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
    marginBottom: space[4],
  },
  sheetHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[12],
  },
  sheetList: {
    maxHeight: 320,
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
  doneBtn: {
    marginTop: space[12],
    minHeight: 48,
    borderRadius: radii.md,
    backgroundColor: colors.btnSuccessBg,
    borderWidth: 1.5,
    borderColor: colors.btnSuccessBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.btnSuccessLabel,
  },
});
