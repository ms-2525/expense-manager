import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { Subtext } from '@/ui/components/Subtext';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { space, textStyles } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';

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
    <View style={styles.container}>
      <Text style={styles.title}>Top spends</Text>
      <Subtext>
        {periodLabel} · {periodRange} · largest expenses
      </Subtext>
      {spends.length === 0 ? (
        <Subtext style={styles.empty}>No expenses in this period.</Subtext>
      ) : (
        <View style={styles.list}>
          {spends.map((t) => {
            const card = analysisLineToLedgerCard(t);
            return (
              <TransactionLedgerCard
                key={t.transactionId}
                applyScreenInset={false}
                showRunningBalance={false}
                line={card.line}
                amountMinor={card.amountMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                accountLabel={card.accountLabel}
                accountToLabel={card.accountToLabel}
                onPress={() => onPressSpend(t)}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: space[4], gap: space[6] },
  title: { ...textStyles.titleAboveSubtext },
  empty: { paddingVertical: space[12] },
  list: { gap: space[8], marginTop: space[4] },
});
