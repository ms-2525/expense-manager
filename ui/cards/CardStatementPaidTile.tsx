/**
 * Statement Paid tile — same panel chrome as Analysis hub category rows.
 * Amount uses the Paid group polarity pill (green +).
 */

import { StyleSheet, Text, View } from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import { analysisPanelStyles } from '@/ui/analysis/analysisPanelStyles';
import { AppPressable } from '@/ui/components/AppPressable';
import { MoneyPolarityPill } from '@/ui/components/MoneyPolarityPill';
import { signedCashFlowAmountDisplay } from '@/ui/presentation';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export function CardStatementPaidTile({
  amountMinor,
  currencySymbol,
  amountDisplayFormat,
  onPress,
}: {
  amountMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onPress: () => void;
}) {
  const amount = signedCashFlowAmountDisplay(
    amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  return (
    <View style={analysisPanelStyles.panel}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={`Paid ${amount.text}`}
        onPress={onPress}
        style={styles.row}
      >
        <Text style={styles.name}>Paid</Text>
        <MoneyPolarityPill text={amount.text} minor={amountMinor} />
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[6],
    paddingVertical: space[10],
    paddingHorizontal: space[10],
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    flex: 1,
    minWidth: 0,
  },
});
