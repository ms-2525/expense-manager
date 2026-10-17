import { useCallback, useEffect, useRef, useState } from 'react';

import { afterOverlayExit } from '@/ui/motion/afterOverlayExit';

/**
 * Hide a popup before an Android system screen, then show it again only
 * after that screen's promise settles.
 *
 * Leave the popup unmounted (`away`) for the whole trip. Setting `visible`
 * false is not enough: `useOverlayMount` keeps the native Modal up for the
 * exit clock, and a Modal left up across another activity does not come
 * back — the next Back only flashes it.
 *
 * `showAgain` is the on-screen control (permissions icon, reminder bell)
 * when the user leaves that system screen without closing it.
 */
export function useHideOverlayForSystemScreen(): {
  away: boolean;
  busy: boolean;
  /** Cancels an in-flight trip. Returns true when a trip was actually in progress. */
  showAgain: () => boolean;
  runAway: (
    task: (stillCurrent: () => boolean) => Promise<void>,
  ) => Promise<void>;
} {
  const [away, setAway] = useState(false);
  const [busy, setBusy] = useState(false);
  const tripRef = useRef(false);
  const tripGen = useRef(0);
  const cancelExitRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelExitRef.current?.();
    };
  }, []);

  const showAgain = useCallback(() => {
    const interrupted =
      tripRef.current || cancelExitRef.current != null;
    cancelExitRef.current?.();
    cancelExitRef.current = null;
    tripGen.current += 1;
    tripRef.current = false;
    setBusy(false);
    setAway(false);
    return interrupted;
  }, []);

  const runAway = useCallback(
    async (task: (stillCurrent: () => boolean) => Promise<void>) => {
      if (tripRef.current) return;
      const gen = ++tripGen.current;
      tripRef.current = true;
      setBusy(true);
      setAway(true);
      const stillCurrent = () =>
        mountedRef.current && tripGen.current === gen;
      try {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            cancelExitRef.current = null;
            resolve();
          };
          const cancelTimer = afterOverlayExit(finish);
          if (!settled) {
            cancelExitRef.current = () => {
              cancelTimer();
              finish();
            };
          }
        });
        if (!stillCurrent()) return;
        await task(stillCurrent);
      } finally {
        if (tripRef.current && tripGen.current === gen) {
          tripRef.current = false;
        }
        if (!stillCurrent()) return;
        setBusy(false);
        setAway(false);
      }
    },
    [],
  );

  return { away, busy, showAgain, runAway };
}
