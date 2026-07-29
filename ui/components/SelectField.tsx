/**
 * Single-line select field: shows the current value; tap opens a bottom sheet
 * (same pattern as the old overflow “…” type picker).
 */

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { FieldLabel } from '@/ui/components/FieldLabel';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type SelectOption = {
  value: string;
  label: string;
  /**
   * When true, the sheet row shows a CC badge + tick (credit-card behaviour on).
   */
  isCreditCard?: boolean;
};

type SelectFieldProps = {
  label: string;
  hint?: string;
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
};

export function SelectField({
  label,
  hint,
  options,
  value,
  onChange,
  placeholder = 'Select…',
  allowNone = false,
  noneLabel = 'None',
  disabled = false,
  sheetTitle = 'Choose',
  searchThreshold = 8,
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

  function pick(next: string | null) {
    onChange(next);
    setSheetOpen(false);
  }

  const displayText = selected?.label ?? (value == null && allowNone ? noneLabel : null);
  const hasValue = displayText != null;

  return (
    <View style={styles.wrap}>
      <FieldLabel label={label} hint={hint} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: sheetOpen }}
        accessibilityLabel={
          hasValue ? `${label}: ${displayText}` : `${label}: ${placeholder}`
        }
        disabled={disabled}
        onPress={openSheet}
        style={[styles.field, disabled && styles.fieldDisabled]}
      >
        <View style={styles.fieldMain}>
          <Text
            style={[styles.valueText, !hasValue && styles.placeholder]}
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
        <Ionicons
          name="chevron-down"
          size={18}
          color={colors.textMuted}
          style={styles.chevron}
        />
      </Pressable>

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
            <Text style={styles.sheetTitle}>{sheetTitle}</Text>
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
          </View>
        </View>
      </Modal>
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
    <Pressable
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
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: space[16],
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[14],
  },
  fieldDisabled: {
    opacity: 0.55,
  },
  fieldMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  valueText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  placeholder: {
    color: colors.textMuted,
  },
  chevron: {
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
    gap: space[10],
    paddingVertical: space[14],
    paddingHorizontal: space[12],
    borderRadius: radii.md,
    marginBottom: space[4],
  },
  sheetRowSelected: {
    backgroundColor: colors.primarySoft,
  },
  sheetRowLabel: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textSoft,
  },
  sheetRowLabelSelected: {
    color: colors.textPrimary,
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
