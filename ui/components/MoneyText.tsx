import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { moneyColor, moneyColorRoleForMinor } from '@/ui/presentation';
import { fonts, fontSize } from '@/ui/theme/tokens';

type MoneyTextProps = {
  minor: number;
  currencySymbol: string;
  amountDisplayFormat?: AmountDisplayFormat;
  style?: StyleProp<TextStyle>;
  /** Larger balance display on cards. */
  size?: 'md' | 'lg';
  numberOfLines?: number;
  /** Prefix + on positive (stock balances). Zero stays unsigned. */
  signed?: boolean;
};

/** Amount with currency symbol and §28.2 colors (no “owed” label). */
export function MoneyText({
  minor,
  currencySymbol,
  amountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
  style,
  size = 'md',
  numberOfLines,
  signed = false,
}: MoneyTextProps) {
  const formatted = signed
    ? formatSignedMoneyMinor(minor, currencySymbol, amountDisplayFormat)
    : formatMoneyMinor(minor, currencySymbol, amountDisplayFormat);
  return (
    <Text
      numberOfLines={numberOfLines}
      // Shrink long amounts (e.g. multi-crore) to fit narrow card wells.
      adjustsFontSizeToFit={numberOfLines === 1}
      minimumFontScale={0.55}
      style={[
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        { color: moneyColor(moneyColorRoleForMinor(formatted.minor)) },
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
