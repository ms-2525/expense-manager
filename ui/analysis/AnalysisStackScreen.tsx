/**
 * Shared chrome + scroll shell for Analysis stack drills
 * (report / account matrix). Route animation: root `stackMotion.push`.
 */

import { format } from 'date-fns';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import {
  analysisDateOnly,
  analysisLineCashflowMinor,
  filterAnalysisLinesForCategoryPeriod,
  filterCalendarLinesForSummary,
  lineTouchesAccount,
  sortAnalysisLinesByAmountDesc,
  type AnalysisLine,
  type CalendarSummaryKey,
} from '@/domain/analysis';
import { pad2 } from '@/domain/dates';
import { AnalysisCategoriesReport } from '@/ui/analysis/AnalysisCategoriesReport';
import { AnalysisReportBody } from '@/ui/analysis/AnalysisReportBody';
import { AnalysisScopeChrome } from '@/ui/analysis/AnalysisScopeChrome';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import { analysisFlowLabel } from '@/ui/analysis/analysisFlowLabels';
import type { AnalysisMatrixCellPress } from '@/ui/analysis/analysisMatrixCell';
import {
  analysisAccountHref,
  scopeFromAnalysisState,
} from '@/ui/analysis/analysisRoutes';
import {
  analysisScopeChromeFlags,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import { calendarTransactionSheetHost } from '@/ui/analysis/calendarSheetHost';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
import type { Account } from '@/storage/local';
import { colors, space } from '@/ui/theme/tokens';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  /** Report stack: show report body. Account stack: category matrix. */
  variant: 'report' | 'account-cats';
  reportId?: AnalysisReportId | null;
};

export function AnalysisStackScreen({
  analysis,
  variant,
  reportId,
}: Props) {
  const router = useRouter();
  const { state, data, scopedLines } = analysis;

  const [sheet, setSheet] = useState<{
    visible: boolean;
    title: string;
    /** Cash-flow day drill — profile date format + relative days from today. */
    titleDateIso: string | null;
    subtitle: string;
    transactions: AnalysisLine[];
  }>({
    visible: false,
    title: '',
    titleDateIso: null,
    subtitle: '',
    transactions: [],
  });

  const openSheet = useCallback(
    (
      title: string,
      subtitle: string,
      matchingLines: readonly AnalysisLine[],
      opts?: { titleDateIso?: string },
    ) => {
      setSheet({
        visible: true,
        title,
        titleDateIso: opts?.titleDateIso ?? null,
        subtitle,
        transactions: sortAnalysisLinesByAmountDesc(matchingLines),
      });
    },
    [],
  );

  const closeSheet = useCallback(() => {
    setSheet((s) => ({ ...s, visible: false }));
  }, []);

  const reopenSheet = useCallback(() => {
    setSheet((s) => ({ ...s, visible: true }));
  }, []);

  const [calendarLandscape, setCalendarLandscape] = useState(false);
  const restoreLandscapeRef = useRef(false);
  const { pressSheetGear } = useReopenSheetAfterManageGear(
    reopenSheet,
    closeSheet,
  );

  useFocusEffect(
    useCallback(() => {
      if (!restoreLandscapeRef.current) return;
      restoreLandscapeRef.current = false;
      setCalendarLandscape(true);
    }, []),
  );

  const openTransaction = useCallback(
    (transactionId: string) => {
      router.push(`/transactions/${transactionId}` as Href);
    },
    [router],
  );

  const openHostedTransaction = useCallback(
    (transactionId: string) => {
      restoreLandscapeRef.current = true;
      pressSheetGear(() => {
        setCalendarLandscape(false);
        router.push(`/transactions/${transactionId}` as Href);
      });
    },
    [pressSheetGear, router],
  );

  const sheetHost = calendarTransactionSheetHost(
    calendarLandscape,
    sheet.visible,
  );

  const handleCellPress = useCallback(
    (cell: AnalysisMatrixCellPress) => {
      const periodData = data.window.periods.find(
        (p) => p.label === cell.periodLabel,
      );
      if (!periodData) return;
      const source =
        variant === 'account-cats' && state.focusAccountId
          ? data.lines.filter((l) =>
              lineTouchesAccount(l, state.focusAccountId!),
            )
          : scopedLines;
      // Ids + presentation flow (same SSOT as hub subcategory sheet).
      const matching = filterAnalysisLinesForCategoryPeriod(source, {
        flow: state.flow,
        categoryId: cell.categoryId,
        subcategoryId: cell.subcategoryId,
        startIso: periodData.startIso,
        endIso: periodData.endIso,
        ...(reportId === 'investments'
          ? { investmentView: state.investmentMatrixView }
          : {}),
      });
      const scopeName =
        variant === 'account-cats' && state.focusAccountName
          ? state.focusAccountName
          : state.accountName;
      const title = cell.subcategoryName
        ? `${cell.categoryName} · ${cell.subcategoryName}`
        : cell.categoryName;
      openSheet(
        title,
        `${analysisFlowLabel(state.flow)} · ${cell.periodLabel} · ${scopeName}`,
        matching,
      );
    },
    [data.window, data.lines, scopedLines, state, openSheet, variant, reportId],
  );

  const handleDayPress = useCallback(
    (day: number) => {
      const iso = `${String(state.calYear).padStart(4, '0')}-${pad2(state.calMonth)}-${pad2(day)}`;
      // Only lines that move cash-flow for the current account scope
      // (portfolio zeros transfers — do not list them on All accounts).
      const dayLines = analysis.calendarLines.filter((l) => {
        if (analysisDateOnly(l.transactionDate) !== iso) return false;
        return analysisLineCashflowMinor(l, state.accountId) !== 0;
      });
      openSheet(iso, '', dayLines, { titleDateIso: iso });
    },
    [
      analysis.calendarLines,
      state.calYear,
      state.calMonth,
      state.accountId,
      openSheet,
    ],
  );

  const handleSummaryPress = useCallback(
    (key: CalendarSummaryKey) => {
      const matching = filterCalendarLinesForSummary(analysis.calendarLines, {
        year: state.calYear,
        month: state.calMonth,
        accountId: state.accountId,
        key,
      });
      const titles: Record<CalendarSummaryKey, string> = {
        income: 'Income',
        expense: 'Expense',
        investment: 'Investment',
        inflow: 'Inflow',
        outflow: 'Outflow',
        net: 'Net',
      };
      const monthLabel = format(
        new Date(state.calYear, state.calMonth - 1, 1),
        'MMMM yyyy',
      );
      openSheet(
        titles[key],
        `${monthLabel} · ${state.accountName}`,
        matching,
      );
    },
    [
      analysis.calendarLines,
      state.calYear,
      state.calMonth,
      state.accountId,
      state.accountName,
      openSheet,
    ],
  );

  const openAccount = useCallback(
    (account: Account) => {
      router.push(
        analysisAccountHref(
          account.id,
          account.name,
          scopeFromAnalysisState(state),
          'accounts',
        ),
      );
    },
    [router, state],
  );

  if (data.loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (data.error && !data.accounts.length) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load analysis data"
            body={data.error}
            onRetry={() => void analysis.reload()}
          />
        </View>
      </Screen>
    );
  }

  const chromeFlags = analysisScopeChromeFlags(variant, reportId);
  const renderScopeChrome = () => (
    <AnalysisScopeChrome
      analysis={analysis}
      showFlow={chromeFlags.showFlow}
      showCategory={chromeFlags.showCategory}
      showPeriodCount={chromeFlags.showPeriodCount}
      showPeriodField={chromeFlags.showPeriodField}
    />
  );

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {renderScopeChrome()}

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
      >
        {variant === 'account-cats' ? (
          <AnalysisCategoriesReport
            analysis={analysis}
            onCellPress={handleCellPress}
          />
        ) : reportId ? (
          <AnalysisReportBody
            reportId={reportId}
            analysis={analysis}
            onOpenAccount={openAccount}
            onOpenTransaction={openTransaction}
            onCellPress={handleCellPress}
            onDayPress={handleDayPress}
            onCalendarSummaryPress={handleSummaryPress}
            calendarScopeChrome={
              reportId === 'cashflow' ? renderScopeChrome() : undefined
            }
            calendarLandscape={calendarLandscape}
            onCalendarLandscapeChange={setCalendarLandscape}
            calendarLandscapePanel={
              sheetHost === 'hosted' ? (
                <AnalysisTransactionSheet
                  hosted
                  visible
                  title={sheet.title}
                  titleDateIso={sheet.titleDateIso}
                  subtitle={sheet.subtitle}
                  currencySymbol={data.currencySymbol}
                  amountDisplayFormat={data.amountDisplayFormat}
                  dateDisplayFormat={data.dateDisplayFormat}
                  transactions={sheet.transactions}
                  accountFilterId={state.accountId}
                  onClose={closeSheet}
                  onReopen={reopenSheet}
                  onPressTransaction={openHostedTransaction}
                />
              ) : undefined
            }
            onCalendarLandscapePanelDismiss={closeSheet}
          />
        ) : null}
      </ScrollView>

      <AnalysisTransactionSheet
        visible={sheetHost === 'modal'}
        title={sheet.title}
        titleDateIso={sheet.titleDateIso}
        subtitle={sheet.subtitle}
        currencySymbol={data.currencySymbol}
        amountDisplayFormat={data.amountDisplayFormat}
        dateDisplayFormat={data.dateDisplayFormat}
        transactions={sheet.transactions}
        accountFilterId={state.accountId}
        onClose={closeSheet}
        onReopen={reopenSheet}
        onPressTransaction={openTransaction}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollPad: { paddingBottom: space[24] },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
