/**
 * payeeId → aliases for picker search and SMS match.
 * Reloads on focus so aliases added via the Payee manage gear apply
 * without remounting the form.
 */

import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

import { SMS_PAYEE_ALIASES_ENABLED } from '../config';
import {
  groupAliasesByPayee,
  listPayeeAliasesForUser,
} from '../storage/store';

const EMPTY = new Map<string, string[]>();

export function usePayeeAliasIndex(
  enabled: boolean = SMS_PAYEE_ALIASES_ENABLED,
): { aliasesByPayee: Map<string, string[]>; ready: boolean } {
  const { userId } = useDataMode();
  const [map, setMap] = useState<Map<string, string[]>>(EMPTY);
  /** Initial SQLite read done (rows or empty) — SMS fill waits for this so
   * a name-only single hit never flashes before aliases resolve. */
  const [ready, setReady] = useState(false);

  const load = useCallback(
    async (isCancelled?: () => boolean) => {
      if (!enabled || !userId) {
        if (!isCancelled?.()) {
          setMap(EMPTY);
          setReady(true);
        }
        return;
      }
      try {
        const db = await openAppDatabase();
        const rows = await listPayeeAliasesForUser(db, userId);
        if (!isCancelled?.()) {
          setMap(groupAliasesByPayee(rows));
          setReady(true);
        }
      } catch {
        if (!isCancelled?.()) {
          setMap(EMPTY);
          setReady(true);
        }
      }
    },
    [enabled, userId],
  );

  useEffect(() => {
    let cancelled = false;
    void load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  // Manage gear pushes a new route; the form stays mounted underneath.
  // Reload when this route regains focus so a just-added alias matches.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { aliasesByPayee: map, ready };
}
