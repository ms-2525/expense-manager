/**
 * Account sticky-note entry — has-content badge + navigate to notes.
 * Shared by account month / recent list headers and Cards card detail.
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import { accountNoteHasContent, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function useAccountNotesEntry(accountId: string | undefined): {
  hasNotes: boolean;
  openNotes: () => void;
} {
  const router = useRouter();
  const { userId } = useDataMode();
  const [hasNotes, setHasNotes] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!userId || !accountId) {
        setHasNotes(false);
        return;
      }
      let cancelled = false;
      void (async () => {
        const db = await openAppDatabase();
        const next = await accountNoteHasContent(db, userId, accountId);
        if (!cancelled) setHasNotes(next);
      })();
      return () => {
        cancelled = true;
      };
    }, [userId, accountId]),
  );

  const openNotes = useCallback(() => {
    if (!accountId) return;
    router.push(`/accounts/${accountId}/notes` as Href);
  }, [accountId, router]);

  return { hasNotes, openNotes };
}
