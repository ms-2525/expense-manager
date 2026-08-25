import { StyleSheet, Text, View } from 'react-native';

import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import type { BudgetFlow, BudgetProjection } from '../domain';
import { barColor } from './budgetTone';

export function BudgetFillRow({
  card,
  currencySymbol,
  amountFormat,
  dateFormat,
}: {
  card: BudgetProjection;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  dateFormat: DateDisplayFormat;
}) {
  const money = (minor: number) =>
    formatMoneyMinor(minor, currencySymbol, amountFormat).text;
  const fillColor = barColor(card.tone);
  const barWidth =
    card.active && card.percent != null
      ? Math.min(100, Math.max(0, card.percent))
      : 0;
  const remainingCopy = remainingLabel(card.flow, card.remainingMinor, money);

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Text style={styles.name} numberOfLines={1}>
          {card.name}
        </Text>
        <Text style={[styles.percent, !card.active && styles.muted]}>
          {card.percent == null ? '—' : `${card.percent}%`}
        </Text>
      </View>
      {card.active ? (
        <>
          <Text style={styles.meta}>
            {money(card.spentMinor)} of {money(card.fillAmountMinor)}
            {card.fillAmountMinor !== card.totalAmountMinor
              ? ` · Other · Unallocated of ${money(card.totalAmountMinor)}`
              : ''}
          </Text>
          <Text style={styles.meta}>{remainingCopy}</Text>
          {fillColor ? (
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${barWidth}%`, backgroundColor: fillColor },
                ]}
              />
            </View>
          ) : null}
        </>
      ) : null}
      <Text style={styles.dateLine}>
        Start{' '}
        {formatIsoForDisplay(card.startIso, dateFormat, { withWeekday: false })}
      </Text>
      <Text style={styles.dateLine}>
        End{' '}
        {card.endIso
          ? formatIsoForDisplay(card.endIso, dateFormat, { withWeekday: false })
          : 'No end'}
      </Text>
    </View>
  );
}

function remainingLabel(
  flow: BudgetFlow,
  remainingMinor: number,
  money: (n: number) => string,
): string {
  if (remainingMinor < 0) {
    return `Over by ${money(-remainingMinor)}`;
  }
  if (flow === 'income') {
    return remainingMinor === 0 ? 'Cleared' : `To go ${money(remainingMinor)}`;
  }
  return `${money(remainingMinor)} left`;
}

const styles = StyleSheet.create({
  root: { gap: space[4], flex: 1, minWidth: 0 },
  top: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space[8],
  },
  name: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  percent: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  muted: { color: colors.textMuted },
  meta: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  track: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.surfaceHighlight,
    overflow: 'hidden',
    marginTop: space[4],
  },
  fill: { height: 6, borderRadius: 999 },
  dateLine: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
});
