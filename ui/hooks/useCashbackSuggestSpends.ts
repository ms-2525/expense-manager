/**
 * Load this account’s past spends for Cashback % suggestions.
 * Reloads on focus and when the form account changes — existing paint
 * caches are not involved.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { CashbackSuggestSpend } from '@/domain/transactions';
import {
  listCashbackSuggestSpends,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function useCashbackSuggestSpends(
  accountId: string | null,
): readonly CashbackSuggestSpend[] {
  const { userId } = useDataMode();
  const [spends, setSpends] = useState<CashbackSuggestSpend[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!userId || !accountId) {
        setSpends([]);
        return;
      }
      let cancelled = false;
      void (async () => {
        try {
          const db = await openAppDatabase();
          const rows = await listCashbackSuggestSpends(db, userId, accountId);
          if (!cancelled) setSpends(rows);
        } catch {
          // Keep last paint — do not blank the form on a suggest-read miss.
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [userId, accountId]),
  );

  return spends;
}
