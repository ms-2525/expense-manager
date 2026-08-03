import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisTotals, CategoryRankEntry } from '@/domain/analysis';
import { formatMoneyMinor, type AmountDisplayFormat } from '@/domain/money';
import type { Account } from '@/storage/local';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import { AnalysisCategoryChart } from './AnalysisCategoryChart';

type TypeFilter = 'ie' | 'income' | 'expense' | 'transfer';

type Props = {
  overviewTotals: AnalysisTotals;
  accountTotals: { account: Account; totals: AnalysisTotals }[];
  topCategories: CategoryRankEntry[];
  topChanges: (CategoryRankEntry & { priorAmountMinor: number; deltaMinor: number })[];
  typeFilter: TypeFilter;
  setTypeFilter: (tf: TypeFilter) => void;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  periodLabel: string;
  periodRange: string;
  accountName: string;
  /** null when type filter is Transfer (no category rankings). */
  rankingFlow: 'expense' | 'income' | null;
  openAccountCats: (account: Account) => void;
};

const TYPE_CHIPS: { id: TypeFilter; label: string }[] = [
  { id: 'ie', label: 'I + E' },
  { id: 'income', label: 'Income' },
  { id: 'expense', label: 'Expense' },
  { id: 'transfer', label: 'Transfer' },
];

export function AnalysisOverview(props: Props) {
  const {
    overviewTotals,
    accountTotals,
    topCategories,
    topChanges,
    typeFilter,
    setTypeFilter,
    currencySymbol,
    amountDisplayFormat,
    periodLabel,
    periodRange,
    accountName,
    rankingFlow,
    openAccountCats,
  } = props;

  const netMinor = overviewTotals.incomeMinor - overviewTotals.expenseMinor;
  const catLabel = rankingFlow === 'income' ? 'income' : 'expense';

  return (
    <View style={styles.container}>
      {/* Summary cards — match Home widget wells */}
      <View style={styles.statsRow}>
        <View style={styles.statWell}>
          <Text style={styles.statKey}>Income</Text>
          <MoneyText
            minor={overviewTotals.incomeMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            size="md"
            numberOfLines={1}
            style={styles.statAmount}
          />
          <Text style={styles.statCount}>
            {overviewTotals.incomeCount} txn{overviewTotals.incomeCount !== 1 ? 's' : ''}
          </Text>
        </View>
        <View style={styles.statWell}>
          <Text style={styles.statKey}>Expense</Text>
          <MoneyText
            minor={-overviewTotals.expenseMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            size="md"
            numberOfLines={1}
            style={styles.statAmount}
          />
          <Text style={styles.statCount}>
            {overviewTotals.expenseCount} txn{overviewTotals.expenseCount !== 1 ? 's' : ''}
          </Text>
        </View>
        <View style={styles.statWell}>
          <Text style={styles.statKey}>Transfer</Text>
          <MoneyText
            minor={overviewTotals.transferMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            size="md"
            numberOfLines={1}
            style={[styles.statAmount, { color: moneyFlow.transfer.solid }]}
          />
          <Text style={styles.statCount}>
            {overviewTotals.transferCount} txn{overviewTotals.transferCount !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <View style={[styles.statWell, styles.netWell]}>
        <Text style={styles.statKey}>Net (I − E) · transfers never mixed in</Text>
        <MoneyText
          minor={netMinor}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          size="md"
          numberOfLines={1}
          style={styles.statAmountLeft}
        />
        <Text style={styles.statHint}>
          {periodRange} · {accountName}
        </Text>
      </View>

      {/* Type filter chips — shapes ranked lists only */}
      <View style={styles.chipRow}>
        {TYPE_CHIPS.map((c) => {
          const on = typeFilter === c.id;
          return (
            <AppPressable
              key={c.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.chip, on && styles.chipOn]}
              onPress={() => setTypeFilter(c.id)}
            >
              <Text style={[styles.chipLabel, on && styles.chipLabelOn]}>{c.label}</Text>
            </AppPressable>
          );
        })}
      </View>

      {/* Top categories chart */}
      {rankingFlow ? (
        <View style={styles.section}>
          {topCategories.length === 0 ? (
            <>
              <Text style={styles.sectionTitle}>Top 5 {catLabel} categories</Text>
              <Subtext style={styles.emptyPad}>No {catLabel} categories in this period.</Subtext>
            </>
          ) : (
            <AnalysisCategoryChart
              categories={topCategories}
              flow={rankingFlow}
              periodLabel={periodLabel}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
            />
          )}
        </View>
      ) : (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Category rankings</Text>
          <Subtext>Transfer filter has no categories — use the Transfers report.</Subtext>
        </View>
      )}

      {/* Top 5 changes */}
      {rankingFlow ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top 5 biggest changes</Text>
          <Subtext>vs prior period</Subtext>
          {topChanges.length === 0 ? (
            <Subtext style={styles.emptyPad}>No category changes to show.</Subtext>
          ) : (
            <View style={styles.rankCard}>
              {topChanges.map((c, i) => {
                const up = c.deltaMinor >= 0;
                // Expense up = worse (red); income up = better (green)
                const deltaColor =
                  rankingFlow === 'income'
                    ? up
                      ? colors.moneyPositive
                      : colors.moneyNegative
                    : up
                      ? colors.moneyNegative
                      : colors.moneyPositive;
                const deltaText = formatMoneyMinor(
                  Math.abs(c.deltaMinor),
                  currencySymbol,
                  amountDisplayFormat,
                ).text;
                return (
                  <View
                    key={c.categoryId}
                    style={[styles.rankRow, i < topChanges.length - 1 && styles.rankBorder]}
                  >
                    <Text style={styles.rankPos}>{i + 1}</Text>
                    <View style={styles.rankMeta}>
                      <Text style={styles.rankName} numberOfLines={1}>
                        {c.categoryIcon ? `${c.categoryIcon}  ` : ''}
                        {c.categoryName}
                      </Text>
                      <Subtext>{up ? 'up' : 'down'} vs prior</Subtext>
                    </View>
                    <Text style={[styles.rankDelta, { color: deltaColor }]}>
                      {up ? '↑' : '↓'} {deltaText}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : null}

      {/* Accounts */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Accounts</Text>
        <Subtext>All · tap a card → categories for that account</Subtext>
        {accountTotals.map((at) => (
          <AppPressable
            key={at.account.id}
            accessibilityRole="button"
            accessibilityLabel={`${at.account.name}, open categories`}
            onPress={() => openAccountCats(at.account)}
            style={styles.acctCardOuter}
          >
            <GradientSurface variant="custom" borderRadius={radii.md} style={styles.acctCard}>
              <View style={styles.acctHead}>
                <Text style={styles.acctName} numberOfLines={1}>
                  {at.account.name}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
              <View style={styles.acctStats}>
                <View style={styles.acctStatCol}>
                  <Text style={styles.microKey}>Income</Text>
                  <MoneyText
                    minor={at.totals.incomeMinor}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    size="md"
                    numberOfLines={1}
                  />
                  <Text style={styles.microCount}>{at.totals.incomeCount}</Text>
                </View>
                <View style={styles.acctStatCol}>
                  <Text style={styles.microKey}>Expense</Text>
                  <MoneyText
                    minor={-at.totals.expenseMinor}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    size="md"
                    numberOfLines={1}
                  />
                  <Text style={styles.microCount}>{at.totals.expenseCount}</Text>
                </View>
                <View style={styles.acctStatCol}>
                  <Text style={styles.microKey}>Transfer</Text>
                  <MoneyText
                    minor={at.totals.transferMinor}
                    currencySymbol={currencySymbol}
                    amountDisplayFormat={amountDisplayFormat}
                    size="md"
                    numberOfLines={1}
                    style={{ color: moneyFlow.transfer.solid }}
                  />
                  <Text style={styles.microCount}>{at.totals.transferCount}</Text>
                </View>
              </View>
            </GradientSurface>
          </AppPressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space[8] },
  statsRow: { flexDirection: 'row', gap: space[6], marginTop: space[4] },
  statWell: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[10],
    paddingHorizontal: space[8],
    alignItems: 'center',
  },
  statKey: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    marginBottom: space[0],
    textAlign: 'center',
  },
  statAmount: { width: '100%', textAlign: 'center' },
  statAmountLeft: { width: '100%', textAlign: 'left' },
  statCount: {
    marginTop: space[0],
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  netWell: {
    width: '100%',
    flex: undefined,
    alignItems: 'flex-start',
  },
  statHint: {
    marginTop: space[2],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  chipRow: { flexDirection: 'row', gap: space[6], marginTop: space[4], flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: space[12],
    paddingVertical: space[8],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  chipOn: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryGlow,
  },
  chipLabel: { fontFamily: fonts.semibold, fontSize: fontSize.sm, color: colors.textMuted },
  chipLabelOn: { color: colors.primaryBright },

  section: { marginTop: space[8] },
  sectionTitle: { ...textStyles.titleAboveSubtext },
  emptyPad: { paddingVertical: space[8] },

  rankCard: {
    marginTop: space[6],
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[4],
    paddingHorizontal: space[10],
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[10],
    gap: space[10],
  },
  rankBorder: { borderBottomWidth: 1, borderBottomColor: colors.stroke },
  rankPos: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    width: 20,
  },
  rankMeta: { flex: 1, minWidth: 0 },
  rankName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  rankAmt: { fontFamily: fonts.semibold },
  rankDelta: { fontFamily: fonts.bold, fontSize: fontSize.sm },

  acctCardOuter: { marginTop: space[4] },
  acctCard: { gap: space[6], paddingHorizontal: space[10], paddingVertical: space[10] },
  acctHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  acctName: { ...textStyles.titleAboveSubtext, flex: 1 },
  acctStats: { flexDirection: 'row', gap: space[6] },
  acctStatCol: {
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
