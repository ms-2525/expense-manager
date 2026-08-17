/**
 * Force landscape while the cash-flow calendar wide view is open,
 * then restore upright portrait.
 */

import { useEffect } from 'react';

import {
  lockLandscape,
  lockPortrait,
} from '@/ui/orientation/screenOrientation';

export function useCalendarLandscapeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    void lockLandscape();
    return () => {
      void lockPortrait();
    };
  }, [active]);
}
