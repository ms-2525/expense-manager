/**
 * Shared category filter picker — Categories matrix + Cash-flow calendar.
 * Same chrome as Month / All accounts in AnalysisChrome.
 */

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

import type { MatrixCategoryOption } from './useAnalysis';

type Props = {
  options: MatrixCategoryOption[];
  categoryId: string | null;
  onChange: (categoryId: string | null) => void;
  /** Sheet hint under the title. */
  sheetHint?: string;
};

export function AnalysisCategoryFilter({
  options,
  categoryId,
  onChange,
  sheetHint = 'Show one category, or all.',
}: Props) {
  const [open, setOpen] = useState(false);
  const selected =
    categoryId == null ? null : options.find((c) => c.id === categoryId) ?? null;
  const label = selected
    ? `${selected.icon ? `${selected.icon} ` : ''}${selected.name}`
    : 'All categories';

  return (
    <>
      <View style={styles.pickerSlot}>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Category filter: ${label}`}
          onPress={() => setOpen(true)}
          style={styles.pickerPress}
        >
          <Ionicons
            name="pricetag-outline"
            size={iconSize.calendar}
            color={colors.primaryBright}
            style={styles.pickerIcon}
          />
          <Text style={styles.pickerValue} numberOfLines={1}>
            {label}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
        </AppPressable>
      </View>

      <CenteredOverlay
        visible={open}
        onDismiss={() => setOpen(false)}
        motionVariant="sheet"
        bodyStyle={selectSheetStyles.sheet}
      >
        <Text style={selectSheetStyles.sheetTitle}>Category</Text>
        <Text style={selectSheetStyles.sheetHint}>{sheetHint}</Text>
        <AppPressable
          accessibilityRole="button"
          accessibilityState={{ selected: categoryId == null }}
          onPress={() => {
            onChange(null);
            setOpen(false);
          }}
          style={[
            selectSheetStyles.sheetRow,
            categoryId == null && selectSheetStyles.sheetRowSelected,
          ]}
        >
          <Text
            style={[
              selectSheetStyles.sheetRowLabel,
              categoryId == null && selectSheetStyles.sheetRowLabelSelected,
            ]}
          >
            All categories
          </Text>
          {categoryId == null ? (
            <Ionicons
              name="checkmark"
              size={20}
              color={colors.primaryBright}
              style={selectSheetStyles.selectedCheck}
            />
          ) : (
            <View style={selectSheetStyles.selectedCheckSpacer} />
          )}
        </AppPressable>
        {options.map((c) => {
          const isOn = categoryId === c.id;
          return (
            <AppPressable
              key={c.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isOn }}
              onPress={() => {
                onChange(c.id);
                setOpen(false);
              }}
              style={[
                selectSheetStyles.sheetRow,
                isOn && selectSheetStyles.sheetRowSelected,
              ]}
            >
              <Text
                style={[
                  selectSheetStyles.sheetRowLabel,
                  isOn && selectSheetStyles.sheetRowLabelSelected,
                ]}
                numberOfLines={1}
              >
                {c.icon ? `${c.icon}  ` : ''}
                {c.name}
              </Text>
              {isOn ? (
                <Ionicons
                  name="checkmark"
                  size={20}
                  color={colors.primaryBright}
                  style={selectSheetStyles.selectedCheck}
                />
              ) : (
                <View style={selectSheetStyles.selectedCheckSpacer} />
              )}
            </AppPressable>
          );
        })}
      </CenteredOverlay>
    </>
  );
}

const styles = StyleSheet.create({
  pickerSlot: { height: space[44] },
  pickerPress: {
    width: '100%',
    height: space[44],
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[8],
  },
  pickerIcon: { marginRight: space[6], flexShrink: 0 },
  pickerValue: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
});
