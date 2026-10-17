/**
 * One saved bank day. The bank date is the heading. A same-day balance gets
 * a small mark. An earlier balance gets one gold line. The status line stays
 * the centered result.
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
  dateMarkKind,
  dateMarkText,
  onPress,
}: {
  dateLabel: string;
  bankAmountText: string;
  appAmountText: string;
  appAmountColor: string;
  kind: 'match' | 'gap';
  statusLabel: string;
  dateMarkKind: 'same' | 'earlier';
  dateMarkText: string;
  onPress: () => void;
}) {
  const wash = kind === 'match' ? moneyFlow.income : moneyFlow.expense;
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={`${dateLabel}. ${dateMarkText}. ${statusLabel}`}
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
        {dateMarkKind === 'same' ? (
          <View style={styles.sameMark}>
            <Text style={styles.sameMarkText}>{dateMarkText}</Text>
          </View>
        ) : (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{dateMarkText}</Text>
          </View>
        )}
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
  sameMark: {
    alignSelf: 'flex-start',
    marginTop: space[4],
    borderRadius: radii.sm,
    backgroundColor: colors.successA14,
    paddingVertical: space[3],
    paddingHorizontal: space[8],
  },
  sameMarkText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.moneyPositive,
  },
  notice: {
    marginTop: space[8],
    borderRadius: radii.sm,
    backgroundColor: colors.btnWarningBg,
    paddingVertical: space[8],
    paddingHorizontal: space[10],
  },
  noticeText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.btnWarningLabel,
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
