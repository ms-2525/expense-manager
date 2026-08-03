/**
 * Report body switch — shared by Analysis stack report route.
 */

import type { AnalysisLine } from '@/domain/analysis';
import type { Account } from '@/storage/local';
import { AnalysisAccountsReport } from '@/ui/analysis/AnalysisAccountsReport';
import { AnalysisCalendar } from '@/ui/analysis/AnalysisCalendar';
import { AnalysisCompare } from '@/ui/analysis/AnalysisCompare';
import { AnalysisMatrix } from '@/ui/analysis/AnalysisMatrix';
import { AnalysisRankedList } from '@/ui/analysis/AnalysisRankedList';
import { AnalysisTopSpends } from '@/ui/analysis/AnalysisTopSpends';
import { AnalysisTransfersReport } from '@/ui/analysis/AnalysisTransfersReport';
import { AnalysisTrends } from '@/ui/analysis/AnalysisTrends';
import type { AnalysisReportId } from '@/ui/analysis/analysisReports';
import type { useAnalysis } from '@/ui/analysis/useAnalysis';

type AnalysisApi = ReturnType<typeof useAnalysis>;

type Props = {
  reportId: AnalysisReportId;
  analysis: AnalysisApi;
  onOpenAccount: (account: Account) => void;
  onOpenTransaction: (transactionId: string) => void;
  onCellPress: (cat: string, sub: string | null, periodLabel: string) => void;
  onDayPress: (day: number) => void;
};

export function AnalysisReportBody({
  reportId,
  analysis,
  onOpenAccount,
  onOpenTransaction,
  onCellPress,
  onDayPress,
}: Props) {
  const { state, data } = analysis;
  const period0 = data.window.periods[0];
  if (!period0) return null;

  switch (reportId) {
    case 'categories':
      return (
        <AnalysisMatrix
          matrix={analysis.matrix}
          window={data.window}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          flow={state.flow}
          periodCount={state.periodCount}
          onPeriodCountChange={analysis.setPeriodCount}
          categoryOptions={analysis.categoryFilterOptions}
          matrixCategoryId={state.matrixCategoryId}
          onMatrixCategoryChange={analysis.setMatrixCategoryId}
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
    case 'tags':
      return (
        <AnalysisRankedList
          title="Tags"
          subtitle={`${state.flow} · last ${state.periodCount} ${state.grain}s`}
          items={analysis.rankedByField.tags.map((t) => ({
            key: t.name,
            name: t.name,
            amountMinor: t.amountMinor,
          }))}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          flow={state.flow}
          emptyText={`No ${state.flow} tags in this window.`}
        />
      );
    case 'payees':
      return (
        <AnalysisRankedList
          title="Payees"
          subtitle={`${state.flow} · last ${state.periodCount} ${state.grain}s`}
          items={analysis.rankedByField.payees.map((t) => ({
            key: t.name,
            name: t.name,
            amountMinor: t.amountMinor,
          }))}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          flow={state.flow}
          emptyText={`No ${state.flow} payees in this window.`}
        />
      );
    case 'modes':
      return (
        <AnalysisRankedList
          title="Payment modes"
          subtitle={`${state.flow} · last ${state.periodCount} ${state.grain}s`}
          items={analysis.rankedByField.modes.map((t) => ({
            key: t.name,
            name: t.name,
            amountMinor: t.amountMinor,
          }))}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          flow={state.flow}
          emptyText={`No ${state.flow} payment modes in this window.`}
        />
      );
    case 'top':
      return (
        <AnalysisTopSpends
          spends={analysis.topSpends}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          periodLabel={period0.label}
          periodRange={period0.range}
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
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          categoryOptions={analysis.categoryFilterOptions}
          matrixCategoryId={state.matrixCategoryId}
          onMatrixCategoryChange={analysis.setMatrixCategoryId}
          onPrev={() => analysis.stepCalMonth(-1)}
          onNext={() => analysis.stepCalMonth(1)}
          onDayPress={onDayPress}
        />
      );
    case 'transfers':
      return (
        <AnalysisTransfersReport
          transfers={analysis.transferList}
          allAccounts={state.accountId === null}
          accountName={state.accountName}
          currencySymbol={data.currencySymbol}
          amountDisplayFormat={data.amountDisplayFormat}
          periodLabel={period0.label}
          periodRange={`${data.window.periods[data.window.periods.length - 1]?.startIso ?? period0.startIso} – ${period0.endIso}`}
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
        />
      );
    default:
      return null;
  }
}
