/**
 * Home/Analysis period field on a Budget grain (time box **or** selected
 * category-board grain). Chrome copied from the open `BudgetGrainSection`.
 * ‹ › hide (spacer) when that neighbor is outside saved-card dates.
 */

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export function BudgetPeriodStepper({
  grainTitle,
  label,
  range,
  canStepOlder,
  canStepNewer,
  onStepOlder,
  onStepNewer,
}: {
  grainTitle: string;
  label: string;
  range: string;
  canStepOlder: boolean;
  canStepNewer: boolean;
  onStepOlder: () => void;
  onStepNewer: () => void;
}) {
  return (
    <View style={styles.stepper} collapsable={false}>
      {canStepOlder ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Previous ${grainTitle}`}
          hitSlop={4}
          onPress={onStepOlder}
          style={styles.stepBtn}
        >
          <Ionicons
            name="chevron-back"
            size={iconSize.header}
            color={colors.textPrimary}
          />
        </AppPressable>
      ) : (
        <View style={styles.stepBtn} pointerEvents="none" />
      )}
      <View style={styles.stepLab}>
        <Text style={styles.stepTitle} numberOfLines={1}>
          {label}
        </Text>
        <Text
          style={styles.stepRange}
          numberOfLines={1}
          ellipsizeMode="clip"
          adjustsFontSizeToFit
          minimumFontScale={0.88}
        >
          {range}
        </Text>
      </View>
      {canStepNewer ? (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={`Next ${grainTitle}`}
          hitSlop={4}
          onPress={onStepNewer}
          style={styles.stepBtn}
        >
          <Ionicons
            name="chevron-forward"
            size={iconSize.header}
            color={colors.textPrimary}
          />
        </AppPressable>
      ) : (
        <View style={styles.stepBtn} pointerEvents="none" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    alignSelf: 'stretch',
    marginHorizontal: space[12],
    flexDirection: 'row',
    alignItems: 'center',
    height: space[52],
    minHeight: space[52],
    maxHeight: space[52],
    borderRadius: radii.md,
    backgroundColor: 'rgba(0, 8, 20, 0.45)',
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    overflow: 'hidden',
  },
  stepBtn: {
    width: space[44],
    height: space[52],
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepLab: {
    flex: 1,
    minWidth: 0,
    height: space[52],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[8],
    gap: space[2],
  },
  stepTitle: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    textAlign: 'center',
  },
  stepRange: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    textAlign: 'center',
    includeFontPadding: false,
  },
});
