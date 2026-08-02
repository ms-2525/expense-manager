/**
 * Soft refresh loading — spinner only until the first successful paint for a
 * resource key. Same-key reloads (tab re-focus, pull-to-refresh style) keep
 * settled UI on screen while data updates in place.
 */

import { useCallback, useRef, useState } from 'react';

export function useSoftRefreshLoading(initialLoading = true) {
  const paintedKeyRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(initialLoading);

  /**
   * Start a load. Shows spinner only when this `resourceKey` has never
   * painted successfully (or differs from the last painted key).
   */
  const beginSoftLoad = useCallback((resourceKey: string) => {
    if (paintedKeyRef.current !== resourceKey) {
      setLoading(true);
    }
  }, []);

  /** Mark `resourceKey` as successfully painted (settled UI is trustworthy). */
  const markSoftPainted = useCallback((resourceKey: string) => {
    paintedKeyRef.current = resourceKey;
  }, []);

  /** Drop painted state (e.g. resource not found — next load should spinner). */
  const clearSoftPainted = useCallback(() => {
    paintedKeyRef.current = null;
  }, []);

  return {
    loading,
    setLoading,
    beginSoftLoad,
    markSoftPainted,
    clearSoftPainted,
  };
}
