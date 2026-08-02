/**
 * Single-line select field: shows the current value; tap opens a centered sheet.
 */

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { type OverlayMotionVariant } from '@/ui/motion';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

export type SelectOption = {
  value: string;
  label: string;
  /**
   * When true, the sheet row shows a CC badge + tick (credit-card behaviour on).
   */
  isCreditCard?: boolean;
};

type SelectFieldProps = {
  label?: string;
  hint?: string;
  required?: boolean;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  /** Placeholder when nothing selected. */
  placeholder?: string;
  allowNone?: boolean;
  noneLabel?: string;
  disabled?: boolean;
  sheetTitle?: string;
  /** Show search when option count ≥ this. */
  searchThreshold?: number;
  /** Settings gear on the title line (master pickers). */
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
  /**
   * Hide FieldLabel — parent owns the title (e.g. Category · Subcategory pair box).
   */
  hideLabel?: boolean;
  /**
   * Flat row for stacking inside a shared bordered card (no own border/radius).
   */
  embedded?: boolean;
  /** Drop bottom margin (parent owns field-to-field spacing). */
  dense?: boolean;
  /** Overlay enter/exit — default sheet (slide up). */
  motionVariant?: OverlayMotionVariant;
  /**
   * Bump this value to open the sheet from outside (e.g. after picking a
   * parent category that has subcategories). Ignored while disabled.
   */
  openRequestId?: number;
};

export function SelectField({
  label = '',
  hint,
  required = false,
  options,
  value,
  onChange,
  placeholder = 'Select…',
  allowNone = false,
  noneLabel = 'None',
  disabled = false,
  sheetTitle = 'Choose',
  searchThreshold = 8,
  onGearPress,
  gearAccessibilityLabel,
  hideLabel = false,
  embedded = false,
  dense = false,
  motionVariant = 'sheet',
  openRequestId,
}: SelectFieldProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selected = useMemo(
    () => (value == null ? null : options.find((o) => o.value === value) ?? null),
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search]);

  const showSearch = options.length >= searchThreshold;

  const openSheet = useCallback(() => {
    if (disabled) return;
    setSearch('');
    setSheetOpen(true);
  }, [disabled]);

  const prevOpenRequestId = useRef(openRequestId);
  useEffect(() => {
    if (openRequestId == null || openRequestId < 1) return;
    if (prevOpenRequestId.current === openRequestId) return;
    prevOpenRequestId.current = openRequestId;
    openSheet();
  }, [openRequestId, openSheet]);

  function pick(next: string | null) {
    onChange(next);
    setSheetOpen(false);
  }

  const displayText = selected?.label ?? (value == null && allowNone ? noneLabel : null);
  const hasValue = displayText != null;
  const a11yLabel = label || sheetTitle;

  return (
    <View style={[fieldStyles.wrap, dense && fieldStyles.wrapDense]}>
      {!hideLabel && label ? (
        <FieldLabel
          label={label}
          hint={hint}
          required={required}
          onGearPress={onGearPress}
          gearAccessibilityLabel={gearAccessibilityLabel}
        />
      ) : null}
      <AppPressable
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: sheetOpen }}
        accessibilityLabel={
          hasValue ? `${a11yLabel}: ${displayText}` : `${a11yLabel}: ${placeholder}`
        }
        disabled={disabled}
        onPress={openSheet}
        style={[
          fieldStyles.shell,
          embedded && styles.fieldEmbedded,
          disabled && (embedded ? styles.fieldEmbeddedDisabled : styles.fieldDisabled),
        ]}
      >
        <View style={styles.fieldMain}>
          <Text
            style={[
              fieldStyles.valueTextFlex,
              !hasValue && fieldStyles.valueMuted,
              disabled && fieldStyles.valueMuted,
            ]}
            numberOfLines={1}
          >
            {hasValue ? displayText : placeholder}
          </Text>
          {selected?.isCreditCard ? (
            <View style={styles.ccBadgeInline} accessibilityLabel="Credit card type">
              <Text style={styles.ccBadgeText}>CC</Text>
              <Ionicons
                name="checkmark"
                size={12}
                color={colors.primaryBright}
              />
            </View>
          ) : null}
        </View>
        {!disabled ? (
          <Ionicons
            name="chevron-down"
            size={18}
            color={colors.textMuted}
            style={styles.chevron}
          />
        ) : (
          <View style={styles.chevronSpacer} />
        )}
      </AppPressable>

      <CenteredOverlay
        visible={sheetOpen}
        onDismiss={() => setSheetOpen(false)}
        bodyStyle={styles.sheet}
        motionVariant={motionVariant}
      >
        <Text style={styles.sheetTitle}>{sheetTitle}</Text>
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
          {allowNone ? (
            <SheetRow
              label={noneLabel}
              selected={value == null}
              isCreditCard={false}
              onPress={() => pick(null)}
            />
          ) : null}
          {filtered.map((opt) => (
            <SheetRow
              key={opt.value}
              label={opt.label}
              selected={value === opt.value}
              isCreditCard={!!opt.isCreditCard}
              onPress={() => pick(opt.value)}
            />
          ))}
          {filtered.length === 0 ? (
            <Text style={styles.emptySearch}>No matches</Text>
          ) : null}
        </ScrollView>
      </CenteredOverlay>
    </View>
  );
}

function SheetRow({
  label,
  selected,
  isCreditCard,
  onPress,
}: {
  label: string;
  selected: boolean;
  isCreditCard: boolean;
  onPress: () => void;
}) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={
        isCreditCard ? `${label}, credit card behaviour on` : label
      }
      onPress={onPress}
      style={[styles.sheetRow, selected && styles.sheetRowSelected]}
    >
      <Text
        style={[styles.sheetRowLabel, selected && styles.sheetRowLabelSelected]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <View style={styles.sheetRowEnd}>
        {isCreditCard ? (
          <View style={styles.ccBadge} accessibilityLabel="Credit card">
            <Text style={styles.ccBadgeText}>CC</Text>
            <Ionicons name="checkmark" size={13} color={colors.primaryBright} />
          </View>
        ) : null}
        {selected ? (
          <Ionicons
            name="checkmark"
            size={20}
            color={colors.primaryBright}
            style={styles.selectedCheck}
          />
        ) : (
          <View style={styles.selectedCheckSpacer} />
        )}
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  fieldEmbedded: {
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  /** Standalone disabled: greyer well so it still reads on type wash. */
  fieldDisabled: {
    opacity: 1,
    backgroundColor: 'rgba(20, 28, 42, 0.72)',
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  fieldEmbeddedDisabled: {
    opacity: 1,
    backgroundColor: 'rgba(28, 34, 48, 0.85)',
  },
  fieldMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  chevron: {
    marginLeft: space[8],
  },
  chevronSpacer: {
    width: 18,
    marginLeft: space[8],
  },
  ccBadgeInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: space[8],
    paddingVertical: space[2],
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(61, 130, 255, 0.35)',
  },
  ccBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(61, 130, 255, 0.35)',
  },
  ccBadgeText: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.4,
    color: colors.primaryBright,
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
    gap: space[10],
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
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.input,
    color: colors.textSoft,
  },
  sheetRowLabelSelected: {
    color: colors.primaryBright,
  },
  sheetRowEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  selectedCheck: {
    width: 20,
  },
  selectedCheckSpacer: {
    width: 20,
  },
  emptySearch: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: space[20],
  },
});
