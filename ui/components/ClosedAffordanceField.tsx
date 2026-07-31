import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { radii, space } from '@/ui/theme/tokens';

type ClosedAffordanceFieldProps = {
  accessibilityLabel: string;
  disabled?: boolean;
  onPress: () => void;
  /** Icon well + value text (visual only; parent owns the press). */
  children: ReactNode;
};

/**
 * Date/Time closed row — same **box chrome** as other fields + one full-row tap.
 *
 * Border / fill live on an **inner View** (not Pressable). Android often drops
 * borders drawn on Pressable, which made the field look “box-less”.
 * Height is locked so Yoga cannot stretch the row full-screen.
 */
export function ClosedAffordanceField({
  accessibilityLabel,
  disabled = false,
  onPress,
  children,
}: ClosedAffordanceFieldProps) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pressOuter,
        disabled && fieldStyles.shellDisabled,
        pressed && !disabled && pickerSheetStyles.closedPressed,
      ]}
    >
      <View
        collapsable={false}
        pointerEvents="none"
        style={[fieldStyles.shellAffordance, styles.shellFill]}
      >
        {children}
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  /** Hit target only — no border/fill (those are on the inner shell View). */
  pressOuter: {
    height: space[52],
    minHeight: space[52],
    maxHeight: space[52],
    width: '100%',
    alignSelf: 'stretch',
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  /** Paint the normal field box and fill the outer press hit area. */
  shellFill: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});
