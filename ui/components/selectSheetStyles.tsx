/**
 * Shared CenteredOverlay picker list chrome (SelectField, OverflowPillRow, …).
 * Single source for sheet title, search, and option rows (§28.4).
 */

import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

/**
 * Sheet option-row height (padding 14×2 + label line + margin) — used to size
 * the list so more options grow the dropdown instead of staying at a short cap.
 */
export const SELECT_SHEET_ROW_HEIGHT = 56;

/** Short lists stay compact; long lists expand toward most of the screen. */
const SELECT_SHEET_SHORT_LIST_CAP = 360;
/** Fraction of window height long pickers may use for the option list. */
const SELECT_SHEET_LONG_LIST_FRACTION = 0.72;

/**
 * Dynamic maxHeight for centered picker option lists.
 * Few options → short cap (sheet stays compact). Many options → taller list so
 * more rows fit on one screen before scrolling (account / category pickers).
 */
export function selectSheetListMaxHeight(
  optionCount: number,
  windowHeight: number,
): number {
  const count = Math.max(optionCount, 0);
  const contentH = Math.max(count, 1) * SELECT_SHEET_ROW_HEIGHT;
  const longCap = Math.max(
    SELECT_SHEET_SHORT_LIST_CAP,
    Math.round(windowHeight * SELECT_SHEET_LONG_LIST_FRACTION),
  );
  if (count <= 6) {
    return Math.min(SELECT_SHEET_SHORT_LIST_CAP, Math.max(contentH, 160));
  }
  return Math.min(Math.max(contentH, SELECT_SHEET_SHORT_LIST_CAP), longCap);
}

export const selectSheetStyles = StyleSheet.create({
  /**
   * CenteredOverlay `bodyStyle` when the whole card is one outer ScrollView
   * (period pickers, analysis filters, short lists). Horizontal pad is fine
   * here — the indicator tracks the ScrollView edge, not the padded content.
   */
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
  /** Title + optional Manage gear (open picker sheet). */
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    marginBottom: space[12],
  },
  /** Tags sheet: tighter gap before the hint line. */
  sheetTitleRowWithHint: {
    marginBottom: space[4],
  },
  sheetTitleText: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    minWidth: 0,
  },
  sheetTitleGearBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[12],
  },
  /**
   * Nested option-list ScrollView inside a horizontally padded overlay body
   * (SelectField category/account/… pickers).
   *
   * Bleed to the card edges so the scrollbar sits flush on the right, then
   * re-apply the same horizontal inset on `contentContainerStyle` so rows
   * keep the same visual padding as the title/search above.
   */
  sheetListBleed: {
    marginHorizontal: -layout.screenHorizontalPadding,
  },
  /** Pair with `sheetListBleed` on nested option lists. */
  sheetListContent: {
    paddingHorizontal: layout.screenHorizontalPadding,
  },
  /** Default; prefer `selectSheetListMaxHeight` at the call site when option count varies. */
  sheetList: {
    maxHeight: SELECT_SHEET_SHORT_LIST_CAP,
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
    borderWidth: 1,
    borderColor: colors.strokeStrong,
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
    minWidth: 0,
  },
  sheetRowLabelSelected: {
    color: colors.primaryBright,
  },
  sheetRowEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    flexShrink: 0,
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
  loading: {
    paddingVertical: space[24],
    alignItems: 'center',
  },
});

type SelectSheetTitleProps = {
  title: string;
  onGearPress?: () => void;
  gearAccessibilityLabel?: string;
  /** Use when a hint line sits under the title (Tags). */
  compactBottom?: boolean;
};

/**
 * Open-picker title row — optional Manage gear on the right (same action as
 * closed FieldLabel gear).
 */
export function SelectSheetTitle({
  title,
  onGearPress,
  gearAccessibilityLabel,
  compactBottom = false,
}: SelectSheetTitleProps) {
  return (
    <View
      style={[
        selectSheetStyles.sheetTitleRow,
        compactBottom && selectSheetStyles.sheetTitleRowWithHint,
      ]}
    >
      <Text style={selectSheetStyles.sheetTitleText}>{title}</Text>
      {onGearPress ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={gearAccessibilityLabel ?? `Manage ${title}`}
          onPress={onGearPress}
          hitSlop={10}
          style={selectSheetStyles.sheetTitleGearBtn}
        >
          <Ionicons
            name="settings-outline"
            size={18}
            color={colors.textMuted}
          />
        </AppPressable>
      ) : null}
    </View>
  );
}

type SelectSheetRowProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  numberOfLines?: number;
  accessibilityLabel?: string;
  /** Optional trailing slot (CC badge, type chip, …) before the check column. */
  trailing?: ReactNode;
};

/**
 * Single option row inside a centered picker sheet — matches SelectField rows.
 */
export function SelectSheetRow({
  label,
  selected,
  onPress,
  numberOfLines = 1,
  accessibilityLabel,
  trailing,
}: SelectSheetRowProps) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={[
        selectSheetStyles.sheetRow,
        selected && selectSheetStyles.sheetRowSelected,
      ]}
    >
      <Text
        style={[
          selectSheetStyles.sheetRowLabel,
          selected && selectSheetStyles.sheetRowLabelSelected,
        ]}
        numberOfLines={numberOfLines}
      >
        {label}
      </Text>
      <View style={selectSheetStyles.sheetRowEnd}>
        {trailing}
        {selected ? (
          <Ionicons
            name="checkmark"
            size={20}
            color={colors.primaryBright}
            style={selectSheetStyles.selectedCheck}
          />
        ) : (
          <View style={selectSheetStyles.selectedCheckSpacer} />
        )}
      </View>
    </AppPressable>
  );
}
