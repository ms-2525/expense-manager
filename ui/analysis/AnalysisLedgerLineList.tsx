/**
 * Flat AnalysisLine → GlobalTransactionLedgerCard list (Top spends, Transfers).
 * One mapping path so ledger chrome stays DRY with Global Transactions.
 * Date under the account pill matches detail linked cards (`formatIsoForDisplay`).
 */

import { StyleSheet, View } from 'react-native';
import type { ComponentProps } from 'react';

import type { AnalysisLine } from '@/domain/analysis';
import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import type { AmountDisplayFormat, LedgerListScope } from '@/domain/money';
import { EmptyState } from '@/ui/components/EmptyState';
import { GlobalTransactionLedgerCard } from '@/ui/components/GlobalTransactionLedgerCard';
import { space } from '@/ui/theme/tokens';

import { analysisLineToLedgerCard } from './analysisLineToLedgerCard';

type EmptyConfig = {
  icon: ComponentProps<typeof EmptyState>['icon'];
  title: string;
  body: string;
};

type Props = {
  lines: readonly AnalysisLine[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  /** When set, list cards use account-scope transfer signing (Rule B). */
  accountFilterId?: string | null;
  empty: EmptyConfig;
  onPressLine: (line: AnalysisLine) => void;
};

export function AnalysisLedgerLineList({
  lines,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  accountFilterId = null,
  empty,
  onPressLine,
}: Props) {
  const ledgerScope: LedgerListScope =
    accountFilterId != null ? 'account' : 'global';

  if (lines.length === 0) {
    return (
      <EmptyState icon={empty.icon} title={empty.title} body={empty.body} />
    );
  }

  return (
    <View style={styles.list}>
      {lines.map((t) => (
        <GlobalTransactionLedgerCard
          key={t.transactionId}
          applyScreenInset={false}
          item={analysisLineToLedgerCard(t, accountFilterId)}
          ledgerScope={ledgerScope}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
          dateLabel={formatIsoForDisplay(t.transactionDate, dateDisplayFormat)}
          onPress={() => onPressLine(t)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[8] },
});
