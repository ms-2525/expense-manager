import { View } from 'react-native';

import type { AnalysisFlow, AnalysisLine } from '@/domain/analysis';
import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';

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
  onPressSpend: (line: AnalysisLine) => void;
};

function flowNoun(flow: AnalysisFlow): string {
  if (flow === 'income') return 'income';
  if (flow === 'transfer') return 'transfers';
  return 'expenses';
}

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
  onPressSpend,
}: Props) {
  const noun = flowNoun(flow);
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
