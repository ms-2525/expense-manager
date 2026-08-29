import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import {
  analysisCashflowNetMinor,
  type AnalysisTotals,
} from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import type { Account } from '@/storage/local';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { MoneyText } from '@/ui/components/MoneyText';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisPanelStyles } from './analysisPanelStyles';

type Props = {
  accountTotals: { account: Account; totals: AnalysisTotals }[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  periodLabel: string;
  periodRange: string;
  onAccountPress: (account: Account) => void;
};

/**
 * Accounts report — I/E/Inv/T with proportional mini-bars; tap → category matrix.
 * Net = cash-flow I + E + Inv (transfers excluded; Trf is signed like Home).
 */
export function AnalysisAccountsReport({
  accountTotals,
  currencySymbol,
  amountDisplayFormat,
  periodLabel,
  periodRange,
  onAccountPress,
}: Props) {
  const maxFlow = Math.max(
    1,
    ...accountTotals.flatMap((at) => [
      Math.abs(at.totals.incomeMinor),
      Math.abs(at.totals.expenseMinor),
      Math.abs(at.totals.investmentMinor),
      Math.abs(at.totals.transferMinor),
    ]),
  );

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Accounts"
        subtitle={`${periodLabel} · ${periodRange} · tap a card → categories for that account`}
      />
      {accountTotals.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="No accounts"
          body="Add an account in Settings to see income, expense, investment, and transfer totals here."
        />
      ) : (
        accountTotals.map((at) => {
          // Totals already Global cash-flow signed; net = I + E + Inv.
          const net = analysisCashflowNetMinor(at.totals);
          return (
            <AppPressable
              key={at.account.id}
              accessibilityRole="button"
              accessibilityLabel={`${at.account.name}, open categories`}
              onPress={() => onAccountPress(at.account)}
              style={styles.cardOuter}
            >
              <View style={[analysisPanelStyles.panel, styles.card]}>
                <View style={styles.head}>
                  <View style={styles.headText}>
                    <View
                      style={
                        at.account.isArchived
                          ? styles.namePillArchived
                          : undefined
                      }
                    >
                      <Text
                        style={[
                          styles.name,
                          at.account.isArchived && styles.nameArchived,
                        ]}
                        numberOfLines={1}
                      >
                        {at.account.icon ? `${at.account.icon} ` : ''}
                        {at.account.name}
                      </Text>
                    </View>
                    <View style={styles.netRow}>
                      <Text style={styles.netLabel}>Net cash flow </Text>
                      <MoneyText
                        minor={net}
                        currencySymbol={currencySymbol}
                        amountDisplayFormat={amountDisplayFormat}
                        size="md"
                        numberOfLines={1}
                        style={styles.netInline}
                      />
                    </View>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={iconSize.chevron}
                    color={colors.textMuted}
                  />
                </View>

                <View style={styles.sparkRow}>
                  <MiniBar
                    label="Inc"
                    color={moneyFlow.income.solid}
                    fraction={Math.abs(at.totals.incomeMinor) / maxFlow}
                  />
                  <MiniBar
                    label="Exp"
                    color={moneyFlow.expense.solid}
                    fraction={Math.abs(at.totals.expenseMinor) / maxFlow}
                  />
                  <MiniBar
                    label="Inv"
                    color={colors.accentOrange}
                    fraction={Math.abs(at.totals.investmentMinor) / maxFlow}
                  />
                  <MiniBar
                    label="Trf"
                    color={moneyFlow.transfer.solid}
                    fraction={Math.abs(at.totals.transferMinor) / maxFlow}
                  />
                </View>

                <View style={styles.stats}>
                  <StatCell
                    label="Income"
                    minor={at.totals.incomeMinor}
                    count={at.totals.incomeCount}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                  />
                  <StatCell
                    label="Expense"
                    minor={at.totals.expenseMinor}
                    count={at.totals.expenseCount}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                  />
                  <StatCell
                    label="Investment"
                    minor={at.totals.investmentMinor}
                    count={at.totals.investmentCount}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    amountColor={colors.accentOrange}
                  />
                  <StatCell
                    label="Transfer"
                    minor={at.totals.transferMinor}
                    count={at.totals.transferCount}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    amountColor={moneyFlow.transfer.solid}
                  />
                </View>
              </View>
            </AppPressable>
          );
        })
      )}
    </View>
  );
}

function StatCell({
  label,
  minor,
  count,
  currencySymbol,
  amountDisplayFormat,
  amountColor,
}: {
  label: string;
  minor: number;
  count: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  amountColor?: string;
}) {
  return (
    <View style={styles.statCol}>
      <Text style={styles.microKey}>{label}</Text>
      <MoneyText
        minor={minor}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        size="md"
        numberOfLines={1}
        style={amountColor ? { color: amountColor } : undefined}
      />
      <Text style={styles.microCount}>
        {count} txn{count !== 1 ? 's' : ''}
      </Text>
    </View>
  );
}

function MiniBar({
  label,
  color,
  fraction,
}: {
  label: string;
  color: string;
  fraction: number;
}) {
  const pct = Math.min(100, Math.max(0, fraction * 100));
  return (
    <View style={styles.miniCol}>
      <Text style={[styles.miniLabel, { color }]}>{label}</Text>
      <View style={styles.miniTrack}>
        <View
          style={[styles.miniFill, { width: `${pct}%`, backgroundColor: color }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardOuter: { marginTop: space[2] },
  card: { gap: space[8], paddingHorizontal: space[10], paddingVertical: space[12] },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  name: { ...textStyles.titleAboveSubtext },
  namePillArchived: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: space[6],
    paddingVertical: 1,
    borderRadius: radii.pill,
    backgroundColor: moneyFlow.transfer.soft,
    borderWidth: 1,
    borderColor: moneyFlow.transfer.border,
  },
  nameArchived: {
    color: colors.textMuted,
  },
  netRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  netLabel: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  netInline: {
    fontSize: fontSize.sm,
  },
  sparkRow: { flexDirection: 'row', gap: space[6] },
  miniCol: { flex: 1, gap: 3 },
  miniLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
  },
  miniTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.stroke,
    overflow: 'hidden',
  },
  miniFill: {
    height: '100%',
    borderRadius: radii.pill,
    minWidth: 0,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[6],
  },
  statCol: {
    // 2×2 grid so Investment fits without crushing labels on phone.
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.background,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingVertical: space[6],
    paddingHorizontal: space[6],
    alignItems: 'center',
  },
  microKey: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  microCount: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
});
