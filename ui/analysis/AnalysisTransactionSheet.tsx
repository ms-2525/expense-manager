import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';

type Props = {
  visible: boolean;
  title: string;
  subtitle: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** Full analysis lines — same ledger cards as Global Transactions. */
  transactions: AnalysisLine[];
  onClose: () => void;
  onPressTransaction: (transactionId: string) => void;
};

/**
 * Drill sheet: ledger cards (DRY with Global Transactions), not a custom list.
 */
export function AnalysisTransactionSheet({
  visible,
  title,
  subtitle,
  currencySymbol,
  amountDisplayFormat,
  transactions,
  onClose,
  onPressTransaction,
}: Props) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onClose}
      motionVariant="sheet"
      bodyStyle={selectSheetStyles.sheet}
    >
      <Text style={selectSheetStyles.sheetTitle}>{title}</Text>
      <Text style={selectSheetStyles.sheetHint}>{subtitle}</Text>

      <View style={styles.list}>
        {transactions.length === 0 ? (
          <Text style={styles.emptyText}>No transactions found for this selection.</Text>
        ) : (
          transactions.map((t) => {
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
                onPress={() => {
                  onClose();
                  onPressTransaction(t.transactionId);
                }}
              />
            );
          })
        )}
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: space[8], gap: space[8] },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: space[24],
  },
});
