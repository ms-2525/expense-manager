/**
 * Analysis tab — read-only visualization hub for existing transactions.
 */

import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '@/ui/components/AppHeader';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import { AnalysisChrome } from '@/ui/analysis/AnalysisChrome';
import { AnalysisOverview } from '@/ui/analysis/AnalysisOverview';
import { AnalysisMatrix } from '@/ui/analysis/AnalysisMatrix';
import { AnalysisTrends } from '@/ui/analysis/AnalysisTrends';
import { AnalysisCalendar } from '@/ui/analysis/AnalysisCalendar';
import { AnalysisCompare } from '@/ui/analysis/AnalysisCompare';
import { AnalysisReportGallery } from '@/ui/analysis/AnalysisReportGallery';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import { useAnalysis, type AnalysisReportId } from '@/ui/analysis/useAnalysis';
import { formatMoneyMinor } from '@/domain/money';

export default function AnalysisTabScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const analysis = useAnalysis();
  const { state, data, scopedLines } = analysis;

  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetSubtitle, setSheetSubtitle] = useState('');
  const [sheetTxns, setSheetTxns] = useState<{ title: string; sub?: string; amt: number; date?: string }[]>([]);

  const openSheet = (title: string, subtitle: string, lines: typeof scopedLines) => {
    const cs = data.currencySymbol;
    const txns = lines.slice(0, 20).map((l) => {
      const amt = l.type === 'expense' ? -l.amountMinor : l.amountMinor;
      const catSub = [l.categoryName, l.subcategoryName].filter(Boolean).join(' · ');
      return {
        title: l.remarks || catSub || l.type,
        sub: `${l.type} · ${l.accountName || ''}`,
        amt,
        date: l.transactionDate,
      };
    });
    setSheetTitle(title);
    setSheetSubtitle(subtitle);
    setSheetTxns(txns);
    setSheetVisible(true);
  };

  const handleCellPress = (cat: string, sub: string | null, period: string) => {
    const periodData = data.window.periods.find((p) => p.label === period);
    if (!periodData) return;
    const matching = scopedLines.filter(
      (l) =>
        l.type === state.flow &&
        l.categoryName === cat &&
        (sub ? l.subcategoryName === sub : true) &&
        l.transactionDate >= periodData.startIso &&
        l.transactionDate <= periodData.endIso,
    );
    openSheet(`${cat}${sub ? ' · ' + sub : ''}`, `${state.flow} · ${period} · ${state.accountName}`, matching);
  };

  const handleDayPress = (day: number) => {
    const iso = `${String(state.calYear).padStart(4, '0')}-${String(state.calMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const matching = scopedLines.filter((l) => l.transactionDate === iso);
    openSheet(`${data.window.periods[0].label} · day ${day}`, 'E / I / T for this day', matching);
  };

  // Window hint
  const windowHint = `Last 4 ${state.grain}s · newest → oldest · ${data.window.periods[3].range} … ${data.window.periods[0].range}`;

  // All account names
  const accountNames = ['All accounts', ...data.accounts.map((a) => a.name)];

  // Render report body
  const renderReport = () => {
    if (!state.reportId) return null;

    switch (state.reportId) {
      case 'categories':
        return <AnalysisMatrix state={state} data={data} matrix={analysis.matrix} onCellPress={handleCellPress} />;
      case 'trends':
        return <AnalysisTrends data={data} trendSeries={analysis.trendSeries} />;
      case 'accounts':
        return (
          <AnalysisOverview
            state={state}
            data={data}
            overviewTotals={analysis.overviewTotals}
            accountTotals={analysis.accountTotals}
            topCategories={analysis.topCategories}
            topChanges={analysis.topChanges}
            openReport={analysis.openReport}
            openAccountCats={analysis.openAccountCats}
            setTypeFilter={analysis.setTypeFilter}
            reload={analysis.reload}
          />
        );
      case 'tags':
        return (
          <View style={styles.rankContainer}>
            <Text style={styles.sectionTitle}>Tags</Text>
            {analysis.rankedByField.tags.map((t, i) => (
              <View key={t.name} style={[styles.rankRow, i < analysis.rankedByField.tags.length - 1 && styles.rankBorder]}>
                <Text style={styles.rankName}>{t.name}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${(t.amt / Math.max(...analysis.rankedByField.tags.map((r) => r.amt), 1)) * 100}%` as any }]} />
                </View>
                <Text style={styles.rankAmt}>{formatMoneyMinor(t.amt, data.currencySymbol).text}</Text>
              </View>
            ))}
          </View>
        );
      case 'payees':
        return (
          <View style={styles.rankContainer}>
            <Text style={styles.sectionTitle}>Payees</Text>
            {analysis.rankedByField.payees.map((t, i) => (
              <View key={t.name} style={[styles.rankRow, i < analysis.rankedByField.payees.length - 1 && styles.rankBorder]}>
                <Text style={styles.rankName}>{t.name}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, styles.barExpense, { width: `${(t.amt / Math.max(...analysis.rankedByField.payees.map((r) => r.amt), 1)) * 100}%` as any }]} />
                </View>
                <Text style={[styles.rankAmt, { color: colors.moneyNegative }]}>{formatMoneyMinor(t.amt, data.currencySymbol).text}</Text>
              </View>
            ))}
          </View>
        );
      case 'modes':
        return (
          <View style={styles.rankContainer}>
            <Text style={styles.sectionTitle}>Payment modes</Text>
            {analysis.rankedByField.modes.map((t, i) => (
              <View key={t.name} style={[styles.rankRow, i < analysis.rankedByField.modes.length - 1 && styles.rankBorder]}>
                <Text style={styles.rankName}>{t.name}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, styles.barExpense, { width: `${(t.amt / Math.max(...analysis.rankedByField.modes.map((r) => r.amt), 1)) * 100}%` as any }]} />
                </View>
                <Text style={[styles.rankAmt, { color: colors.moneyNegative }]}>{formatMoneyMinor(t.amt, data.currencySymbol).text}</Text>
              </View>
            ))}
          </View>
        );
      case 'top':
        return (
          <View style={styles.rankContainer}>
            <Text style={styles.sectionTitle}>
              Top spends <Text style={styles.sectionSub}>largest transactions · {data.window.periods[0].label} · {data.window.periods[0].range}</Text>
            </Text>
            {analysis.topSpends.map((t, i) => (
              <View key={t.transactionId} style={[styles.rankRow, i < analysis.topSpends.length - 1 && styles.rankBorder]}>
                <View style={styles.rankMeta}>
                  <Text style={styles.rankName}>{t.remarks || `${t.categoryName || 'Unknown'}${t.subcategoryName ? ' · ' + t.subcategoryName : ''}`}</Text>
                  <Text style={styles.rankSub}>{t.type} · {t.accountName || ''} · {t.transactionDate}</Text>
                </View>
                <Text style={[styles.rankAmt, { color: colors.moneyNegative }]}>{formatMoneyMinor(t.amountMinor, data.currencySymbol).text}</Text>
              </View>
            ))}
          </View>
        );
      case 'cashflow':
        return (
          <AnalysisCalendar
            calYear={state.calYear}
            calMonth={state.calMonth}
            calCells={analysis.calCells}
            canPrev
            canNext
            onPrev={() => analysis.stepCalMonth(-1)}
            onNext={() => analysis.stepCalMonth(1)}
            onDayPress={handleDayPress}
            currencySymbol={data.currencySymbol}
          />
        );
      case 'transfers':
        return (
          <View style={styles.rankContainer}>
            <Text style={styles.sectionTitle}>Transfers</Text>
            <Text style={styles.sectionHint}>
              {state.accountId === null
                ? 'All accounts → ₹0 (moves cancel at portfolio level)'
                : `Transfer volume for ${state.accountName}`}
            </Text>
          </View>
        );
      case 'compare':
        return (
          <AnalysisCompare
            state={state}
            data={data}
            compareRows={analysis.compareRows}
            setCompare={analysis.setCompare}
          />
        );
      default:
        return null;
    }
  };

  if (data.loading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader title="Analysis" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (data.error && !data.accounts.length) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader title="Analysis" />
        <View style={styles.centered}>
          <Text style={styles.errorText}>{data.error}</Text>
          <AppPressable onPress={() => void analysis.reload()}>
            <Text style={styles.retryBtn}>Try again</Text>
          </AppPressable>
        </View>
      </Screen>
    );
  }

  const showFlow =
    (state.screen === 'report' && ['categories', 'tags', 'payees', 'modes', 'top'].includes(state.reportId ?? '')) ||
    state.screen === 'account-cats';

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader title="Analysis" />
      <AnalysisChrome
        state={state}
        accountNames={accountNames}
        setGrain={analysis.setGrain}
        setAccount={analysis.setAccount}
        setFlow={analysis.setFlow}
        showFlow={showFlow}
        windowHint={windowHint}
      />

      {state.screen === 'overview' ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
        >
          <AnalysisOverview
            state={state}
            data={data}
            overviewTotals={analysis.overviewTotals}
            accountTotals={analysis.accountTotals}
            topCategories={analysis.topCategories}
            topChanges={analysis.topChanges}
            openReport={analysis.openReport}
            openAccountCats={analysis.openAccountCats}
            setTypeFilter={analysis.setTypeFilter}
            reload={analysis.reload}
          />
          <AnalysisReportGallery openReport={analysis.openReport} />
        </ScrollView>
      ) : state.screen === 'account-cats' ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
        >
          <View style={styles.backRow}>
            <AppPressable onPress={analysis.goBack}>
              <Text style={styles.backBtn}>‹ Accounts</Text>
            </AppPressable>
          </View>
          <Text style={styles.reportTitle}>{state.focusAccountName}</Text>
          <AnalysisMatrix state={state} data={data} matrix={analysis.matrix} onCellPress={handleCellPress} />
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
        >
          <View style={styles.backRow}>
            <AppPressable onPress={analysis.goBack}>
              <Text style={styles.backBtn}>‹ Overview</Text>
            </AppPressable>
          </View>
          {state.reportId && (
            <Text style={styles.reportTitle}>
              {REPORT_TITLES[state.reportId] ?? state.reportId}
            </Text>
          )}
          {renderReport()}
        </ScrollView>
      )}

      <AnalysisTransactionSheet
        visible={sheetVisible}
        title={sheetTitle}
        subtitle={sheetSubtitle}
        transactions={sheetTxns}
        onClose={() => setSheetVisible(false)}
      />
    </Screen>
  );
}

const REPORT_TITLES: Record<AnalysisReportId, string> = {
  categories: 'Categories',
  trends: 'Trends',
  accounts: 'Accounts',
  tags: 'Tags',
  payees: 'Payees',
  modes: 'Payment modes',
  top: 'Top spends',
  cashflow: 'Cash-flow calendar',
  transfers: 'Transfers',
  compare: 'Compare periods',
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[24],
  },
  errorText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[12],
  },
  retryBtn: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.primaryBright,
  },
  backRow: {
    paddingHorizontal: space[12],
    paddingTop: space[4],
    marginBottom: space[4],
  },
  backBtn: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.primaryBright,
  },
  reportTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
    color: colors.textPrimary,
    paddingHorizontal: space[12],
    marginBottom: space[8],
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: space[8],
  },
  sectionSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    textTransform: 'none',
    letterSpacing: 0,
  },
  sectionHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[12],
  },
  rankContainer: {
    paddingHorizontal: space[12],
    paddingTop: space[4],
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[10],
    gap: space[8],
  },
  rankBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  rankName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    width: 100,
  },
  rankMeta: {
    width: 100,
  },
  rankSub: {
    fontFamily: fonts.regular,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },
  barTrack: {
    flex: 1,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  barExpense: {
    backgroundColor: colors.moneyNegative,
  },
  rankAmt: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    width: 70,
    textAlign: 'right',
  },
});
