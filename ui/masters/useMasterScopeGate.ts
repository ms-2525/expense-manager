/**
 * Loads master scope and decides whether Option A needs an account picker.
 * Spinner only before the first successful scope read. Default `'global'` is
 * not a successful load. Catch keeps the last scope.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { MasterScope, MasterType } from '@/domain/masters';
import { getMasterScope, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';

export function useMasterScopeGate(
  masterType: MasterType,
  accountId: string | undefined,
): {
  loading: boolean;
  scope: MasterScope;
  /** True when Account-wise and no accountId → show account picker. */
  needsAccountPicker: boolean;
  error: string | null;
  /** False until getMasterScope has succeeded at least once. */
  hasPainted: boolean;
  reload: () => void;
} {
  const { userId } = useDataMode();
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [scope, setScope] = useState<MasterScope>('global');
  const [hasPainted, setHasPainted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const resourceKey = `master-scope:${masterType}`;

  const reload = useCallback(() => {
    setError(null);
    setReloadToken((n) => n + 1);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!userId) {
          if (!cancelled) {
            setError('Profile not ready.');
            setLoading(false);
          }
          return;
        }
        beginSoftLoad(resourceKey);
        try {
          const db = await openAppDatabase();
          const s = await getMasterScope(db, userId, masterType);
          if (!cancelled) {
            setScope(s);
            setHasPainted(true);
            markSoftPainted(resourceKey);
            setError(null);
            setLoading(false);
          }
        } catch (e) {
          if (!cancelled) {
            setError(
              e instanceof Error ? e.message : 'Could not load master scope.',
            );
            setLoading(false);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [
      userId,
      masterType,
      reloadToken,
      resourceKey,
      beginSoftLoad,
      markSoftPainted,
      setLoading,
    ]),
  );

  const needsAccountPicker =
    hasPainted &&
    scope === 'account_wise' &&
    (accountId == null || accountId === '');

  return { loading, scope, needsAccountPicker, error, hasPainted, reload };
}
