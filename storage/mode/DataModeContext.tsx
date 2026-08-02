import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { initializeLocalDatabase } from '@/storage/local';

import {
  type DataMode,
  getDataMode,
  setDataMode as persistDataMode,
} from './dataMode';
import { SHOW_DATA_MODE_ONBOARDING } from './dataModeFlags';

type DataModeContextValue = {
  mode: DataMode | null;
  userId: string | null;
  isLoading: boolean;
  /** Persist mode + ensure local DB/schema/seed; throws on failure. */
  saveMode: (mode: DataMode) => Promise<void>;
};

const DataModeContext = createContext<DataModeContextValue | null>(null);

export function DataModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<DataMode | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const saveMode = useCallback(async (next: DataMode) => {
    await persistDataMode(next);
    const { userId: id } = await initializeLocalDatabase(next);
    setMode(next);
    setUserId(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let stored = await getDataMode();
        // First launch while picker is hidden: auto-Offline (keep onboarding code).
        if (!SHOW_DATA_MODE_ONBOARDING) {
          if (stored == null || stored !== 'offline') {
            await persistDataMode('offline');
            stored = 'offline';
          }
        }
        if (stored) {
          const { userId: id } = await initializeLocalDatabase(stored);
          if (!cancelled) {
            setMode(stored);
            setUserId(id);
          }
        } else if (!cancelled) {
          setMode(null);
          setUserId(null);
        }
      } catch {
        // Keep shell usable; mode may still be known from storage alone.
        if (!cancelled) {
          const stored = await getDataMode().catch(() => null);
          setMode(stored);
          setUserId(null);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({ mode, userId, isLoading, saveMode }),
    [mode, userId, isLoading, saveMode],
  );

  return (
    <DataModeContext.Provider value={value}>{children}</DataModeContext.Provider>
  );
}

export function useDataMode(): DataModeContextValue {
  const ctx = useContext(DataModeContext);
  if (!ctx) {
    throw new Error('useDataMode must be used within DataModeProvider');
  }
  return ctx;
}
