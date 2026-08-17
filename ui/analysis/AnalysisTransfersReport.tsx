import { View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';

import { AnalysisLedgerLineList } from './AnalysisLedgerLineList';
import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisZeroAmountCopy } from './analysisFlowLabels';
import { analysisPanelStyles } from './analysisPanelStyles';

type Props = {
  transfers: AnalysisLine[];
  allAccounts: boolean;
  accountName: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  periodLabel: string;
  periodRange: string;
  accountFilterId?: string | null;
  onPressTransfer: (line: AnalysisLine) => void;
};

/**
 * Transfers report — ledger cards, isolated from income/expense totals.
 */
export function AnalysisTransfersReport({
  transfers,
  allAccounts,
  accountName,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  periodLabel,
  periodRange,
  accountFilterId = null,
  onPressTransfer,
}: Props) {
  const scopeNote = allAccounts
    ? `portfolio totals stay ${analysisZeroAmountCopy(currencySymbol)} (internal moves cancel)`
    : `volume for ${accountName}`;

  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Transfers"
        subtitle={`${periodLabel} · ${periodRange} · ${scopeNote}`}
      />
      <AnalysisLedgerLineList
        lines={transfers}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        dateDisplayFormat={dateDisplayFormat}
        accountFilterId={accountFilterId}
        empty={{
          icon: 'swap-horizontal-outline',
          title: 'No transfers',
          body: 'No transfers in this window. Try another period or account.',
        }}
        onPressLine={onPressTransfer}
      />
    </View>
  );
}
