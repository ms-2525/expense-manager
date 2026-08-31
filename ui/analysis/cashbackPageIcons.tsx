/**
 * Destination icons for cashback screens.
 * Header rings must match the page they open — not a generic gift.
 */

import { StyleSheet, Text } from 'react-native';

import { colors, fonts, iconSize } from '@/ui/theme/tokens';

/** Apply cashback % (header ring + empty pages). */
export const CASHBACK_APPLY_ICON = 'pricetag-outline' as const;

/** Cashback earn empty (this report, not a nav button). */
export const CASHBACK_EARN_EMPTY_ICON = 'cash-outline' as const;

/** Cashback rates empty (report + Settings list). */
export const CASHBACK_RATES_EMPTY_ICON = 'pricetags-outline' as const;

/** Statement header → Cashback rates. Same % mark as Settings → Cashback rates. */
export function CashbackRatesHeaderMark() {
  return (
    <Text style={styles.mark} allowFontScaling={false}>
      %
    </Text>
  );
}

const styles = StyleSheet.create({
  mark: {
    fontFamily: fonts.bold,
    fontSize: iconSize.header,
    lineHeight: iconSize.header,
    color: colors.textPrimary,
    includeFontPadding: false,
  },
});
