/**
 * Shared chrome + scroll shell for Analysis stack drills
 * (report / account matrix). Route animation: root `stackMotion.push`.
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  InteractionManager,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  analysisWindowNewestPeriodSpan,
  formatCashbackReportRateLabel,
  nominalCashbackReportRateKey,
  rollupCashbackByNominalRate,
  type AnalysisFlow,
  type AnalysisGrain,
  type CalendarSummaryKey,
  type CashbackReportRateSelection,
} from '@/domain/analysis';
import { cashbackWellLabel } from '@/features/rewardConversion';
import { AnalysisCategoriesReport } from '@/ui/analysis/AnalysisCategoriesReport';
import { AnalysisReportBody } from '@/ui/analysis/AnalysisReportBody';
import { AnalysisScopeChrome } from '@/ui/analysis/AnalysisScopeChrome';
import { AnalysisTransactionPane } from '@/ui/analysis/AnalysisTransactionPane';
import { cashbackRatesApplyHref } from '@/ui/analysis/cashbackRatesApplyHref';
import { useHideArchivedAccountsStackHeader } from '@/ui/analysis/HideArchivedAccountsHeaderButton';
import {
  CASHBACK_RATES_DIM_CHIPS,
  isCashbackRatesDimension,
  type CashbackRatesDimension,
} from '@/ui/analysis/cashbackRatesDimension';
import { analysisAccountHref, scopeFromAnalysisState } from '@/ui/analysis/analysisRoutes';
import {
  analysisChromeWindowCaughtUp,
  analysisHeavyBodyBusy,
} from '@/ui/analysis/analysisHeavyPaint';
import {
  analysisReportDefersHeavyBody,
  analysisReportOmitsTransferFlow,
  analysisScopeChromeFlags,
  type AnalysisReportId,
} from '@/ui/analysis/analysisReports';
import { CashbackRateFilterSheet } from '@/ui/analysis/CashbackRateFilterSheet';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';
import { useAnalysisTransactionSheet } from '@/ui/analysis/useAnalysisTransactionSheet';
import { useRestoreTxnListScroll } from '@/ui/analysis/useRestoreTxnListScroll';
import { FilterChip } from '@/ui/components/FilterChipStrip';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingCenter, LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useReopenSheetAfterManageGear } from '@/ui/hooks/useReopenSheetAfterManageGear';
import { MotionView, SwapFadeView, motionDuration, useOverlayHandoff } from '@/ui/motion';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import type { Account } from '@/storage/local';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  analysis: AnalysisApi;
  /** Report stack: show report body. Account stack: category matrix. */
  variant: 'report' | 'account-cats';
  reportId?: AnalysisReportId | null;
  /** Card statement doorway: hide period / account chips (scope is locked). */
  lockScope?: boolean;
};

/** Native-stack reports can miss the app-root GH wrap (same class as Modal). */
function AnalysisNativeStackShell({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={styles.flex}>
      <Screen edges={['left', 'right', 'bottom']}>{children}</Screen>
    </GestureHandlerRootView>
  );
}

/** Chip copy for a single selection; a pair reads like the pill (`5%*0.25`). */
function cashbackSelectionChipLabel(
  selection: CashbackReportRateSelection,
): string {
  if (selection !== 'none' && typeof selection === 'object') {
    return cashbackWellLabel(
      selection.percentBp,
      selection.rewardPointValuePaise,
    );
  }
  return formatCashbackReportRateLabel(selection);
}

export function AnalysisStackScreen({
  analysis,
  variant,
  reportId,
  lockScope = false,
}: Props) {
  const router = useRouter();
  const { state, data } = analysis;
  const txnSheet = useAnalysisTransactionSheet(analysis, {
    variant,
    reportId,
    lockScope,
  });
  const deferHeavy = analysisReportDefersHeavyBody(reportId);
  const [filterBusy, setFilterBusy] = useState(false);
  const handoff = useOverlayHandoff();

  const runAfterSheet = useCallback(
    (next: () => void) => {
      if (!deferHeavy) {
        next();
        return;
      }
      handoff(true, () => {
        setFilterBusy(true);
        next();
      });
    },
    [deferHeavy, handoff],
  );

  const runImmediateBusy = useCallback(
    (next: () => void) => {
      if (!deferHeavy) {
        next();
        return;
      }
      setFilterBusy(true);
      next();
    },
    [deferHeavy],
  );

  const chromeAnalysis = useMemo((): AnalysisApi => {
    if (!deferHeavy) return analysis;
    return {
      ...analysis,
      setAccount: (name: string, accounts: Account[]) => {
        runAfterSheet(() => analysis.setAccount(name, accounts));
      },
      setFlow: (flow: AnalysisFlow) => {
        runAfterSheet(() => analysis.setFlow(flow));
      },
      setGrain: (grain: AnalysisGrain) => {
        runAfterSheet(() => analysis.setGrain(grain));
      },
      setCustomRange: (startIso: string, endIso: string) => {
        runAfterSheet(() => analysis.setCustomRange(startIso, endIso));
      },
      stepPeriodOffset: (dir: 1 | -1) => {
        runImmediateBusy(() => analysis.stepPeriodOffset(dir));
      },
      resetPeriodOffset: () => {
        runImmediateBusy(() => analysis.resetPeriodOffset());
      },
      setHideArchivedAccounts: (hide: boolean) => {
        runImmediateBusy(() => analysis.setHideArchivedAccounts(hide));
      },
    };
  }, [analysis, deferHeavy, runAfterSheet, runImmediateBusy]);

  const [calendarLandscape, setCalendarLandscape] = useState(false);
  const [cashbackDimension, setCashbackDimension] =
    useState<CashbackRatesDimension>('categories');
  const [cashbackRateFilter, setCashbackRateFilter] = useState<
    CashbackReportRateSelection[]
  >([]);
  const [cashbackRateSheetOpen, setCashbackRateSheetOpen] = useState(false);
  /** Filter sheet is nominal: merge pairs back to one row / chip per %. */
  const cashbackNominalRates = useMemo(
    () => rollupCashbackByNominalRate(analysis.cashbackReport.byRate),
    [analysis.cashbackReport.byRate],
  );
  const cashbackNominalSelection = useMemo(
    () => cashbackRateFilter.map(nominalCashbackReportRateKey),
    [cashbackRateFilter],
  );
  const restoreLandscapeRef = useRef(false);
  const reportScrollRef = useRef<ScrollView>(null);
  const txnListScroll = useRestoreTxnListScroll();
  const { pressSheetGear } = useReopenSheetAfterManageGear(
    txnSheet.reopenSheet,
    txnSheet.closeSheet,
  );
  const openApplyCashback = useCallback(() => {
    const span = analysisWindowNewestPeriodSpan(data.window);
    if (!span) return;
    router.push(
      cashbackRatesApplyHref({
        startIso: span.startIso,
        endIso: span.endIso,
        accountId: state.accountId,
        hideArchived: analysis.hideArchivedAccounts,
        lockAccount: lockScope,
      }),
    );
  }, [
    analysis.hideArchivedAccounts,
    data.window,
    lockScope,
    router,
    state.accountId,
  ]);
  useHideArchivedAccountsStackHeader(
    chromeAnalysis,
    reportId === 'cashback-rates' || reportId === 'cashback'
      ? { onApplyCashback: openApplyCashback }
      : undefined,
  );

  useFocusEffect(
    useCallback(() => {
      if (!restoreLandscapeRef.current) return;
      restoreLandscapeRef.current = false;
      setCalendarLandscape(true);
    }, []),
  );

  useEffect(() => {
    if (filterBusy) txnListScroll.clearRestore();
  }, [filterBusy, txnListScroll.clearRestore]);

  const openTransactionFromList = useCallback(
    (transactionId: string) => {
      txnListScroll.captureBeforePush();
      txnSheet.openTransaction(transactionId);
    },
    [txnListScroll.captureBeforePush, txnSheet.openTransaction],
  );

  const restoreReportScroll = useCallback(
    (contentHeight?: number) => {
      txnListScroll.tryRestore((y) => {
        reportScrollRef.current?.scrollTo({ y, animated: false });
      }, contentHeight);
    },
    [txnListScroll.tryRestore],
  );

  const handleReportScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      txnListScroll.handleScroll(event);
    },
    [txnListScroll.handleScroll],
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

  const hostedPaneVisible = calendarLandscape && txnSheet.sheet.visible;

  const handleCalendarDayPress = useCallback(
    (day: number) => {
      if (calendarLandscape) txnSheet.openCalendarDayHosted(day);
      else txnSheet.openCalendarDay(day);
    },
    [
      calendarLandscape,
      txnSheet.openCalendarDay,
      txnSheet.openCalendarDayHosted,
    ],
  );

  const handleCalendarSummaryPress = useCallback(
    (key: CalendarSummaryKey) => {
      if (calendarLandscape) txnSheet.openCalendarSummaryHosted(key);
      else txnSheet.openCalendarSummary(key);
    },
    [
      calendarLandscape,
      txnSheet.openCalendarSummary,
      txnSheet.openCalendarSummaryHosted,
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

  const windowCaughtUp = analysisChromeWindowCaughtUp(state, data.window);
  useEffect(() => {
    if (!deferHeavy || !filterBusy) return;
    if (!windowCaughtUp) return;
    let interactionsDone = false;
    let minDone = false;
    const tryClear = () => {
      if (interactionsDone && minDone) setFilterBusy(false);
    };
    const task = InteractionManager.runAfterInteractions(() => {
      interactionsDone = true;
      tryClear();
    });
    const minTimer = setTimeout(() => {
      minDone = true;
      tryClear();
    }, motionDuration.fade);
    const capTimer = setTimeout(() => {
      setFilterBusy(false);
    }, motionDuration.sheet + 120);
    return () => {
      task.cancel();
      clearTimeout(minTimer);
      clearTimeout(capTimer);
    };
  }, [
    deferHeavy,
    filterBusy,
    windowCaughtUp,
    state.flow,
    chromeAnalysis.hideArchivedAccounts,
    cashbackRateFilter,
  ]);

  const bodyBusy = deferHeavy && analysisHeavyBodyBusy(filterBusy);
  const reportSwapKey = [
    data.window.grain,
    data.window.periods.map((p) => `${p.startIso}~${p.endIso}`).join(','),
    data.window.customRange?.startIso ?? '',
    data.window.customRange?.endIso ?? '',
    state.flow,
    state.accountId ?? '',
    analysis.hideArchivedAccounts ? 1 : 0,
    JSON.stringify(cashbackRateFilter),
    cashbackDimension,
    reportId ?? '',
    variant === 'account-cats' ? '' : state.investmentMatrixView,
    state.matrixCategoryId ?? '',
    state.compareA,
    state.compareB,
  ].join('|');

  const paint = listRefreshPaint({
    loading: data.loading,
    error: data.error,
    rowCount: data.accounts.length,
  });

  if (paint === 'loading') {
    return (
      <AnalysisNativeStackShell>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </AnalysisNativeStackShell>
    );
  }

  if (paint === 'error') {
    return (
      <AnalysisNativeStackShell>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load analysis data"
            body={data.error ?? 'Could not load analysis data.'}
            onRetry={() => void analysis.reload()}
          />
        </View>
      </AnalysisNativeStackShell>
    );
  }

  const chromeFlags = analysisScopeChromeFlags(variant, reportId, {
    lockScope,
  });
  const showCashbackDimChips = reportId === 'cashback-rates';
  const showCashbackRateChip = reportId === 'cashback';
  const cashbackRateChipLabel =
    cashbackRateFilter.length === 0
      ? 'All cashback'
      : cashbackRateFilter.length === 1
        ? cashbackSelectionChipLabel(cashbackRateFilter[0]!)
        : `${cashbackRateFilter.length} rates`;
  const showScopeChrome = !lockScope || showCashbackDimChips;
  const renderScopeChrome = () => (
    <AnalysisScopeChrome
      analysis={chromeAnalysis}
      showFlow={chromeFlags.showFlow}
      showCategory={chromeFlags.showCategory}
      showPeriodCount={chromeFlags.showPeriodCount}
      showPeriodField={chromeFlags.showPeriodField}
      showAccount={!lockScope}
      omitTransferFlow={
        reportId != null && analysisReportOmitsTransferFlow(reportId)
      }
      afterChips={
        showCashbackDimChips ? (
          <>
            {CASHBACK_RATES_DIM_CHIPS.map((chip) => (
              <FilterChip
                key={chip.key}
                chip={chip}
                selected={cashbackDimension === chip.key}
                onPress={() => {
                  if (isCashbackRatesDimension(chip.key)) {
                    setCashbackDimension(chip.key);
                  }
                }}
              />
            ))}
          </>
        ) : showCashbackRateChip ? (
          <FilterChip
            chip={{
              key: 'cashback-rate',
              label: cashbackRateChipLabel,
              tone: 'purple',
              selected: cashbackRateFilter.length > 0,
              onClear:
                cashbackRateFilter.length > 0
                  ? () => setCashbackRateFilter([])
                  : undefined,
              clearAccessibilityLabel: 'Clear cashback filter',
            }}
            selected={cashbackRateFilter.length > 0}
            onPress={() => setCashbackRateSheetOpen(true)}
          />
        ) : undefined
      }
    />
  );

  return (
    <AnalysisNativeStackShell>
      {lockScope && !showScopeChrome ? (
        data.error ? (
          <Text style={styles.lockedError}>{data.error}</Text>
        ) : null
      ) : (
        renderScopeChrome()
      )}

      <ScrollView
        ref={reportScrollRef}
        overScrollMode="never"
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollPad,
          bodyBusy ? styles.bodyBusy : null,
        ]}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
        onScroll={handleReportScroll}
        scrollEventThrottle={16}
        onContentSizeChange={(_width, height) => restoreReportScroll(height)}
      >
        {bodyBusy ? (
          <LoadingCenter />
        ) : variant === 'account-cats' ? (
          <AnalysisCategoriesReport
            analysis={analysis}
            onCellPress={txnSheet.openCell}
          />
        ) : reportId ? (
          <MotionView>
            <SwapFadeView swapKey={reportSwapKey}>
            <AnalysisReportBody
            reportId={reportId}
            analysis={analysis}
            onOpenAccount={openAccount}
            onOpenTransaction={openTransactionFromList}
            onCellPress={txnSheet.openCell}
            onCashbackRatePress={txnSheet.openCashbackRate}
            onBreakdownFieldPress={txnSheet.openBreakdownField}
            onDayPress={handleCalendarDayPress}
            cashbackRatesDimension={cashbackDimension}
            showNoRateByCategory={lockScope && reportId === 'cashback-rates'}
            cashbackRateFilter={cashbackRateFilter}
            onCashbackRateFilterChange={(next) => {
              runImmediateBusy(() => setCashbackRateFilter(next));
            }}
            onCalendarSummaryPress={handleCalendarSummaryPress}
            calendarScopeChrome={
              reportId === 'cashflow' ? renderScopeChrome() : undefined
            }
            calendarLandscape={calendarLandscape}
            onCalendarLandscapeChange={setCalendarLandscape}
            calendarLandscapePanel={
              hostedPaneVisible ? (
                <AnalysisTransactionPane
                  title={txnSheet.sheet.title}
                  titleDateIso={txnSheet.sheet.titleDateIso}
                  subtitle={txnSheet.sheet.subtitle}
                  currencySymbol={data.currencySymbol}
                  amountDisplayFormat={data.amountDisplayFormat}
                  dateDisplayFormat={data.dateDisplayFormat}
                  transactions={txnSheet.sheet.transactions}
                  restoreFrom={txnSheet.sheet.hostedRestore}
                  onSnapshotChange={txnSheet.sheet.onSnapshotChange}
                  accountFilterId={state.accountId}
                  onClose={txnSheet.closeSheet}
                  onPressTransaction={openHostedTransaction}
                />
              ) : undefined
            }
            onCalendarLandscapePanelDismiss={txnSheet.closeSheet}
          />
            </SwapFadeView>
          </MotionView>
        ) : null}
      </ScrollView>

      {reportId === 'cashback' ? (
        <CashbackRateFilterSheet
          visible={cashbackRateSheetOpen}
          rates={cashbackNominalRates}
          selected={cashbackNominalSelection}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          onApply={(next) => {
            runAfterSheet(() => setCashbackRateFilter(next));
          }}
          onDismiss={() => setCashbackRateSheetOpen(false)}
        />
      ) : null}
    </AnalysisNativeStackShell>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollPad: { paddingBottom: layout.screenBottomPadding },
  bodyBusy: { flexGrow: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lockedError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
