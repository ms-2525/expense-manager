/**
 * Loads distinct past remarks for account + category (Notes suggestions).
 */

import { useEffect, useState } from 'react';

import {
  listDistinctRemarksForAccountAndCategory,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function useRemarkSuggestions(
  accountId: string | null | undefined,
  categoryId: string | null | undefined,
  enabled = true,
): string[] {
  const { userId } = useDataMode();
  const [pastNotes, setPastNotes] = useState<string[]>([]);

  useEffect(() => {
    if (!enabled || !userId || !accountId || !categoryId) {
      setPastNotes([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const db = await openAppDatabase();
        const notes = await listDistinctRemarksForAccountAndCategory(
          db,
          userId,
          accountId,
          categoryId,
        );
        if (!cancelled) setPastNotes(notes);
      } catch {
        if (!cancelled) setPastNotes([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, userId, accountId, categoryId]);

  return pastNotes;
}
