/**
 * Cap rule list row — ledger-like % pills, purple period, amount column.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  formatMoneyMinor,
  formatPercentLabel,
  type AmountDisplayFormat,
} from '@/domain/money';
import { LedgerCashbackPill } from '@/ui/components/LedgerCashbackPill';
import {
  colors,
  fonts,
  fontSize,
  space,
} from '@/ui/theme/tokens';

import type { CashbackCapRule } from '../domain';
import { formatCashbackCapPeriodKindLabel } from '../domain';

type Props = {
  rule: CashbackCapRule;
  cardName: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
};

export function CashbackCapRuleListRow({
  rule,
  cardName,
  currencySymbol,
  amountDisplayFormat,
}: Props) {
  const capAmount = formatMoneyMinor(
    rule.capMinor,
    currencySymbol,
    amountDisplayFormat,
  );

  return (
    <View style={styles.row}>
      <View style={styles.story}>
        <Text style={styles.title} numberOfLines={1}>
          {cardName}
        </Text>
        <View style={styles.pillRow}>
          {rule.percentBps.map((bp, index) => (
            <View key={`${bp}-${index}`} style={styles.pillGroup}>
              {index > 0 ? <Text style={styles.pillSep}>+</Text> : null}
              <LedgerCashbackPill label={formatPercentLabel(bp)} />
            </View>
          ))}
        </View>
        <Text style={styles.period} numberOfLines={2}>
          {formatCashbackCapPeriodKindLabel(rule.periodKind)}
        </Text>
      </View>

      <View style={styles.amountCol}>
        <Text
          style={styles.amount}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {capAmount.text}
        </Text>
        <Text style={styles.capLabel} numberOfLines={1}>
          Cap
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
  },
  story: {
    flex: 1,
    minWidth: 0,
    gap: space[4],
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[4],
    marginTop: space[2],
  },
  pillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  pillSep: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  period: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.accentPurple,
  },
  amountCol: {
    alignItems: 'flex-end',
    alignSelf: 'flex-start',
    flexGrow: 0,
    flexShrink: 0,
    minWidth: 80,
    paddingTop: space[2],
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    textAlign: 'right',
    color: colors.textPrimary,
  },
  capLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs + 3,
    color: colors.textSoft,
    textAlign: 'right',
    marginTop: 1,
    maxWidth: 130,
    alignSelf: 'flex-end',
  },
});
