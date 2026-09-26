/**
 * One saved bank day. The status line is the only sentence on the card.
 */

import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

export function BankCheckDayCard({
  dateLabel,
  bankAmountText,
  appAmountText,
  appAmountColor,
  kind,
  statusLabel,
  onPress,
}: {
  dateLabel: string;
  bankAmountText: string;
  appAmountText: string;
  appAmountColor: string;
  kind: 'match' | 'gap';
  statusLabel: string;
  onPress: () => void;
}) {
  const wash = kind === 'match' ? moneyFlow.income : moneyFlow.expense;
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={`${dateLabel}. ${statusLabel}`}
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: wash.screenTint,
            borderColor: wash.border,
          },
        ]}
      >
        <Text style={styles.date}>{dateLabel}</Text>
        <View style={styles.amountRow}>
          <Text style={styles.amountLabel}>Bank</Text>
          <Text style={styles.bankAmount}>{bankAmountText}</Text>
        </View>
        <View style={styles.amountRow}>
          <Text style={styles.amountLabel}>App</Text>
          <Text style={[styles.appAmount, { color: appAmountColor }]}>
            {appAmountText}
          </Text>
        </View>
        <Text style={styles.status}>{statusLabel}</Text>
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.88 },
  card: {
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingVertical: space[10],
    paddingHorizontal: space[12],
    marginBottom: space[8],
    gap: space[4],
  },
  date: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.title,
    color: colors.textPrimary,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  amountLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  bankAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  appAmount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
  },
  status: {
    marginTop: space[4],
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
});
