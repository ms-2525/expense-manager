import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { Subtext } from '@/ui/components/Subtext';
import { space } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';
import { analysisPanelStyles } from './analysisPanelStyles';

type Props = {
  spends: AnalysisLine[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  periodLabel: string;
  periodRange: string;
  onPressSpend: (line: AnalysisLine) => void;
};

/**
 * Top spends — same transaction card chrome as Global Transactions (DRY),
 * flat list (not grouped by date), largest expenses in the newest period.
 */
export function AnalysisTopSpends({
  spends,
  currencySymbol,
  amountDisplayFormat,
  periodLabel,
  periodRange,
  onPressSpend,
}: Props) {
  return (
    <View style={analysisPanelStyles.reportBody}>
      <View>
        <Text style={analysisPanelStyles.sectionTitle}>Top spends</Text>
        <Subtext style={analysisPanelStyles.sectionSub}>
          {periodLabel} · {periodRange} · largest expenses
        </Subtext>
      </View>
      {spends.length === 0 ? (
        <Subtext style={analysisPanelStyles.empty}>
          No expenses in this period.
        </Subtext>
      ) : (
        <View style={styles.list}>
          {spends.map((t) => (
            <GlobalTransactionLedgerCard
              key={t.transactionId}
              applyScreenInset={false}
              item={analysisLineToLedgerCard(t)}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              onPress={() => onPressSpend(t)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[8] },
});
