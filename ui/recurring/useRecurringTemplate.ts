/**
 * Load one recurring template by id — shared by detail + edit screens.
 * Sheet edit passes `enabled: enterReady`. Read-only detail stays default-on (fade hop).
 * Catch must not `setTemplate(null)` — Edit stays mounted on a failed refresh (M8-05).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  getRecurringTemplate,
  openAppDatabase,
  type RecurringTemplate,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';

type UseRecurringTemplateResult = {
  userId: string | null;
  template: RecurringTemplate | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export function useRecurringTemplate(
  id: string | undefined,
  options?: { enabled?: boolean },
): UseRecurringTemplateResult {
  const enabled = options?.enabled ?? true;
  const { userId } = useDataMode();
  const [template, setTemplate] = useState<RecurringTemplate | null>(null);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId || !id) {
      setLoading(false);
      setError(id ? 'Profile not ready. Restart the app and try again.' : null);
      return;
    }
    beginSoftLoad(`recurring-template:${id}`);
    setError(null);
    try {
      const db = await openAppDatabase();
      const row = await getRecurringTemplate(db, userId, id);
      if (!row) {
        setTemplate(null);
        setError('Template not found.');
        return;
      }
      setTemplate(row);
      markSoftPainted(`recurring-template:${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load template.');
    } finally {
      setLoading(false);
    }
  }, [userId, id, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      void reload();
    }, [enabled, reload]),
  );

  return { userId, template, loading, error, reload };
}
