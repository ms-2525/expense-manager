/**
 * Shared load / retry / optimistic-save shell for profile Settings screens
 * (date, amount, FY, currency). Ticket 04d honesty: load failures surface;
 * failed optimistic save rolls back.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { openAppDatabase, type AppDatabase } from '@/storage/local';
import { getUserProfile, type UserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  createExclusiveActionLock,
  runExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { space } from '@/ui/theme/tokens';

type UseProfileSettingScreenOptions = {
  /** Copy profile fields into local screen state. */
  applyProfile: (profile: UserProfile) => void;
  /** When getUserProfile returns null. */
  notFoundMessage: string;
  /** Catch fallback when load throws. */
  loadErrorFallback: string;
};

export function useProfileSettingScreen({
  applyProfile,
  notFoundMessage,
  loadErrorFallback,
}: UseProfileSettingScreenOptions) {
  const { userId } = useDataMode();
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const writeLockRef = useRef(createExclusiveActionLock());
  const hasPaintedRef = useRef(false);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      if (!hasPaintedRef.current) {
        setLoadFailed(true);
      }
      setError('Profile not ready.');
      return;
    }
    beginSoftLoad('profile-setting');
    setError(null);
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      if (!profile) {
        if (!hasPaintedRef.current) {
          setLoadFailed(true);
        }
        setError(notFoundMessage);
        return;
      }
      applyProfile(profile);
      hasPaintedRef.current = true;
      markSoftPainted('profile-setting');
      setLoadFailed(false);
    } catch (e) {
      if (!hasPaintedRef.current) {
        setLoadFailed(true);
      }
      setError(e instanceof Error ? e.message : loadErrorFallback);
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    applyProfile,
    notFoundMessage,
    loadErrorFallback,
    beginSoftLoad,
    markSoftPainted,
    setLoading,
  ]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  /**
   * Paint next value immediately; on write failure restore previous and set error.
   * No-op when unchanged, load failed, or profile not ready. A second tap
   * while a write is in flight is ignored (exclusive lock).
   */
  const saveOptimistic = useCallback(
    async <T,>(args: {
      next: T;
      current: T;
      setLocal: (value: T) => void;
      write: (db: AppDatabase, userId: string) => Promise<unknown>;
      saveErrorFallback: string;
    }) => {
      const { next, current, setLocal, write, saveErrorFallback } = args;
      await runExclusiveAction(writeLockRef.current, async () => {
        if (!userId || next === current || loadFailed) return;
        setSaving(true);
        setError(null);
        const previous = current;
        setLocal(next);
        try {
          const db = await openAppDatabase();
          await write(db, userId);
        } catch (e) {
          setLocal(previous);
          setError(e instanceof Error ? e.message : saveErrorFallback);
        } finally {
          setSaving(false);
        }
      });
    },
    [userId, loadFailed],
  );

  /** Explicit Save button path (currency) — no optimistic paint. */
  const runWrite = useCallback(
    async (args: {
      write: (db: AppDatabase, userId: string) => Promise<unknown>;
      onSuccess?: () => void | Promise<void>;
      saveErrorFallback: string;
    }) => {
      await runExclusiveAction(writeLockRef.current, async () => {
        if (!userId || loadFailed) return;
        setSaving(true);
        setError(null);
        try {
          const db = await openAppDatabase();
          await args.write(db, userId);
          await args.onSuccess?.();
        } catch (e) {
          setError(
            e instanceof Error ? e.message : args.saveErrorFallback,
          );
        } finally {
          setSaving(false);
        }
      });
    },
    [userId, loadFailed],
  );

  return {
    userId,
    loading,
    loadFailed,
    saving,
    error,
    setError,
    load,
    saveOptimistic,
    runWrite,
  };
}

/** Loading / retry chrome shared by profile Settings detail screens. */
export function ProfileSettingLoadGate({
  loading,
  loadFailed,
  error,
  loadErrorFallback,
  onRetry,
  children,
}: {
  loading: boolean;
  loadFailed: boolean;
  error: string | null;
  loadErrorFallback: string;
  onRetry: () => void;
  children: ReactNode;
}) {
  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={gateStyles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (loadFailed) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={gateStyles.centered}>
          <LoadErrorState
            title="Could not load settings"
            body={error ?? loadErrorFallback}
            onRetry={onRetry}
          />
        </View>
      </Screen>
    );
  }

  return <>{children}</>;
}

const gateStyles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[24],
    gap: space[16],
  },
});
