import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
import { formatMoneyMinor } from '@/domain/money';
import { moneyColorRoleForMinor } from '@/ui/presentation';
import { AppPressable } from '@/ui/components/AppPressable';

type Props = {
  state: ReturnType<typeof useAnalysis>['state'];
  data: ReturnType<typeof useAnalysis>['data'];
  overviewTotals: ReturnType<typeof useAnalysis>['overviewTotals'];
  accountTotals: ReturnType<typeof useAnalysis>['accountTotals'];
  topCategories: ReturnType<typeof useAnalysis>['topCategories'];
  topChanges: ReturnType<typeof useAnalysis>['topChanges'];
  openReport: ReturnType<typeof useAnalysis>['openReport'];
  openAccountCats: ReturnType<typeof useAnalysis>['openAccountCats'];
  setTypeFilter: ReturnType<typeof useAnalysis>['setTypeFilter'];
  reload: ReturnType<typeof useAnalysis>['reload'];
};

function moneyColorFor(role: string): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

function moneyAbs(minor: number, symbol: string, fmt: string): string {
  return formatMoneyMinor(Math.abs(minor), symbol).text;
}

function moneySigned(minor: number, symbol: string): string {
  const formatted = formatMoneyMinor(minor, symbol);
  if (minor > 0) return `+${formatted.text}`;
  return formatted.text;
}

export function AnalysisOverview(props: Props) {
  const { state, data, overviewTotals, accountTotals, topCategories, topChanges } = props;
  const [typeFilterState, setTypeFilter] = [state.typeFilter, props.setTypeFilter] as const;
  const cs = data.currencySymbol;
  const grainWord = state.grain;
  const period0 = data.window.periods[0];

  const netMinor = overviewTotals.incomeMinor - overviewTotals.expenseMinor;
  const allAccts = state.accountId === null;

  const typeChips: { id: string; label: string }[] = [
    { id: 'ie', label: 'I + E' },
    { id: 'income', label: 'Income' },
    { id: 'expense', label: 'Expense' },
    { id: 'transfer', label: 'Transfer' },
  ];

  const filteredCats = typeFilterState === 'income'
    ? topCategories : typeFilterState === 'expense'
      ? topCategories : topCategories;

  return (
    <View style={styles.container}>
      {/* Summary cards */}
      <View style={styles.summaryGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Income</Text>
          <Text style={[styles.statValue, { color: colors.moneyPositive }]}>
            {moneyAbs(overviewTotals.incomeMinor, cs, '')}{' '}
            <Text style={styles.statCount}>({overviewTotals.incomeCount})</Text>
          </Text>
          <Text style={styles.statHint}>{period0.label}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Expense</Text>
          <Text style={[styles.statValue, { color: colors.moneyNegative }]}>
            {moneyAbs(overviewTotals.expenseMinor, cs, '')}{' '}
            <Text style={styles.statCount}>({overviewTotals.expenseCount})</Text>
          </Text>
          <Text style={styles.statHint}>{period0.label}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Transfer</Text>
          <Text style={[styles.statValue, { color: colors.textMuted }]}>
            {moneyAbs(overviewTotals.transferMinor, cs, '')}{' '}
            <Text style={styles.statCount}>({overviewTotals.transferCount})</Text>
          </Text>
          <Text style={styles.statHint}>{allAccts ? 'All accts · net 0' : period0.label}</Text>
        </View>
      </View>

      <View style={styles.netCard}>
        <Text style={styles.statLabel}>Net (I − E) · transfers never mixed in</Text>
        <Text style={[styles.statValue, { color: netMinor >= 0 ? colors.moneyPositive : colors.moneyNegative }]}>
          {moneySigned(netMinor, cs)}
        </Text>
        <Text style={styles.statHint}>{period0.range} · {state.accountName}</Text>
      </View>

      {/* Type filter chips */}
      <View style={styles.typeFilterRow}>
        {typeChips.map((c) => (
          <AppPressable
            key={c.id}
            style={[styles.typeChip, state.typeFilter === c.id && styles.typeChipOn]}
            onPress={() => props.setTypeFilter(c.id as any)}
          >
            <Text style={[styles.typeChipLabel, state.typeFilter === c.id && styles.typeChipLabelOn]}>
              {c.label}
            </Text>
          </AppPressable>
        ))}
      </View>

      {/* Top categories */}
      {filteredCats.length > 0 && (
        <>
          <Text style={styles.sectionLabel}>
            Top 5 {state.typeFilter === 'income' ? 'income' : 'expense'} categories{' '}
            <Text style={styles.sectionSub}>{period0.label}</Text>
          </Text>
          <View style={styles.rankCard}>
            {filteredCats.map((c, i) => (
              <View key={c.categoryId} style={[styles.rankRow, i < filteredCats.length - 1 && styles.rankRowBorder]}>
                <Text style={styles.rankNum}>{i + 1}</Text>
                <View style={styles.rankMeta}>
                  <Text style={styles.rankTitle}>{c.categoryIcon ? `${c.categoryIcon} ` : ''}{c.categoryName}</Text>
                </View>
                <Text style={[styles.rankAmt, { color: state.typeFilter === 'income' ? colors.moneyPositive : colors.moneyNegative }]}>
                  {moneyAbs(c.amountMinor, cs, '')}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Top changes */}
      {topChanges.length > 0 && (
        <>
          <Text style={styles.sectionLabel}>
            Top 5 biggest changes{' '}
            <Text style={styles.sectionSub}>vs prior {grainWord}</Text>
          </Text>
          <View style={styles.rankCard}>
            {topChanges.map((c, i) => (
              <View key={c.categoryId} style={[styles.rankRow, i < topChanges.length - 1 && styles.rankRowBorder]}>
                <Text style={styles.rankNum}>{i + 1}</Text>
                <View style={styles.rankMeta}>
                  <Text style={styles.rankTitle}>{c.categoryIcon ? `${c.categoryIcon} ` : ''}{c.categoryName}</Text>
                  <Text style={styles.rankSub}>{c.deltaMinor >= 0 ? 'up' : 'down'} vs prior</Text>
                </View>
                <Text style={[styles.rankAmt, { color: c.deltaMinor >= 0 ? (state.typeFilter === 'income' ? colors.moneyPositive : colors.moneyNegative) : (state.typeFilter === 'income' ? colors.moneyNegative : colors.moneyPositive) }]}>
                  {c.deltaMinor >= 0 ? '↑' : '↓'} {moneyAbs(c.deltaMinor, cs, '')}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* All account cards */}
      <Text style={styles.sectionLabel}>
        Accounts <Text style={styles.sectionSub}>all · tap → categories for that account</Text>
      </Text>
      {accountTotals.map((at) => (
        <AppPressable
          key={at.account.id}
          style={styles.acctCard}
          onPress={() => props.openAccountCats(at.account.name)}
        >
          <Text style={styles.acctName}>{at.account.name}</Text>
          <View style={styles.acctMiniGrid}>
            <View>
              <Text style={styles.miniLabel}>Income</Text>
              <Text style={[styles.miniVal, { color: colors.moneyPositive }]}>
                {moneyAbs(at.totals.incomeMinor, cs, '')}{' '}
                <Text style={styles.miniCount}>({at.totals.incomeCount})</Text>
              </Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>Expense</Text>
              <Text style={[styles.miniVal, { color: colors.moneyNegative }]}>
                {moneyAbs(at.totals.expenseMinor, cs, '')}{' '}
                <Text style={styles.miniCount}>({at.totals.expenseCount})</Text>
              </Text>
            </View>
            <View>
              <Text style={styles.miniLabel}>Transfer</Text>
              <Text style={[styles.miniVal, { color: colors.textMuted }]}>
                {moneyAbs(at.totals.transferMinor, cs, '')}{' '}
                <Text style={styles.miniCount}>({at.totals.transferCount})</Text>
              </Text>
            </View>
          </View>
          <Text style={styles.acctHint}>View categories for this account ›</Text>
        </AppPressable>
      ))}
    </View>
  );
}

const cardBg = colors.surface;
const cardBorder = colors.stroke;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: space[12],
    paddingTop: space[10],
    gap: space[8],
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: space[8],
  },
  statCard: {
    flex: 1,
    backgroundColor: cardBg,
    borderWidth: 1,
    borderColor: cardBorder,
    borderRadius: radii.card,
    padding: space[12],
  },
  statLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  statValue: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.lg,
    marginTop: space[4],
  },
  statCount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  statHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: space[4],
    lineHeight: 14,
  },
  netCard: {
    backgroundColor: cardBg,
    borderWidth: 1,
    borderColor: cardBorder,
    borderRadius: radii.card,
    padding: space[12],
  },
  typeFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
  },
  typeChip: {
    paddingHorizontal: space[10],
    paddingVertical: space[6],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  typeChipOn: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.45)',
  },
  typeChipLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
  },
  typeChipLabelOn: {
    color: colors.primaryBright,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: space[6],
  },
  sectionSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  rankCard: {
    backgroundColor: cardBg,
    borderWidth: 1,
    borderColor: cardBorder,
    borderRadius: radii.card,
    paddingVertical: space[6],
    paddingHorizontal: space[10],
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[8],
    gap: space[8],
  },
  rankRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: cardBorder,
  },
  rankNum: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    width: 22,
  },
  rankMeta: {
    flex: 1,
  },
  rankTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  rankSub: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  rankAmt: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.sm,
  },
  acctCard: {
    backgroundColor: cardBg,
    borderWidth: 1,
    borderColor: cardBorder,
    borderRadius: radii.card,
    padding: space[12],
  },
  acctName: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  acctMiniGrid: {
    flexDirection: 'row',
    gap: space[12],
    marginTop: space[8],
  },
  miniLabel: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    color: colors.textMuted,
  },
  miniVal: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.sm,
    marginTop: space[2],
  },
  miniCount: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    color: colors.textMuted,
  },
  acctHint: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.primaryBright,
    marginTop: space[6],
  },
});
