/**
 * Account ledger row — Option E split layout (prototype/ledger-list/option-e.html).
 * Left: type + category + pills + notes. Right: signed amount + running balance.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
  type MoneyColorRole,
} from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';
import {
  ledgerCategoryTitle,
  ledgerKindLabel,
  ledgerPills,
} from '@/ui/components/transactionLedgerRow';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

type TransactionLedgerCardProps = {
  line: AccountLedgerLine;
  /** Signed delta for this account (already domain-computed). */
  amountMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onPress: () => void;
};

function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

export function TransactionLedgerCard({
  line,
  amountMinor,
  currencySymbol,
  amountDisplayFormat,
  onPress,
}: TransactionLedgerCardProps) {
  const amount = formatSignedMoneyMinor(
    amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  const balance = formatMoneyMinor(
    line.balanceAfterMinor,
    currencySymbol,
    amountDisplayFormat,
  );

  const flow =
    line.type === 'income'
      ? moneyFlow.income
      : line.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;

  const kind = ledgerKindLabel(line.type);
  const title = ledgerCategoryTitle(line);
  const notes = line.remarks?.trim() ?? '';
  const pills = ledgerPills(line);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <View style={styles.row}>
        <View style={[styles.story, { borderLeftColor: flow.solid }]}>
          <Text style={[styles.kind, { color: flow.solid }]}>{kind}</Text>
          {title ? (
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          {pills.length > 0 ? (
            <View style={styles.pillRow}>
              {pills.map((pill) => (
                <View
                  key={pill.key}
                  style={[
                    styles.pill,
                    pill.variant === 'payee' && styles.pillPayee,
                    pill.variant === 'mode' && styles.pillMode,
                    pill.variant === 'cashback' && styles.pillCashback,
                  ]}
                >
                  <Text
                    style={[
                      styles.pillLabel,
                      pill.variant === 'cashback' && styles.pillLabelCashback,
                    ]}
                    numberOfLines={1}
                  >
                    {pill.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          {notes ? (
            <Text style={styles.notes} numberOfLines={2}>
              {notes}
            </Text>
          ) : null}
        </View>

        <View style={styles.amountCol}>
          <Text
            style={[styles.amount, { color: moneyColor(amount.colorRole) }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {amount.text}
          </Text>
          <Text
            style={styles.balance}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {balance.text}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.88,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    paddingVertical: space[10],
    paddingRight: layout.screenHorizontalPadding,
    paddingLeft: layout.screenHorizontalPadding,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
    backgroundColor: colors.background,
  },
  story: {
    flex: 1,
    minWidth: 0,
    borderLeftWidth: 3,
    paddingLeft: space[10],
    gap: space[4],
  },
  kind: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    textTransform: 'uppercase',
    letterSpacing: 0.45,
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    lineHeight: fontSize.body + 2,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
    marginTop: space[2],
  },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: 2,
    maxWidth: 140,
    borderWidth: 1,
  },
  pillPayee: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: colors.strokeStrong,
  },
  pillMode: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderColor: colors.strokeStrong,
  },
  pillCashback: {
    backgroundColor: 'rgba(201,173,85,0.14)',
    borderColor: 'rgba(201,173,85,0.42)',
  },
  pillLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSoft,
  },
  pillLabelCashback: {
    color: colors.btnWarningLabel,
  },
  notes: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    lineHeight: fontSize.sm + 3,
    marginTop: space[2],
  },
  amountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    minWidth: 88,
    maxWidth: '42%',
    paddingTop: space[2],
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    textAlign: 'right',
  },
  balance: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.accentOrange,
    marginTop: space[2],
    textAlign: 'right',
  },
});
