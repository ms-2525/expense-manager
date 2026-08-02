import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import { MotionView } from '@/ui/motion';
import { useAnalysis } from './useAnalysis';
import { colors, fonts, fontSize, moneyFlow, radii, space, textStyles } from '@/ui/theme/tokens';
import type { AnalysisTotals } from '@/domain/analysis/lines';
import type { CategoryRankEntry } from '@/domain/analysis';
import type { Account } from '@/storage/local';

type Props = {
  overviewTotals: AnalysisTotals;
  accountTotals: { account: Account; totals: AnalysisTotals }[];
  topCategories: CategoryRankEntry[];
  topChanges: (CategoryRankEntry & { priorAmountMinor: number; deltaMinor: number })[];
  typeFilter: string;
  setTypeFilter: ReturnType<typeof useAnalysis>['setTypeFilter'];
  currencySymbol: string;
  amountDisplayFormat: string;
  periodLabel: string;
  periodRange: string;
  accountName: string;
  flow: 'expense' | 'income';
  openReport: ReturnType<typeof useAnalysis>['openReport'];
  openAccountCats: ReturnType<typeof useAnalysis>['openAccountCats'];
};

const TYPE_CHIPS = [
  { id: 'ie', label: 'I + E' },
  { id: 'income', label: 'Income' },
  { id: 'expense', label: 'Expense' },
  { id: 'transfer', label: 'Transfer' },
] as const;

export function AnalysisOverview(props: Props) {
  const {
    overviewTotals, accountTotals, topCategories, topChanges,
    typeFilter, setTypeFilter, currencySymbol, amountDisplayFormat,
    periodLabel, periodRange, accountName, flow,
    openReport, openAccountCats,
  } = props;

  const cs = currencySymbol;
  const af = amountDisplayFormat as any;
  const netMinor = overviewTotals.incomeMinor - overviewTotals.expenseMinor;
  const allAccts = accountName === 'All accounts';

  return (
    <View style={styles.container}>
      {/* Summary cards row — same pattern as Home widget stat cols */}
      <View style={styles.statsRow}>
        <View style={styles.statWell}>
          <Text style={styles.statKey}>Income</Text>
          <MoneyText minor={overviewTotals.incomeMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.statAmount} />
          <Text style={styles.statCount}>{overviewTotals.incomeCount} txn{overviewTotals.incomeCount !== 1 ? 's' : ''}</Text>
        </View>
        <View style={styles.statWell}>
          <Text style={styles.statKey}>Expense</Text>
          <MoneyText minor={overviewTotals.expenseMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.statAmount} />
          <Text style={styles.statCount}>{overviewTotals.expenseCount} txn{overviewTotals.expenseCount !== 1 ? 's' : ''}</Text>
        </View>
        <View style={styles.statWell}>
          <Text style={styles.statKey}>Transfer</Text>
          <MoneyText minor={overviewTotals.transferMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={[styles.statAmount, { color: colors.textMuted }]} />
          <Text style={styles.statCount}>{overviewTotals.transferCount} txn{overviewTotals.transferCount !== 1 ? 's' : ''}</Text>
        </View>
      </View>

      {/* Net row */}
      <View style={[styles.statWell, styles.netWell]}>
        <Text style={styles.statKey}>Net (I − E) · transfers never mixed in</Text>
        <MoneyText minor={netMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} style={styles.statAmount} />
        <Text style={styles.statHint}>{periodRange} · {accountName}</Text>
      </View>

      {/* Type filter chips */}
      <View style={styles.chipRow}>
        {TYPE_CHIPS.map((c) => (
          <AppPressable
            key={c.id}
            style={[styles.chip, typeFilter === c.id && styles.chipOn]}
            onPress={() => setTypeFilter(c.id as any)}
          >
            <Text style={[styles.chipLabel, typeFilter === c.id && styles.chipLabelOn]}>{c.label}</Text>
          </AppPressable>
        ))}
      </View>

      {/* Top 5 categories */}
      {topCategories.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Top 5 {typeFilter === 'income' ? 'income' : 'expense'} categories
          </Text>
          <Subtext>{periodLabel}</Subtext>
          <View style={[styles.rankCard, styles.rankCardFirst]}>
            {topCategories.map((c, i) => (
              <View key={c.categoryId} style={[styles.rankRow, i < topCategories.length - 1 && styles.rankBorder]}>
                <Text style={styles.rankPos}>{i + 1}</Text>
                <View style={styles.rankMeta}>
                  <Text style={styles.rankName}>{c.categoryIcon ? `${c.categoryIcon}  ` : ''}{c.categoryName}</Text>
                </View>
                <MoneyText
                  minor={c.amountMinor}
                  currencySymbol={cs}
                  amountDisplayFormat={af}
                  size="md"
                  style={styles.rankAmt}
                  numberOfLines={1}
                />
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Top 5 changes */}
      {topChanges.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top 5 biggest changes</Text>
          <Subtext>vs prior period</Subtext>
          <View style={styles.rankCard}>
            {topChanges.map((c, i) => (
              <View key={c.categoryId} style={[styles.rankRow, i < topChanges.length - 1 && styles.rankBorder]}>
                <Text style={styles.rankPos}>{i + 1}</Text>
                <View style={styles.rankMeta}>
                  <Text style={styles.rankName}>{c.categoryIcon ? `${c.categoryIcon}  ` : ''}{c.categoryName}</Text>
                  <Subtext>{c.deltaMinor >= 0 ? 'up' : 'down'} vs prior</Subtext>
                </View>
                <Text style={[styles.rankDelta, { color: c.deltaMinor >= 0 ? (flow === 'income' ? colors.moneyPositive : colors.moneyNegative) : (flow === 'income' ? colors.moneyNegative : colors.moneyPositive) }]}>
                  {c.deltaMinor >= 0 ? '↑' : '↓'} ₹{Math.abs(c.deltaMinor).toLocaleString('en-IN')}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Accounts section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Accounts</Text>
        <Subtext>All · tap a card → categories for that account</Subtext>
        {accountTotals.map((at, index) => (
          <MotionView key={at.account.id} index={index}>
            <AppPressable onPress={() => openAccountCats(at.account.name)} style={styles.acctCardOuter}>
              <GradientSurface variant="custom" borderRadius={radii.md} style={styles.acctCard}>
                <View style={styles.acctHead}>
                  <Text style={styles.acctName}>{at.account.name}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>
                <View style={styles.acctStats}>
                  <View style={styles.acctStatCol}>
                    <Text style={styles.microKey}>Income</Text>
                    <MoneyText minor={at.totals.incomeMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} />
                    <Text style={styles.microCount}>{at.totals.incomeCount}</Text>
                  </View>
                  <View style={styles.acctStatCol}>
                    <Text style={styles.microKey}>Expense</Text>
                    <MoneyText minor={at.totals.expenseMinor} currencySymbol={cs} amountDisplayFormat={af} size="md" numberOfLines={1} />
                    <Text style={styles.microCount}>{at.totals.expenseCount}</Text>
                  </View>
                  <View style={styles.acctStatCol}>
                    <Text style={styles.microKey}>Transfer</Text>
                    <Text style={[styles.microVal, { color: colors.textMuted }]}>₹{Math.abs(at.totals.transferMinor).toLocaleString('en-IN')}</Text>
                    <Text style={styles.microCount}>{at.totals.transferCount}</Text>
                  </View>
                </View>
              </GradientSurface>
            </AppPressable>
          </MotionView>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: space[12], gap: space[8] },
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
  chipRow: { flexDirection: 'row', gap: space[6], marginTop: space[4] },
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
    borderColor: 'rgba(28, 108, 255, 0.45)',
  },
  chipLabel: { fontFamily: fonts.semibold, fontSize: fontSize.sm, color: colors.textMuted },
  chipLabelOn: { color: colors.primaryBright },

  section: { marginTop: space[8] },
  sectionTitle: { ...textStyles.titleAboveSubtext },

  rankCard: {
    marginTop: space[6],
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    paddingVertical: space[4],
    paddingHorizontal: space[10],
  },
  rankCardFirst: { marginTop: space[6] },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[10],
    gap: space[10],
  },
  rankBorder: { borderBottomWidth: 1, borderBottomColor: colors.stroke },
  rankPos: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: colors.textMuted, width: 20 },
  rankMeta: { flex: 1 },
  rankName: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.textPrimary },
  rankAmt: { fontFamily: fonts.semibold },
  rankDelta: { fontFamily: fonts.bold, fontSize: fontSize.sm },

  acctCardOuter: { marginTop: space[4] },
  acctCard: { gap: space[6], paddingHorizontal: space[10], paddingVertical: space[10] },
  acctHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  acctName: { ...textStyles.titleAboveSubtext },
  acctStats: { flexDirection: 'row', gap: space[6] },
  acctStatCol: {
    flex: 1,
    backgroundColor: 'rgba(0, 8, 20, 0.35)',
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
  microVal: { fontFamily: fonts.bold, fontSize: fontSize.sm, marginTop: 0 },
  microCount: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 0,
  },
});
