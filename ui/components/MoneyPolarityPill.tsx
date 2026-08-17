/**
 * Green / red / zero amount pill — day-header Net + account header balance.
 * Do not fork another polarity pill.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  moneyColorRoleForMinor,
  type MoneyColorRole,
} from '@/ui/presentation';
import { colors, fonts, fontSize, moneyFlow, radii, space } from '@/ui/theme/tokens';

export type MoneyPolarityPillTone = {
  backgroundColor: string;
  borderColor: string;
  color: string;
};

export function moneyPolarityPillTone(
  role: MoneyColorRole,
): MoneyPolarityPillTone {
  if (role === 'positive') {
    return {
      backgroundColor: moneyFlow.income.soft,
      borderColor: moneyFlow.income.border,
      color: colors.moneyPositive,
    };
  }
  if (role === 'negative') {
    return {
      backgroundColor: moneyFlow.expense.soft,
      borderColor: moneyFlow.expense.border,
      color: colors.moneyNegative,
    };
  }
  return {
    backgroundColor: colors.surface,
    borderColor: colors.strokeStrong,
    color: colors.textSoft,
  };
}

type MoneyPolarityPillProps = {
  text: string;
  minor: number;
  /** `inline` = day-header Net. `header` = account Bal line. */
  density?: 'inline' | 'header';
};

export function MoneyPolarityPill({
  text,
  minor,
  density = 'inline',
}: MoneyPolarityPillProps) {
  const tone = moneyPolarityPillTone(moneyColorRoleForMinor(minor));
  const isHeader = density === 'header';

  return (
    <View
      style={[
        styles.pill,
        isHeader && styles.pillHeader,
        {
          backgroundColor: tone.backgroundColor,
          borderColor: tone.borderColor,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          isHeader && styles.textHeader,
          { color: tone.color },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexShrink: 1,
    maxWidth: '100%',
    borderRadius: radii.pill,
    paddingHorizontal: space[12],
    paddingVertical: space[6],
    borderWidth: 1,
  },
  pillHeader: {
    maxWidth: '48%',
    paddingHorizontal: space[10],
    paddingVertical: space[4],
  },
  text: {
    fontFamily: fonts.semibold,
    fontSize: Math.round(fontSize.xs * 1.15) + 2,
    includeFontPadding: false,
  },
  textHeader: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
  },
});
