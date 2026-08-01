/**
 * Account hops for stack path titles.
 * - `useAccountPathSegment` — load one account into a path segment
 * - `useAccountScopedPathTitle` — master list: Root › Account
 */

import { useEffect, useMemo, useState } from 'react';

import { getAccount, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';

/**
 * Loads `accountId` into a path segment (name + emoji).
 * Returns null when missing, loading, or not found.
 */
export function useAccountPathSegment(
  accountId?: string | null,
): StackPathSegment | null {
  const { userId } = useDataMode();
  const [segment, setSegment] = useState<StackPathSegment | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!accountId || !userId) {
      setSegment(null);
      return;
    }
    (async () => {
      try {
        const db = await openAppDatabase();
        const account = await getAccount(db, userId, accountId);
        if (cancelled) return;
        setSegment(account ? accountPathSegment(account) : null);
      } catch {
        // Non-critical chrome: keep header usable without the account hop.
        if (!cancelled) setSegment(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId, userId]);

  return segment;
}

/**
 * Master manage screens: static root title, or `Root › Account` when
 * Account-wise list is open for one account.
 */
export function useAccountScopedPathTitle(
  rootLabel: string,
  accountId?: string | null,
): void {
  const accountSegment = useAccountPathSegment(accountId);

  const segments = useMemo((): StackPathSegment[] | null => {
    const root = rootLabel.trim();
    if (!root) return null;
    // No account hop → leave static layout title alone.
    if (!accountId) return null;
    if (accountSegment) {
      return [{ label: root }, accountSegment];
    }
    // Account still loading — show root so the header is not empty.
    return [{ label: root }];
  }, [rootLabel, accountId, accountSegment]);

  useStackPathTitle(segments);
}
