/**
 * When Manage is opened from an open picker sheet gear, reopen that sheet
 * after Back (form draft already survives under the stack).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { createManageGearReopenGate } from '@/ui/hooks/manageGearReopenGate';
import { afterOverlayExit } from '@/ui/motion';

/**
 * @param openSheet — same opener used for guided `openRequestId` bumps
 * @param closeSheet — dismiss the sheet before Manage navigation
 * @returns `pressSheetGear` — wrap `onGearPress` for the open-sheet title gear only
 */
export function useReopenSheetAfterManageGear(
  openSheet: () => void,
  closeSheet: () => void,
): {
  pressSheetGear: (onGearPress: () => void) => void;
} {
  const gateRef = useRef(createManageGearReopenGate());
  const cancelReopenRef = useRef<(() => void) | null>(null);
  const cancelNavigateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelReopenRef.current?.();
      cancelReopenRef.current = null;
      cancelNavigateRef.current?.();
      cancelNavigateRef.current = null;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!gateRef.current.consumeOnFocus()) return;
      cancelReopenRef.current?.();
      cancelReopenRef.current = afterOverlayExit(() => {
        cancelReopenRef.current = null;
        openSheet();
      });
      return () => {
        cancelReopenRef.current?.();
        cancelReopenRef.current = null;
      };
    }, [openSheet]),
  );

  const pressSheetGear = useCallback(
    (onGearPress: () => void) => {
      gateRef.current.arm();
      closeSheet();
      // Wait for sheet exit before push — same-frame navigate races Fabric Modals.
      cancelNavigateRef.current?.();
      cancelNavigateRef.current = afterOverlayExit(() => {
        cancelNavigateRef.current = null;
        onGearPress();
      });
    },
    [closeSheet],
  );

  return { pressSheetGear };
}
