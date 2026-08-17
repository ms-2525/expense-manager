/**
 * Per-account recent transactions — native stack push from months hub.
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { AccountLedgerTxnListScreen } from '@/ui/accounts/AccountLedgerTxnListScreen';
import { useAccountLedgerData } from '@/ui/accounts/useAccountLedgerData';
import { useAccountNotesEntry } from '@/ui/accounts/useAccountNotesEntry';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';

export default function AccountRecentLedgerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useAccountLedgerData(id);
  const { hasNotes, openNotes } = useAccountNotesEntry(id);

  const pathSegments = useMemo((): StackPathSegment[] => {
    const accountSeg = data.ledger?.account
      ? accountPathSegment(data.ledger.account)
      : null;
    return accountSeg
      ? [accountSeg, { label: 'Recent' }]
      : [{ label: 'Recent' }];
  }, [data.ledger?.account]);

  useStackPathTitle(pathSegments);

  return (
    <AccountLedgerTxnListScreen
      loading={data.loading}
      error={data.error}
      ledger={data.ledger}
      accountId={id}
      linesNewest={data.allLinesNewest}
      dayTotalsAll={data.dayTotalsAll}
      dateDisplayFormat={data.dateDisplayFormat}
      amountDisplayFormat={data.amountDisplayFormat}
      currencySymbol={data.currencySymbol}
      headerBalance={data.headerBalance}
      lastTxnDateLabel={data.lastTxnDateLabel}
      lastTxnReconciled={data.lastTxnReconciled}
      recentPaging
      allowAddTransaction={data.ledger?.account.isArchived !== true}
      hasNotes={hasNotes}
      onNotesPress={openNotes}
      onRetry={data.reload}
    />
  );
}
