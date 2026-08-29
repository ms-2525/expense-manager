import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

import type { BudgetBarTone } from '../domain';
import { budgetCountPaint, budgetToneBucket } from './budgetTone';

/**
 * Linked-sheet grain badge (label only). Not a header CTA.
 * Optional `tone` paints the well like grain count pills (pace title).
 * Linked omits tone and stays primary. Do not copy these tokens onto another chip.
 */
export function BudgetPill({
  label,
  tone = null,
}: {
  label: string;
  tone?: BudgetBarTone | null;
}) {
  const bucket = budgetToneBucket(tone);
  const paint = bucket ? budgetCountPaint(bucket) : null;
  return (
    <View
      style={
        paint
          ? [
              styles.well,
              {
                borderColor: paint.borderColor,
                backgroundColor: paint.backgroundColor,
              },
            ]
          : styles.well
      }
      accessibilityLabel={label}
    >
      <Text
        style={paint ? [styles.label, { color: paint.color }] : styles.label}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  well: {
    alignSelf: 'center',
    paddingVertical: space[6],
    paddingHorizontal: space[10],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primaryInk,
    backgroundColor: colors.primarySoft,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
    textAlign: 'center',
  },
});
