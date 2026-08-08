import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import {
  analysisFormToCashflowDisplayMinor,
  type AnalysisTotals,
} from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import type { Account } from '@/storage/local';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { MoneyText } from '@/ui/components/MoneyText';
import { colors, fonts, fontSize, moneyFlow, radii, space, textStyles } from '@/ui/theme/tokens';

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
 * Accounts report — I/E/T with proportional mini-bars; tap → category matrix.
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
          body="Add an account in Settings to see income, expense, and transfer totals here."
        />
      ) : (
        accountTotals.map((at) => {
          const net = at.totals.incomeMinor - at.totals.expenseMinor;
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
                    <Text style={styles.name} numberOfLines={1}>
                      {at.account.icon ? `${at.account.icon} ` : ''}
                      {at.account.name}
                    </Text>
                    <View style={styles.netRow}>
                      <Text style={styles.netLabel}>Net </Text>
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
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>

                {/* Mini spark bars for relative I/E/T */}
                <View style={styles.sparkRow}>
                  <MiniBar
                    label="I"
                    color={moneyFlow.income.solid}
                    fraction={Math.abs(at.totals.incomeMinor) / maxFlow}
                  />
                  <MiniBar
                    label="E"
                    color={moneyFlow.expense.solid}
                    fraction={Math.abs(at.totals.expenseMinor) / maxFlow}
                  />
                  <MiniBar
                    label="T"
                    color={moneyFlow.transfer.solid}
                    fraction={Math.abs(at.totals.transferMinor) / maxFlow}
                  />
                </View>

                <View style={styles.stats}>
                  <View style={styles.statCol}>
                    <Text style={styles.microKey}>Income</Text>
                    <MoneyText
                      minor={analysisFormToCashflowDisplayMinor(
                        'income',
                        at.totals.incomeMinor,
                      )}
                      currencySymbol={currencySymbol}
                      amountDisplayFormat={amountDisplayFormat}
                      size="md"
                      numberOfLines={1}
                    />
                    <Text style={styles.microCount}>
                      {at.totals.incomeCount} txn{at.totals.incomeCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={styles.statCol}>
                    <Text style={styles.microKey}>Expense</Text>
                    <MoneyText
                      minor={analysisFormToCashflowDisplayMinor(
                        'expense',
                        at.totals.expenseMinor,
                      )}
                      currencySymbol={currencySymbol}
                      amountDisplayFormat={amountDisplayFormat}
                      size="md"
                      numberOfLines={1}
                    />
                    <Text style={styles.microCount}>
                      {at.totals.expenseCount} txn{at.totals.expenseCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={styles.statCol}>
                    <Text style={styles.microKey}>Transfer</Text>
                    <MoneyText
                      minor={analysisFormToCashflowDisplayMinor(
                        'transfer',
                        at.totals.transferMinor,
                      )}
                      currencySymbol={currencySymbol}
                      amountDisplayFormat={amountDisplayFormat}
                      size="md"
                      numberOfLines={1}
                      style={{ color: moneyFlow.transfer.solid }}
                    />
                    <Text style={styles.microCount}>
                      {at.totals.transferCount} txn{at.totals.transferCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
              </View>
            </AppPressable>
          );
        })
      )}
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
        <View style={[styles.miniFill, { width: `${pct}%`, backgroundColor: color }]} />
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
  netRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  netLabel: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  netInline: {
    fontSize: fontSize.sm,
  },
  sparkRow: { flexDirection: 'row', gap: space[8] },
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
  stats: { flexDirection: 'row', gap: space[6] },
  statCol: {
    flex: 1,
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
