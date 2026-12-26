/**
 * Hosted transaction list for the wide cash-flow calendar 75% pane.
 * Never nests a Modal or CenteredOverlay (the landscape calendar is the Modal).
 * Full-page drills use `TransactionDrillPage` instead.
 */

import { StyleSheet, View } from 'react-native';

import { HeaderIconButton } from '@/ui/components/AppHeader';
import { colors, radii, space } from '@/ui/theme/tokens';

import { TransactionDrillList } from './TransactionDrillList';
import type { AnalysisSheetTxnRestore } from './analysisSheetTxnRestore';
import type { AnalysisLine } from '@/domain/analysis';
import type { AmountDisplayFormat } from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';

type Props = {
  title: string;
  titleDateIso?: string | null;
  subtitle: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  accountFilterId?: string | null;
  transactions: AnalysisLine[];
  restoreFrom?: AnalysisSheetTxnRestore | null;
  onSnapshotChange?: (snapshot: AnalysisSheetTxnRestore) => void;
  onClose: () => void;
  onPressTransaction: (transactionId: string) => void;
};

export function AnalysisTransactionPane({
  title,
  titleDateIso = null,
  subtitle,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  accountFilterId = null,
  transactions,
  restoreFrom = null,
  onSnapshotChange,
  onClose,
  onPressTransaction,
}: Props) {
  return (
    <View style={styles.hostedRoot}>
      <View style={styles.hostedHead}>
        <HeaderIconButton
          icon="close"
          accessibilityLabel="Close transaction list"
          onPress={onClose}
        />
      </View>
      <TransactionDrillList
        variant="hosted"
        showTitle
        title={title}
        titleDateIso={titleDateIso}
        subtitle={subtitle}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        dateDisplayFormat={dateDisplayFormat}
        accountFilterId={accountFilterId}
        transactions={transactions}
        restoreFrom={restoreFrom}
        onSnapshotChange={onSnapshotChange}
        onPressTransaction={onPressTransaction}
        style={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hostedRoot: {
    flex: 1,
    minHeight: 0,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
  },
  hostedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: space[8],
    paddingTop: space[8],
  },
  list: {
    flex: 1,
    minHeight: 0,
  },
});
