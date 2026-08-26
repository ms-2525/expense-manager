/**
 * Tracker sticky-note entry — same shape as useAccountNotesEntry.
 * Cards tracker-detail header. Pair with AccountNotesIconButton.
 * Do not open SQLite from the route.
 */

import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

import { billTrackerNotesHref } from '../routes';
import { billTrackerNoteHasContent } from '../storage/notes';

export function useBillTrackerNotesEntry(trackerId: string | undefined): {
  hasNotes: boolean;
  openNotes: () => void;
} {
  const router = useRouter();
  const { userId } = useDataMode();
  const [hasNotes, setHasNotes] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!userId || !trackerId) {
        setHasNotes(false);
        return;
      }
      let cancelled = false;
      void (async () => {
        const db = await openAppDatabase();
        const next = await billTrackerNoteHasContent(db, userId, trackerId);
        if (!cancelled) setHasNotes(next);
      })();
      return () => {
        cancelled = true;
      };
    }, [userId, trackerId]),
  );

  const openNotes = useCallback(() => {
    if (!trackerId) return;
    router.push(billTrackerNotesHref(trackerId) as Href);
  }, [trackerId, router]);

  return { hasNotes, openNotes };
}
