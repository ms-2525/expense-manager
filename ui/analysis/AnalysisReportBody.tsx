/**
 * Report body switch — shared by Analysis stack report route.
 */

import type { ReactNode } from 'react';

import type {
  AnalysisLine,
  CalendarSummaryKey,
  CashbackReportRateSelection,
} from '@/domain/analysis';
import { analysisWindowInclusiveSpan } from '@/domain/analysis/periods';
import type { Account } from '@/storage/local';
import { CashbackCapAnalysisReportBridge } from '@/features/cashbackCap/ui/CashbackCapAnalysisReportBridge';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AnalysisAccountsReport } from '@/ui/analysis/AnalysisAccountsReport';
import { AnalysisCalendar } from '@/ui/analysis/AnalysisCalendar';
import { AnalysisCategoriesReport } from '@/ui/analysis/AnalysisCategoriesReport';
import { AnalysisInvestmentsReport } from '@/ui/analysis/AnalysisInvestmentsReport';
import { AnalysisCompare } from '@/ui/analysis/AnalysisCompare';
import {
  AnalysisBreakdownReport,
  breakdownDimensionFromReportId,
  type BreakdownDimension,
} from '@/ui/analysis/AnalysisBreakdownReport';
import { AnalysisCashbackReport } from '@/ui/analysis/AnalysisCashbackReport';
import { AnalysisCashbackRatesReport } from '@/ui/analysis/AnalysisCashbackRatesReport';
import { analysisFlowLabel } from '@/ui/analysis/analysisFlowLabels';
import { AnalysisTopSpends } from '@/ui/analysis/AnalysisTopSpends';
import { AnalysisTransfersReport } from '@/ui/analysis/AnalysisTransfersReport';
import { AnalysisTrends } from '@/ui/analysis/AnalysisTrends';
import type { AnalysisMatrixCellPress } from '@/ui/analysis/analysisMatrixCell';
import type { CashbackRatesCellPress } from '@/ui/analysis/cashbackRatesCell';
import type { AnalysisReportId } from '@/ui/analysis/analysisReports';
import type { CashbackRatesDimension } from '@/ui/analysis/cashbackRatesDimension';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

function ignoreLandscapeChange(_active: boolean) {}

type Props = {
  reportId: AnalysisReportId;
  analysis: AnalysisApi;
  onOpenAccount: (account: Account) => void;
  onOpenTransaction: (transactionId: string) => void;
  onCellPress: (cell: AnalysisMatrixCellPress) => void;
  onCashbackRatePress: (cell: CashbackRatesCellPress) => void;
  onBreakdownFieldPress: (dimension: BreakdownDimension, name: string) => void;
  onDayPress: (day: number) => void;
  onCalendarSummaryPress?: (key: CalendarSummaryKey) => void;
  /** Cashback rates Categories / Payees — chips live on Analysis chrome. */
  cashbackRatesDimension?: CashbackRatesDimension;
  /** Reused on the cash-flow calendar landscape rail. */
  calendarScopeChrome?: ReactNode;
  calendarLandscape?: boolean;
  onCalendarLandscapeChange?: (active: boolean) => void;
  calendarLandscapePanel?: ReactNode;
  onCalendarLandscapePanelDismiss?: () => void;
  cashbackRateFilter?: readonly CashbackReportRateSelection[];
  onCashbackRateFilterChange?: (next: CashbackReportRateSelection[]) => void;
  /** Card statement doorway — category/sub “No Cashback Rate” rows. */
  showNoRateByCategory?: boolean;
};

export function AnalysisReportBody({
  reportId,
  analysis,
  onOpenAccount,
  onOpenTransaction,
  onCellPress,
  onCashbackRatePress,
  onBreakdownFieldPress,
  onDayPress,
  onCalendarSummaryPress,
  cashbackRatesDimension = 'categories',
  calendarScopeChrome,
  calendarLandscape = false,
  onCalendarLandscapeChange,
  calendarLandscapePanel,
  onCalendarLandscapePanelDismiss,
  cashbackRateFilter = [],
  onCashbackRateFilterChange,
  showNoRateByCategory = false,
}: Props) {
  const { state, data } = analysis;
  const { userId } = useDataMode();
  const period0 = data.window.periods[0];
  if (!period0) return null;

  const flowLabel = analysisFlowLabel(state.flow);
  const n = data.window.periodCount;
  const flowSubtitle = analysis.isCustomPeriod
    ? `${flowLabel} · custom range`
    : n <= 1
      ? `${flowLabel} · ${period0.label}`
      : `${flowLabel} · last ${n} ${state.grain}s`;

  switch (reportId) {
    case 'categories':
      return (
        <AnalysisCategoriesReport
          analysis={analysis}
          onCellPress={onCellPress}
        />
      );
    case 'investments':
      return (
        <AnalysisInvestmentsReport
          analysis={analysis}
          onCellPress={onCellPress}
        />
      );
    case 'trends':
      return (
        <AnalysisTrends
          trendSeries={analysis.trendSeries}
          window={data.window}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
        />
      );
    case 'accounts':
      return (
        <AnalysisAccountsReport
          accountTotals={analysis.accountTotals}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          periodLabel={period0.label}
          periodRange={period0.range}
          onAccountPress={onOpenAccount}
        />
      );
    case 'breakdown':
    case 'tags':
    case 'payees':
    case 'modes':
      return (
        <AnalysisBreakdownReport
          analysis={analysis}
          initialDimension={breakdownDimensionFromReportId(reportId)}
          subtitle={flowSubtitle}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          onFieldPress={onBreakdownFieldPress}
        />
      );
    case 'top':
      return (
        <AnalysisTopSpends
          spends={analysis.topSpends}
          flow={state.flow}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          dateDisplayFormat={data.dateDisplayFormat}
          periodLabel={period0.label}
          periodRange={period0.range}
          accountFilterId={state.accountId}
          onPressSpend={(line: AnalysisLine) =>
            onOpenTransaction(line.transactionId)
          }
        />
      );
    case 'cashflow':
      return (
        <AnalysisCalendar
          calYear={state.calYear}
          calMonth={state.calMonth}
          calCells={analysis.calCells}
          calendarLines={analysis.calendarLines}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          onPrev={() => analysis.stepCalMonth(-1)}
          onNext={() => analysis.stepCalMonth(1)}
          onDayPress={onDayPress}
          onSummaryPress={onCalendarSummaryPress}
          scopeChrome={calendarScopeChrome}
          landscape={calendarLandscape}
          onLandscapeChange={
            onCalendarLandscapeChange ?? ignoreLandscapeChange
          }
          landscapePanel={calendarLandscapePanel}
          onLandscapePanelDismiss={onCalendarLandscapePanelDismiss}
        />
      );
    case 'cashback': {
      const span = analysisWindowInclusiveSpan(data.window);
      if (userId && span) {
        return (
          <CashbackCapAnalysisReportBridge
            userId={userId}
            report={analysis.cashbackReport}
            analysisLines={analysis.scopedLines}
            windowStartIso={span.startIso}
            windowEndIso={span.endIso}
            fyStartMonth={data.fyStartMonth}
            accounts={data.accounts}
            currencySymbol={data.currencySymbol}
            amountDisplayFormat={data.amountDisplayFormat}
            dateDisplayFormat={data.dateDisplayFormat}
            windowRangeLabel={analysis.windowRangeLabel}
            accountFilterId={state.accountId}
            hideArchivedAccounts={analysis.hideArchivedAccounts}
            flow={state.flow}
            selectedRates={cashbackRateFilter}
            onSelectedRatesChange={onCashbackRateFilterChange ?? (() => {})}
            onPressLine={onOpenTransaction}
          />
        );
      }
      return (
        <AnalysisCashbackReport
          report={analysis.cashbackReport}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          dateDisplayFormat={data.dateDisplayFormat}
          windowStartIso={span?.startIso ?? ''}
          windowEndIso={span?.endIso ?? ''}
          windowRangeLabel={analysis.windowRangeLabel}
          accountFilterId={state.accountId}
          selectedRates={cashbackRateFilter}
          onSelectedRatesChange={onCashbackRateFilterChange ?? (() => {})}
          onPressLine={onOpenTransaction}
        />
      );
    }
    case 'cashback-rates': {
      const span = analysisWindowInclusiveSpan(data.window);
      return (
        <AnalysisCashbackRatesReport
          report={analysis.cashbackRatesReport}
          categoryMasterScope={data.categoryMasterScope}
          payeeMasterScope={data.payeeMasterScope}
          dateDisplayFormat={data.dateDisplayFormat}
          windowStartIso={span?.startIso ?? ''}
          windowEndIso={span?.endIso ?? ''}
          windowRangeLabel={analysis.windowRangeLabel}
          dimension={cashbackRatesDimension}
          showNoRateByCategory={showNoRateByCategory}
          onPressCell={onCashbackRatePress}
        />
      );
    }
    case 'transfers':
      return (
        <AnalysisTransfersReport
          transfers={analysis.transferList}
          allAccounts={state.accountId === null}
          accountName={state.accountName}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          dateDisplayFormat={data.dateDisplayFormat}
          periodLabel={period0.label}
          periodRange={analysis.windowRangeLabel}
          accountFilterId={state.accountId}
          onPressTransfer={(line: AnalysisLine) =>
            onOpenTransaction(line.transactionId)
          }
        />
      );
    case 'compare':
      return (
        <AnalysisCompare
          compareRows={analysis.compareRows}
          window={data.window}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          compareA={state.compareA}
          compareB={state.compareB}
          setCompare={analysis.setCompare}
          isCustomPeriod={analysis.isCustomPeriod}
        />
      );
    default:
      return null;
  }
}
