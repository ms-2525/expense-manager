/**
 * Cards hub — load tracker tiles. Revalidates on focus.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { todayIsoLocal } from '@/domain/dates';
import {
  loadBillTrackerHubRows,
  type BillTrackerHubRow,
} from '../storage/store';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function useBillTrackersHub(): {
  rows: BillTrackerHubRow[];
  todayIso: string;
  loading: boolean;
  error: string | null;
  reload: () => void;
} {
  const { userId } = useDataMode();
  const [rows, setRows] = useState<BillTrackerHubRow[]>([]);
  const [todayIso, setTodayIso] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    try {
      const db = await openAppDatabase();
      const today = todayIsoLocal();
      const next = await loadBillTrackerHubRows(db, userId, today);
      setRows(next);
      setTodayIso(today);
      setError(null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load bill trackers.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { rows, todayIso, loading, error, reload: () => void load() };
}
