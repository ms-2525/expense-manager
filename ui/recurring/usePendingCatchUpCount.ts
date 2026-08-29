/**
 * Pending catch-up row count for header badges (Home + Settings → Recurring).
 * Manual entry only — catch-up is never auto-opened on app launch.
 * A loading or failed 0 is not a confirmed empty (M8-04).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listCatchUpCandidates, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export type PendingCatchUpCountState = {
  count: number;
  loadSucceeded: boolean;
};

export function usePendingCatchUpCount(): PendingCatchUpCountState {
  const { userId } = useDataMode();
  const [count, setCount] = useState(0);
  const [loadSucceeded, setLoadSucceeded] = useState(false);

  const load = useCallback(async () => {
    if (!userId) {
      return;
    }
    try {
      const db = await openAppDatabase();
      const candidates = await listCatchUpCandidates(db, userId);
      setCount(candidates.length);
      setLoadSucceeded(true);
    } catch {
      // Keep last good count. Do not treat 0 as confirmed empty.
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { count, loadSucceeded };
}
