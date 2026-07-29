import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  type DataMode,
  getDataMode,
  setDataMode as persistDataMode,
} from './dataMode';

type DataModeContextValue = {
  mode: DataMode | null;
  isLoading: boolean;
  /** Persist mode; throws on failure (caller shows error). */
  saveMode: (mode: DataMode) => Promise<void>;
};

const DataModeContext = createContext<DataModeContextValue | null>(null);

export function DataModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<DataMode | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await getDataMode();
        if (!cancelled) setMode(stored);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveMode = useCallback(async (next: DataMode) => {
    await persistDataMode(next);
    setMode(next);
  }, []);

  const value = useMemo(
    () => ({ mode, isLoading, saveMode }),
    [mode, isLoading, saveMode],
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
