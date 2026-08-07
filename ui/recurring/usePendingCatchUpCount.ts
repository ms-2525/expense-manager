/**
 * Pending catch-up row count for header badges (Home + Settings → Recurring).
 * Manual entry only — catch-up is never auto-opened on app launch.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listCatchUpCandidates, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function usePendingCatchUpCount(): number {
  const { userId } = useDataMode();
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    if (!userId) {
      setCount(0);
      return;
    }
    try {
      const db = await openAppDatabase();
      const candidates = await listCatchUpCandidates(db, userId);
      setCount(candidates.length);
    } catch {
      setCount(0);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return count;
}
