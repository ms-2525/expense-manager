/**
 * Weekly-multi weekday pills on the recurring template form.
 * Seven chips share one row (nowrap + equal flex) so Sun cannot wrap.
 */

import { StyleSheet, Text, View } from 'react-native';

import { setWeekdayMaskBit, weekdayMaskHas } from '@/domain/recurring';
import { AppPressable } from '@/ui/components/AppPressable';
import { WEEKDAY_OPTIONS } from '@/ui/recurring/patternLabels';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

/** One row, equal flex — do not wrap or Sun drops to the next line. */
export const WEEKDAY_MASK_PILL_ROW = {
  flexDirection: 'row' as const,
  flexWrap: 'nowrap' as const,
  alignItems: 'center' as const,
  gap: space[4],
  marginTop: space[6],
};

export const WEEKDAY_MASK_PILL = {
  flex: 1,
  minWidth: 0,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  paddingHorizontal: space[2],
  paddingVertical: space[8],
  borderRadius: radii.pill,
  borderWidth: 1,
  borderColor: colors.fieldBorder,
  backgroundColor: colors.surface,
};

export function WeekdayMaskPills({
  mask,
  onChange,
  disabled = false,
}: {
  mask: number;
  onChange: (nextMask: number) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      {WEEKDAY_OPTIONS.map((d) => {
        const day = Number(d.value);
        const on = weekdayMaskHas(mask, day);
        return (
          <AppPressable
            key={d.value}
            accessibilityRole="button"
            accessibilityLabel={d.label}
            accessibilityState={{ selected: on, disabled }}
            disabled={disabled}
            onPress={() => onChange(setWeekdayMaskBit(mask, day, !on))}
            style={({ pressed }) => [
              styles.pill,
              on && styles.pillOn,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[styles.label, on && styles.labelOn]}
              numberOfLines={1}
            >
              {d.label}
            </Text>
          </AppPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: WEEKDAY_MASK_PILL_ROW,
  pill: WEEKDAY_MASK_PILL,
  pillOn: {
    backgroundColor: colors.accentPurpleSoft,
    borderColor: colors.accentPurple,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    textAlign: 'center',
  },
  labelOn: {
    color: colors.accentPurple,
  },
  pressed: {
    opacity: 0.85,
  },
});
