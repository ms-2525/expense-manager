import { View } from 'react-native';

import type { AnalysisFlow, AnalysisLine } from '@/domain/analysis';
import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';

import { analysisFlowNoun } from './analysisFlowLabels';
import { AnalysisLedgerLineList } from './AnalysisLedgerLineList';
import { AnalysisReportHeader } from './AnalysisReportHeader';
import { analysisPanelStyles } from './analysisPanelStyles';

type Props = {
  spends: AnalysisLine[];
  flow: AnalysisFlow;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  periodLabel: string;
  periodRange: string;
  accountFilterId?: string | null;
  onPressSpend: (line: AnalysisLine) => void;
};

/**
 * Top transactions — largest of the selected type in the newest period.
 */
export function AnalysisTopSpends({
  spends,
  flow,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  periodLabel,
  periodRange,
  accountFilterId = null,
  onPressSpend,
}: Props) {
  const noun = analysisFlowNoun(flow);
  return (
    <View style={analysisPanelStyles.reportBody}>
      <AnalysisReportHeader
        title="Top transactions"
        subtitle={`${periodLabel} · ${periodRange} · largest ${noun}`}
      />
      <AnalysisLedgerLineList
        lines={spends}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        dateDisplayFormat={dateDisplayFormat}
        accountFilterId={accountFilterId}
        empty={{
          icon: 'receipt-outline',
          title: `No ${noun}`,
          body: `No ${noun} in this period. Change the type, period, or account.`,
        }}
        onPressLine={onPressSpend}
      />
    </View>
  );
}
