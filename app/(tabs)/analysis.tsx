import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppHeader } from '@/ui/components/AppHeader';
import { AppPressable } from '@/ui/components/AppPressable';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space, textStyles } from '@/ui/theme/tokens';

import { AnalysisChrome } from '@/ui/analysis/AnalysisChrome';
import { AnalysisOverview } from '@/ui/analysis/AnalysisOverview';
import { AnalysisMatrix } from '@/ui/analysis/AnalysisMatrix';
import { AnalysisTrends } from '@/ui/analysis/AnalysisTrends';
import { AnalysisCalendar } from '@/ui/analysis/AnalysisCalendar';
import { AnalysisCompare } from '@/ui/analysis/AnalysisCompare';
import { AnalysisReportGallery } from '@/ui/analysis/AnalysisReportGallery';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import { useAnalysis, type AnalysisReportId } from '@/ui/analysis/useAnalysis';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';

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

export default function AnalysisTabScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const analysis = useAnalysis();
  const { state, data, scopedLines } = analysis;

  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetSubtitle, setSheetSubtitle] = useState('');
  const [sheetTxns, setSheetTxns] = useState<{ title: string; sub?: string; amt: number }[]>([]);

  const openSheet = (title: string, subtitle: string, matchingLines: typeof scopedLines) => {
    const txns = matchingLines.slice(0, 20).map((l) => {
      const catSub = [l.categoryName, l.subcategoryName].filter(Boolean).join(' · ');
      return {
        title: l.remarks || catSub || l.type,
        sub: `${l.type} · ${l.accountName || ''} · ${l.transactionDate}`,
        amt: l.type === 'expense' ? -l.amountMinor : l.amountMinor,
      };
    });
    setSheetTitle(title);
    setSheetSubtitle(subtitle);
    setSheetTxns(txns);
    setSheetVisible(true);
  };

  const handleCellPress = (cat: string, sub: string | null, periodLabel: string) => {
    const periodData = data.window.periods.find((p) => p.label === periodLabel);
    if (!periodData) return;
    const matching = scopedLines.filter(
      (l) =>
        l.type === state.flow &&
        l.categoryName === cat &&
        (sub ? l.subcategoryName === sub : true) &&
        l.transactionDate >= periodData.startIso &&
        l.transactionDate <= periodData.endIso,
    );
    openSheet(`${cat}${sub ? ' · ' + sub : ''}`, `${state.flow} · ${periodLabel} · ${state.accountName}`, matching);
  };

  const handleDayPress = (day: number) => {
    const iso = `${String(state.calYear).padStart(4, '0')}-${String(state.calMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const matching = scopedLines.filter((l) => l.transactionDate === iso);
    openSheet(`${data.window.periods[0].label} · day ${day}`, 'E / I / T for this day', matching);
  };

  const accountNames = ['All accounts', ...data.accounts.map((a) => a.name)];
  const showFlow =
    (state.screen === 'report' && ['categories', 'tags', 'payees', 'modes', 'top'].includes(state.reportId ?? '')) ||
    state.screen === 'account-cats';

  // Ranked lists (tags, payees, modes)
  const renderRankedReport = (items: { name: string; amt: number }[], title: string) => {
    const maxAmt = Math.max(...items.map((i) => i.amt), 1);
    return (
      <View style={localStyles.rankContainer}>
        <Text style={localStyles.rankTitle}>{title}</Text>
        {items.length === 0 ? (
          <Subtext style={localStyles.emptyText}>No data for this window.</Subtext>
        ) : (
          <GradientSurface variant="custom" borderRadius={14} style={localStyles.rankCard}>
            {items.map((item, i) => (
              <View key={item.name} style={[localStyles.rankRow, i < items.length - 1 && localStyles.rankBorder]}>
                <Text style={localStyles.rankPos}>{i + 1}</Text>
                <View style={localStyles.rankMeta}>
                  <Text style={localStyles.rankName}>{item.name}</Text>
                  <View style={localStyles.rankBarTrack}>
                    <View style={[localStyles.rankBarFill, { width: `${(item.amt / maxAmt) * 100}%` as any }]} />
                  </View>
                </View>
                <MoneyText minor={item.amt} currencySymbol={data.currencySymbol} amountDisplayFormat={data.amountDisplayFormat as any} size="md" numberOfLines={1} style={localStyles.rankVal} />
              </View>
            ))}
          </GradientSurface>
        )}
      </View>
    );
  };

  const renderReport = () => {
    if (!state.reportId) return null;
    switch (state.reportId) {
      case 'categories':
        return <AnalysisMatrix matrix={analysis.matrix} data={data} flow={state.flow} onCellPress={handleCellPress} />;
      case 'trends':
        return <AnalysisTrends trendSeries={analysis.trendSeries} data={data} />;
      case 'accounts':
        return (
          <AnalysisOverview
            overviewTotals={analysis.overviewTotals}
            accountTotals={analysis.accountTotals}
            topCategories={analysis.topCategories}
            topChanges={analysis.topChanges}
            typeFilter={state.typeFilter}
            setTypeFilter={analysis.setTypeFilter}
            currencySymbol={data.currencySymbol}
            amountDisplayFormat={data.amountDisplayFormat}
            periodLabel={data.window.periods[0].label}
            periodRange={data.window.periods[0].range}
            accountName={state.accountName}
            flow={state.flow}
            openReport={analysis.openReport}
            openAccountCats={analysis.openAccountCats}
          />
        );
      case 'tags':
        return renderRankedReport(analysis.rankedByField.tags, 'Tags');
      case 'payees':
        return renderRankedReport(analysis.rankedByField.payees, 'Payees');
      case 'modes':
        return renderRankedReport(analysis.rankedByField.modes, 'Payment modes');
      case 'top':
        return (
          <View style={localStyles.rankContainer}>
            <Text style={localStyles.rankTitle}>
              Top spends · {data.window.periods[0].label} · {data.window.periods[0].range}
            </Text>
            {analysis.topSpends.length === 0 ? (
              <Subtext style={localStyles.emptyText}>No expenses in this period.</Subtext>
            ) : (
              <GradientSurface variant="custom" borderRadius={14} style={localStyles.rankCard}>
                {analysis.topSpends.map((t, i) => (
                  <View key={t.transactionId} style={[localStyles.rankRow, i < analysis.topSpends.length - 1 && localStyles.rankBorder]}>
                    <Text style={localStyles.rankPos}>{i + 1}</Text>
                    <View style={localStyles.rankMeta}>
                      <Text style={localStyles.rankName}>{t.remarks || [t.categoryName, t.subcategoryName].filter(Boolean).join(' · ') || 'Unknown'}</Text>
                      <Subtext>{t.type} · {t.accountName} · {t.transactionDate}</Subtext>
                    </View>
                    <MoneyText minor={t.amountMinor} currencySymbol={data.currencySymbol} amountDisplayFormat={data.amountDisplayFormat as any} size="md" numberOfLines={1} />
                  </View>
                ))}
              </GradientSurface>
            )}
          </View>
        );
      case 'cashflow':
        return (
          <AnalysisCalendar
            calYear={state.calYear}
            calMonth={state.calMonth}
            calCells={analysis.calCells}
            currencySymbol={data.currencySymbol}
            onPrev={() => analysis.stepCalMonth(-1)}
            onNext={() => analysis.stepCalMonth(1)}
            onDayPress={handleDayPress}
          />
        );
      case 'transfers':
        return (
          <View style={localStyles.rankContainer}>
            <Text style={localStyles.rankTitle}>Transfers</Text>
            <Subtext>
              {state.accountId === null
                ? 'All accounts → ₹0. Internal moves cancel at portfolio level.'
                : `Transfer volume for ${state.accountName}`}
            </Subtext>
          </View>
        );
      case 'compare':
        return (
          <AnalysisCompare
            compareRows={analysis.compareRows}
            data={data}
            compareA={state.compareA}
            compareB={state.compareB}
            setCompare={analysis.setCompare}
          />
        );
      default:
        return null;
    }
  };

  // Loading
  if (data.loading) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader title="Analysis" />
        <View style={localStyles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  // Error
  if (data.error && !data.accounts.length) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <AppHeader title="Analysis" />
        <View style={localStyles.centered}>
          <EmptyState
            icon="alert-circle-outline"
            title="Could not load analysis data"
            body={data.error}
            actionLabel="Try again"
            onAction={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader title="Analysis" />
      <AnalysisChrome
        grain={state.grain}
        accountName={state.accountName}
        accountNames={accountNames}
        flow={state.flow}
        showFlow={showFlow}
        onGrainChange={analysis.setGrain}
        onAccountChange={analysis.setAccount}
        onFlowChange={analysis.setFlow}
      />

      <ScrollView
        style={localStyles.flex}
        contentContainerStyle={{ paddingBottom: tabBarScrollPad }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        removeClippedSubviews={false}
      >
        {state.screen === 'overview' ? (
          <>
            <AnalysisOverview
              overviewTotals={analysis.overviewTotals}
              accountTotals={analysis.accountTotals}
              topCategories={analysis.topCategories}
              topChanges={analysis.topChanges}
              typeFilter={state.typeFilter}
              setTypeFilter={analysis.setTypeFilter}
              currencySymbol={data.currencySymbol}
              amountDisplayFormat={data.amountDisplayFormat}
              periodLabel={data.window.periods[0].label}
              periodRange={data.window.periods[0].range}
              accountName={state.accountName}
              flow={state.flow}
              openReport={analysis.openReport}
              openAccountCats={analysis.openAccountCats}
            />
            <AnalysisReportGallery openReport={analysis.openReport} />
          </>
        ) : state.screen === 'account-cats' ? (
          <>
            <View style={localStyles.backRow}>
              <AppPressable onPress={analysis.goBack}>
                <Text style={localStyles.backBtn}>‹ Accounts</Text>
              </AppPressable>
            </View>
            <Text style={localStyles.reportTitle}>{state.focusAccountName}</Text>
            <AnalysisMatrix matrix={analysis.matrix} data={data} flow={state.flow} onCellPress={handleCellPress} />
          </>
        ) : (
          <>
            <View style={localStyles.backRow}>
              <AppPressable onPress={analysis.goBack}>
                <Text style={localStyles.backBtn}>‹ Overview</Text>
              </AppPressable>
            </View>
            {state.reportId && <Text style={localStyles.reportTitle}>{REPORT_TITLES[state.reportId]}</Text>}
            {renderReport()}
          </>
        )}
      </ScrollView>

      <AnalysisTransactionSheet
        visible={sheetVisible}
        title={sheetTitle}
        subtitle={sheetSubtitle}
        currencySymbol={data.currencySymbol}
        amountDisplayFormat={data.amountDisplayFormat}
        transactions={sheetTxns}
        onClose={() => setSheetVisible(false)}
      />
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  backRow: { paddingHorizontal: space[12], paddingTop: space[4], marginBottom: space[4] },
  backBtn: { fontFamily: fonts.semibold, fontSize: fontSize.md, color: colors.primaryBright },
  reportTitle: { ...textStyles.titleAboveSubtext, paddingHorizontal: space[12], marginBottom: space[8], fontSize: fontSize['2xl'] },

  rankContainer: { paddingHorizontal: space[12], paddingTop: space[4], gap: space[6] },
  rankTitle: { ...textStyles.titleAboveSubtext },
  emptyText: { paddingVertical: space[12] },
  rankCard: { paddingVertical: space[4], paddingHorizontal: space[10] },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[10],
    gap: space[10],
  },
  rankBorder: { borderBottomWidth: 1, borderBottomColor: colors.stroke },
  rankPos: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: colors.textMuted, width: 22 },
  rankMeta: { flex: 1 },
  rankName: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.textPrimary },
  rankBarTrack: { height: 4, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 999, overflow: 'hidden', marginTop: space[4] },
  rankBarFill: { height: '100%', borderRadius: 999, backgroundColor: colors.primary },
  rankVal: { fontFamily: fonts.semibold },
});
