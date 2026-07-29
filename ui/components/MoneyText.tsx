import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
  type MoneyColorRole,
} from '@/domain/money';
import { colors, fonts, fontSize } from '@/ui/theme/tokens';

type MoneyTextProps = {
  minor: number;
  currencySymbol: string;
  amountDisplayFormat?: AmountDisplayFormat;
  style?: StyleProp<TextStyle>;
  /** Larger balance display on cards. */
  size?: 'md' | 'lg';
};

function colorForRole(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

/** Signed amount with currency symbol and §28.2 colors (no “owed” label). */
export function MoneyText({
  minor,
  currencySymbol,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  style,
  size = 'md',
}: MoneyTextProps) {
  const formatted = formatMoneyMinor(
    minor,
    currencySymbol,
    amountDisplayFormat,
  );
  return (
    <Text
      style={[
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        { color: colorForRole(formatted.colorRole) },
        style,
      ]}
    >
      {formatted.text}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: fonts.semibold,
  },
  md: {
    fontSize: fontSize.lg,
  },
  lg: {
    fontSize: fontSize['3xl'],
  },
});
