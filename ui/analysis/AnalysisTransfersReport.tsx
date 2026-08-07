import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { Subtext } from '@/ui/components/Subtext';
import { space } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';
import { analysisPanelStyles } from './analysisPanelStyles';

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
    <View style={analysisPanelStyles.reportBody}>
      <View>
        <Text style={analysisPanelStyles.sectionTitle}>Transfers</Text>
        <Subtext style={analysisPanelStyles.sectionSub}>
          {periodLabel} · {periodRange}
          {allAccounts
            ? ' · portfolio totals stay ₹0 (internal moves cancel)'
            : ` · volume for ${accountName}`}
        </Subtext>
      </View>

      {transfers.length === 0 ? (
        <Subtext style={analysisPanelStyles.empty}>
          No transfers in this window.
        </Subtext>
      ) : (
        <View style={styles.list}>
          {transfers.map((t) => (
            <GlobalTransactionLedgerCard
              key={t.transactionId}
              applyScreenInset={false}
              item={analysisLineToLedgerCard(t)}
              currencySymbol={currencySymbol}
              amountDisplayFormat={amountDisplayFormat}
              onPress={() => onPressTransfer(t)}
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
