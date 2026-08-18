/**
 * Gates screen *content* until the navigator finishes animating in.
 *
 * Native stack transitions (esp. sheet `fade_from_bottom`) start as soon as the
 * route mounts. Showing a spinner, running SQLite, or mounting a heavy form
 * during the enter either chops the animation or feels mid-transition busy.
 *
 * Pattern:
 * - While `false`: `<SheetEnterShell />` only; do not start heavy work yet.
 * - When `true`: load data / show spinner / mount form.
 *
 * Sheet tools that use this: Search, Add/Edit transaction, transaction view,
 * New/Edit account, Edit notes, New/Edit recurring, catch-up. SMS inbox also
 * waits (push route). Do not add it to Settings fade hops.
 *
 * Waits for the longer of InteractionManager settle and the sheet duration so
 * we do not paint content on the last frames of the native enter.
 */

import { useEffect, useState } from 'react';
import { InteractionManager } from 'react-native';

import { motionDuration } from '@/ui/motion/tokens';

export function useEnterTransitionReady(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let interactionsDone = false;
    let minDurationDone = false;

    const tryReady = () => {
      if (!cancelled && interactionsDone && minDurationDone) {
        setReady(true);
      }
    };

    const task = InteractionManager.runAfterInteractions(() => {
      interactionsDone = true;
      tryReady();
    });

    const minTimer = setTimeout(() => {
      minDurationDone = true;
      tryReady();
    }, motionDuration.sheet);

    // Hard cap if InteractionManager never fires (some Android edge cases).
    const capTimer = setTimeout(() => {
      if (!cancelled) setReady(true);
    }, motionDuration.sheet + 120);

    return () => {
      cancelled = true;
      task.cancel();
      clearTimeout(minTimer);
      clearTimeout(capTimer);
    };
  }, []);

  return ready;
}
