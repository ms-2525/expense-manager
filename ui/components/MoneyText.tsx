import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { moneyColorRoleForMinor, type MoneyColorRole } from '@/ui/presentation';
import { colors, fonts, fontSize } from '@/ui/theme/tokens';

type MoneyTextProps = {
  minor: number;
  currencySymbol: string;
  amountDisplayFormat?: AmountDisplayFormat;
  style?: StyleProp<TextStyle>;
  /** Larger balance display on cards. */
  size?: 'md' | 'lg';
  numberOfLines?: number;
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
  numberOfLines,
}: MoneyTextProps) {
  const formatted = formatMoneyMinor(
    minor,
    currencySymbol,
    amountDisplayFormat,
  );
  return (
    <Text
      numberOfLines={numberOfLines}
      // Shrink long amounts (e.g. multi-crore) to fit narrow card wells.
      adjustsFontSizeToFit={numberOfLines === 1}
      minimumFontScale={0.55}
      style={[
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        { color: colorForRole(moneyColorRoleForMinor(formatted.minor)) },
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
