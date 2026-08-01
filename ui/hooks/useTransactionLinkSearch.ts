import { useCallback } from 'react';

import type { TransactionLinkSearchRow } from '@/domain/transactions';
import { openAppDatabase, searchTransactionsForLink } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

/**
 * Refund link search for TransactionForm — keeps draft in the form;
 * storage returns filtered candidates only (§10.8).
 */
export function useTransactionLinkSearch(excludeTransactionId?: string) {
  const { userId } = useDataMode();

  return useCallback(
    async (query: string): Promise<TransactionLinkSearchRow[]> => {
      if (!userId) return [];
      const db = await openAppDatabase();
      return searchTransactionsForLink(db, userId, {
        query,
        excludeId: excludeTransactionId,
      });
    },
    [userId, excludeTransactionId],
  );
}
