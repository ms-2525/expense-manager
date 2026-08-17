/**
 * Loads master scope and decides whether Option A needs an account picker.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { MasterScope, MasterType } from '@/domain/masters';
import { getMasterScope, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function useMasterScopeGate(
  masterType: MasterType,
  accountId: string | undefined,
): {
  loading: boolean;
  scope: MasterScope;
  /** True when Account-wise and no accountId → show account picker. */
  needsAccountPicker: boolean;
  error: string | null;
  reload: () => void;
} {
  const { userId } = useDataMode();
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<MasterScope>('global');
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => {
    setError(null);
    setLoading(true);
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
        try {
          const db = await openAppDatabase();
          const s = await getMasterScope(db, userId, masterType);
          if (!cancelled) {
            setScope(s);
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
    }, [userId, masterType, reloadToken]),
  );

  const needsAccountPicker =
    !loading && scope === 'account_wise' && (accountId == null || accountId === '');

  return { loading, scope, needsAccountPicker, error, reload };
}
