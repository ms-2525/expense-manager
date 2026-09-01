/**
 * Capture list scroll before pushing a transaction, then restore after Back.
 * Popup sheets keep their own Load-next snapshot; this is the full-page path
 * (Cashback amount, Search, Global, account ledger).
 */

import { useCallback, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import {
  analysisSheetRestoreIsReady,
  analysisSheetRestoreScrollY,
  captureListScrollRestore,
  type AnalysisSheetTxnRestore,
} from '@/ui/analysis/analysisSheetTxnRestore';

export function useRestoreTxnListScroll() {
  const scrollYRef = useRef(0);
  const restoreRef = useRef<AnalysisSheetTxnRestore | null>(null);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollYRef.current = event.nativeEvent.contentOffset.y;
    },
    [],
  );

  const captureBeforePush = useCallback(() => {
    restoreRef.current = captureListScrollRestore(scrollYRef.current);
  }, []);

  const clearRestore = useCallback(() => {
    restoreRef.current = null;
  }, []);

  const tryRestore = useCallback(
    (scrollTo: (y: number) => void, contentHeight?: number) => {
      const status = analysisSheetRestoreIsReady(
        restoreRef.current,
        contentHeight,
      );
      if (status === 'none' || status === 'pending') return;
      if (status === 'cleared') {
        restoreRef.current = null;
        return;
      }
      scrollTo(analysisSheetRestoreScrollY(restoreRef.current));
      restoreRef.current = null;
    },
    [],
  );

  return { handleScroll, captureBeforePush, tryRestore, clearRestore };
}
