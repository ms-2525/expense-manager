/**
 * Shared load + drag reorder + A→Z for Settings manage lists (PRD §12.9).
 * Screens stay thin: pass storage functions; no SQL or reorder math in UI.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { SortableGridDragEndParams } from 'react-native-sortables';

import type { SortDirection } from '@/domain/listOrder';
import {
  openAppDatabase,
  type AppDatabase,
} from '@/storage/local';

import { useReorderWriteChain } from './useReorderWriteChain';

export type UseManageSortableListOptions<T> = {
  userId: string | null | undefined;
  getId: (item: T) => string;
  /** Load ordered rows for this list (storage seam only). */
  fetchRows: (db: AppDatabase, userId: string) => Promise<T[]>;
  reorder: (
    db: AppDatabase,
    userId: string,
    orderedIds: string[],
  ) => Promise<void>;
  sortAlphabetically: (
    db: AppDatabase,
    userId: string,
    direction: SortDirection,
  ) => Promise<T[]>;
  loadErrorFallback?: string;
  /** When false, skip focus auto-load (caller loads manually). Default true. */
  autoLoadOnFocus?: boolean;
};

export function useManageSortableList<T>({
  userId,
  getId,
  fetchRows,
  reorder,
  sortAlphabetically,
  loadErrorFallback = 'Could not load list.',
  autoLoadOnFocus = true,
}: UseManageSortableListOptions<T>) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyRows = useCallback((next: T[]) => {
    setRows(next);
  }, []);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    try {
      const db = await openAppDatabase();
      const list = await fetchRows(db, userId);
      applyRows(list);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : loadErrorFallback);
    } finally {
      setLoading(false);
    }
  }, [userId, fetchRows, applyRows, loadErrorFallback]);

  useFocusEffect(
    useCallback(() => {
      if (!autoLoadOnFocus) return;
      void load();
    }, [autoLoadOnFocus, load]),
  );

  const onReorderError = useCallback((message: string) => {
    setError(message);
  }, []);

  const { persistOrder, awaitPendingWrites } = useReorderWriteChain({
    userId,
    reorder,
    onError: onReorderError,
    reload: load,
    coalesceLatest: true,
  });

  const onDragEnd = useCallback(
    ({ data, fromIndex, toIndex }: SortableGridDragEndParams<T>) => {
      if (!userId || fromIndex === toIndex) return;
      applyRows(data);
      persistOrder(data.map(getId));
    },
    [userId, applyRows, persistOrder, getId],
  );

  const runAz = useCallback(
    async (direction: SortDirection) => {
      if (!userId || busy) return;
      setBusy(true);
      setError(null);
      try {
        await awaitPendingWrites();
        const db = await openAppDatabase();
        const next = await sortAlphabetically(db, userId, direction);
        applyRows(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not sort.');
      } finally {
        setBusy(false);
      }
    },
    [userId, busy, awaitPendingWrites, sortAlphabetically, applyRows],
  );

  return {
    rows,
    setRows: applyRows,
    loading,
    setLoading,
    busy,
    setBusy,
    error,
    setError,
    load,
    onDragEnd,
    runAz,
    awaitPendingWrites,
  };
}
