/**
 * App-open catch-up scan (PRD §13.5).
 * After storage is ready, present the full-screen modal when candidates exist.
 * Once per app session (Close defers; next cold open re-scans).
 */

import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';

import { listCatchUpCandidates, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function RecurringCatchUpHost() {
  const { userId, isLoading } = useDataMode();
  const router = useRouter();
  const scannedRef = useRef(false);

  useEffect(() => {
    if (isLoading || !userId || scannedRef.current) return;
    scannedRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        const db = await openAppDatabase();
        const candidates = await listCatchUpCandidates(db, userId);
        if (cancelled || candidates.length === 0) return;
        // Small delay so tabs shell mounts before modal push.
        setTimeout(() => {
          if (cancelled) return;
          router.push('/recurring-catch-up' as Href);
        }, 400);
      } catch {
        // Silent — user can still use app; no toast on open.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoading, userId, router]);

  return null;
}
