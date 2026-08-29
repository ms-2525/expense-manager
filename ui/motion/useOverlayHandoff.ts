import { useCallback, useEffect, useRef } from 'react';

import { afterOverlayReplace } from '@/ui/motion/afterOverlayExit';

/**
 * Close overlay A then open B, cancelling a superseded wait on unmount.
 * Use for Budget (and any other replace-chain). Nested pickers stay false.
 */
export function useOverlayHandoff() {
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, []);

  return useCallback((replacing: boolean, next: () => void) => {
    cancelRef.current?.();
    cancelRef.current = afterOverlayReplace(replacing, () => {
      cancelRef.current = null;
      next();
    });
  }, []);
}
