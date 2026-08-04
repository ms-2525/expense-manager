/**
 * App-open catch-up scan (PRD §13.5).
 * After storage is ready + Home tabs mount, present the full-screen modal when
 * there are *new* pending candidates.
 *
 * Close / Back defers that exact pending set (AsyncStorage fingerprint) so
 * Expo reload / cold open does not dump the user on catch-up again until the
 * set changes. Manual open from Settings still always works.
 */

import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';

import {
  listCatchUpCandidates,
  openAppDatabase,
} from '@/storage/local';
import {
  deferCatchUpPrompt,
  shouldAutoPromptCatchUp,
} from '@/storage/local/recurringCatchUpPrompt';
import { useDataMode } from '@/storage/mode/DataModeContext';

/** Survives component remount within the same JS runtime (not full reload). */
let autoPromptAttemptedThisRuntime = false;

export function RecurringCatchUpHost() {
  const { userId, isLoading } = useDataMode();
  const router = useRouter();
  const scannedRef = useRef(false);

  useEffect(() => {
    if (isLoading || !userId || scannedRef.current) return;
    if (autoPromptAttemptedThisRuntime) return;
    scannedRef.current = true;
    autoPromptAttemptedThisRuntime = true;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      try {
        const db = await openAppDatabase();
        const candidates = await listCatchUpCandidates(db, userId);
        if (cancelled || candidates.length === 0) return;
        const shouldPrompt = await shouldAutoPromptCatchUp(candidates);
        if (cancelled || !shouldPrompt) return;
        // Mark this set deferred *before* push so a reload (dev or OS) does not
        // re-open the same list. New dues change the fingerprint and re-prompt.
        await deferCatchUpPrompt(candidates);
        if (cancelled) return;
        // Delay so index → tabs shell mounts; catch-up is pushed *on top* of Home.
        timeoutId = setTimeout(() => {
          if (cancelled) return;
          router.push('/recurring-catch-up' as Href);
        }, 400);
      } catch {
        // Silent — user can still use app; no toast on open.
      }
    })();

    return () => {
      cancelled = true;
      if (timeoutId != null) clearTimeout(timeoutId);
    };
  }, [isLoading, userId, router]);

  return null;
}
