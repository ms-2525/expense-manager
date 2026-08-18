/**
 * Load one recurring template by id — shared by detail + edit screens.
 * Sheet edit passes `enabled: enterReady`. Read-only detail stays default-on (fade hop).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  getRecurringTemplate,
  openAppDatabase,
  type RecurringTemplate,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId || !id) {
      setTemplate(null);
      setLoading(false);
      setError(id ? 'Profile not ready. Restart the app and try again.' : null);
      return;
    }
    setError(null);
    try {
      const db = await openAppDatabase();
      const row = await getRecurringTemplate(db, userId, id);
      setTemplate(row);
      if (!row) setError('Template not found.');
    } catch (e) {
      setTemplate(null);
      setError(e instanceof Error ? e.message : 'Could not load template.');
    } finally {
      setLoading(false);
    }
  }, [userId, id]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      void reload();
    }, [enabled, reload]),
  );

  return { userId, template, loading, error, reload };
}
