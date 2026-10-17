/**
 * Count for the Cards tab badge. Same unpaid pool as the hub chips
 * on All / All cards: live ledger cards + bill trackers.
 * Reloads when the tab shell gains focus (open, or return from a pushed screen).
 * A failed reload keeps the last count. The Cards screen owns the error.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { todayIsoLocal } from '@/domain/dates';
import {
  billTrackerHubCardPaint,
  loadBillTrackerHubRows,
} from '@/features/billTracker';
import { loadCreditCardStatusList, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

import { countCardsTabPendingPayments } from './cardsHubFilter';

export function useCardsTabPendingCount(): number {
  const { userId } = useDataMode();
  const [count, setCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      if (!userId) {
        setCount(0);
        return;
      }
      void (async () => {
        try {
          const db = await openAppDatabase();
          const today = todayIsoLocal();
          const [cardsResult, trackerRows] = await Promise.all([
            loadCreditCardStatusList(db, userId, today),
            loadBillTrackerHubRows(db, userId, today),
          ]);
          if (cancelled) return;
          const trackerStatuses = trackerRows.map(
            (row) => billTrackerHubCardPaint(row, today).status,
          );
          setCount(
            countCardsTabPendingPayments({
              ledgerCards: cardsResult.cards,
              trackerStatuses,
            }),
          );
        } catch {
          // Keep the last count. Cards hub shows Try again.
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [userId]),
  );

  return count;
}
