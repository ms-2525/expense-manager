import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { Subtext } from '@/ui/components/Subtext';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { space, textStyles } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';

type Props = {
  transfers: AnalysisLine[];
  allAccounts: boolean;
  accountName: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  periodLabel: string;
  periodRange: string;
  onPressTransfer: (line: AnalysisLine) => void;
};

/**
 * Transfers report — ledger cards (same chrome as Global Transactions),
 * isolated from income/expense totals.
 */
export function AnalysisTransfersReport({
  transfers,
  allAccounts,
  accountName,
  currencySymbol,
  amountDisplayFormat,
  periodLabel,
  periodRange,
  onPressTransfer,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Transfers</Text>
      <Subtext>
        {periodLabel} · {periodRange}
        {allAccounts
          ? ' · portfolio totals stay ₹0 (internal moves cancel)'
          : ` · volume for ${accountName}`}
      </Subtext>

      {transfers.length === 0 ? (
        <Subtext style={styles.empty}>No transfers in this window.</Subtext>
      ) : (
        <View style={styles.list}>
          {transfers.map((t) => {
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
                onPress={() => onPressTransfer(t)}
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
