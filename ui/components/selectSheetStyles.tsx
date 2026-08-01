/**
 * Shared CenteredOverlay picker list chrome (SelectField, OverflowPillRow, …).
 * Single source for sheet title, search, and option rows (§28.4).
 */

import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

export const selectSheetStyles = StyleSheet.create({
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
  sheetHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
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
