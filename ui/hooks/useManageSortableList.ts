/**
 * Shared load + drag reorder + A→Z for Settings manage lists (PRD §12.9).
 *
 * A→Z is the same path as drag at app level:
 *   1. Plan order in pure domain code (instant)
 *   2. Paint rows immediately
 *   3. Persist via dense `reorder` (same SQLite UPDATE as drag)
 *
 * Screens never wait on a cold DB write to show sorted order. Partitioned
 * lists (e.g. categories by kind) pass `getSortPartition` — still one shared
 * plan + reorder loop, not a one-off sort API.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import type { SortableGridDragEndParams } from 'react-native-sortables';

import {
  planAlphabeticalListOrder,
  type SortDirection,
} from '@/domain/listOrder';
import {
  openAppDatabase,
  type AppDatabase,
} from '@/storage/local';

import { useReorderWriteChain } from './useReorderWriteChain';
import { useSoftRefreshLoading } from './useSoftRefreshLoading';

export type UseManageSortableListOptions<T> = {
  userId: string | null | undefined;
  getId: (item: T) => string;
  /**
   * Sort key for A→Z / Z→A (name, zero-padded percent bp, …).
   * Must match what storage would use for alphabetical order.
   */
  getSortKey: (item: T) => string;
  /**
   * When set, each partition is sorted and persisted independently
   * (category kind, etc.). Omit for a single dense list.
   */
  getSortPartition?: (item: T) => string;
  /** Load ordered rows for this list (storage seam only). */
  fetchRows: (db: AppDatabase, userId: string) => Promise<T[]>;
  /** Dense reorder write — same function drag uses. */
  reorder: (
    db: AppDatabase,
    userId: string,
    orderedIds: string[],
  ) => Promise<void>;
  loadErrorFallback?: string;
  /** When false, skip focus auto-load (caller loads manually). Default true. */
  autoLoadOnFocus?: boolean;
};

export function useManageSortableList<T>({
  userId,
  getId,
  getSortKey,
  getSortPartition,
  fetchRows,
  reorder,
  loadErrorFallback = 'Could not load list.',
  autoLoadOnFocus = true,
}: UseManageSortableListOptions<T>) {
  const [rows, setRows] = useState<T[]>([]);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const applyRows = useCallback((next: T[]) => {
    rowsRef.current = next;
    setRows(next);
  }, []);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    beginSoftLoad(`manage:${userId}`);
    try {
      const db = await openAppDatabase();
      const list = await fetchRows(db, userId);
      applyRows(list);
      setError(null);
      markSoftPainted(`manage:${userId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : loadErrorFallback);
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    fetchRows,
    applyRows,
    loadErrorFallback,
    beginSoftLoad,
    markSoftPainted,
    setLoading,
  ]);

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
      setError(null);

      const { rows: planned, orderedIdGroups } = planAlphabeticalListOrder(
        rowsRef.current,
        {
          getId,
          getSortKey,
          direction,
          getPartitionKey: getSortPartition,
        },
      );
      // Paint first — never block the list on SQLite.
      applyRows(planned);

      setBusy(true);
      try {
        await awaitPendingWrites();
        const db = await openAppDatabase();
        for (const ids of orderedIdGroups) {
          if (ids.length === 0) continue;
          await reorder(db, userId, ids);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not sort.');
        await load();
      } finally {
        setBusy(false);
      }
    },
    [
      userId,
      busy,
      getId,
      getSortKey,
      getSortPartition,
      applyRows,
      awaitPendingWrites,
      reorder,
      load,
    ],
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
