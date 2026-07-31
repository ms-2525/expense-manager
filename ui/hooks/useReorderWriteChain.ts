/**
 * Serial SQLite reorder writes with optional latest-wins coalescing.
 * Flat manage lists coalesce; multi-group lists (subcategories) must not
 * overwrite a pending other group's order mid-chain (ticket 04c).
 */

import { useCallback, useRef } from 'react';

import {
  openAppDatabase,
  type AppDatabase,
} from '@/storage/local';

export type UseReorderWriteChainOptions = {
  userId: string | null | undefined;
  reorder: (
    db: AppDatabase,
    userId: string,
    orderedIds: string[],
  ) => Promise<void>;
  /** Surface error text (screen sets error banner / notice). */
  onError: (message: string) => void;
  /** Reload storage truth after a failed persist. */
  reload: () => Promise<void>;
  /**
   * When true (default), rapid drags keep only the latest id list.
   * Set false when multiple independent lists share one chain (subcategories).
   */
  coalesceLatest?: boolean;
};

export function useReorderWriteChain({
  userId,
  reorder,
  onError,
  reload,
  coalesceLatest = true,
}: UseReorderWriteChainOptions) {
  const writeChainRef = useRef(Promise.resolve());
  const pendingIdsRef = useRef<string[] | null>(null);

  const awaitPendingWrites = useCallback(async () => {
    await writeChainRef.current.catch(() => undefined);
  }, []);

  const persistOrder = useCallback(
    (ids: string[]) => {
      if (!userId || ids.length === 0) return;

      if (coalesceLatest) {
        pendingIdsRef.current = ids;
        writeChainRef.current = writeChainRef.current
          .catch(() => undefined)
          .then(async () => {
            const latest = pendingIdsRef.current;
            if (!latest || !userId) return;
            pendingIdsRef.current = null;
            try {
              const db = await openAppDatabase();
              await reorder(db, userId, latest);
            } catch (e) {
              onError(
                e instanceof Error ? e.message : 'Could not save order.',
              );
              await reload();
            }
          });
        return;
      }

      const snapshot = ids;
      writeChainRef.current = writeChainRef.current
        .catch(() => undefined)
        .then(async () => {
          if (!userId) return;
          try {
            const db = await openAppDatabase();
            await reorder(db, userId, snapshot);
          } catch (e) {
            onError(
              e instanceof Error ? e.message : 'Could not save order.',
            );
            await reload();
          }
        });
    },
    [userId, reorder, onError, reload, coalesceLatest],
  );

  return { persistOrder, awaitPendingWrites };
}
