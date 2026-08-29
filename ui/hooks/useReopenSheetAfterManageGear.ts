/**
 * Close an overlay, push a stack screen, reopen the overlay on Back.
 * Used by picker Manage gears and Analysis transaction sheets.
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
  // Inline `() => setOpen(true)` must not re-run this focus effect: closeSheet
  // re-render would consume the gate while still on the host (Cards/Budget).
  const openSheetRef = useRef(openSheet);
  openSheetRef.current = openSheet;
  const closeSheetRef = useRef(closeSheet);
  closeSheetRef.current = closeSheet;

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
        openSheetRef.current();
      });
      return () => {
        cancelReopenRef.current?.();
        cancelReopenRef.current = null;
      };
    }, []),
  );

  const pressSheetGear = useCallback((onGearPress: () => void) => {
    gateRef.current.arm();
    closeSheetRef.current();
    // Wait for sheet exit before push — same-frame navigate races Fabric Modals.
    cancelNavigateRef.current?.();
    cancelNavigateRef.current = afterOverlayExit(() => {
      cancelNavigateRef.current = null;
      onGearPress();
    });
  }, []);

  return { pressSheetGear };
}
