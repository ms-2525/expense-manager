/**
 * Shared load / retry / optimistic-save shell for profile Settings screens
 * (date, amount, FY, currency). Ticket 04d honesty: load failures surface;
 * failed optimistic save rolls back.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { openAppDatabase, type AppDatabase } from '@/storage/local';
import { getUserProfile, type UserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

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
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setLoadFailed(true);
      setError('Profile not ready.');
      return;
    }
    setLoading(true);
    setError(null);
    setLoadFailed(false);
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      if (!profile) {
        setLoadFailed(true);
        setError(notFoundMessage);
        return;
      }
      applyProfile(profile);
    } catch (e) {
      setLoadFailed(true);
      setError(e instanceof Error ? e.message : loadErrorFallback);
    } finally {
      setLoading(false);
    }
  }, [userId, applyProfile, notFoundMessage, loadErrorFallback]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  /**
   * Paint next value immediately; on write failure restore previous and set error.
   * No-op when unchanged, already saving, load failed, or profile not ready.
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
      if (!userId || next === current || saving || loadFailed) return;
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
    },
    [userId, saving, loadFailed],
  );

  /** Explicit Save button path (currency) — no optimistic paint. */
  const runWrite = useCallback(
    async (args: {
      write: (db: AppDatabase, userId: string) => Promise<unknown>;
      onSuccess?: () => void | Promise<void>;
      saveErrorFallback: string;
    }) => {
      if (!userId || saving || loadFailed) return;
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
    },
    [userId, saving, loadFailed],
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
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (loadFailed) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={gateStyles.centered}>
          <Text style={gateStyles.loadError}>
            {error ?? loadErrorFallback}
          </Text>
          <Button
            label="Retry"
            variant="primary"
            onPress={onRetry}
            style={gateStyles.retryBtn}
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
  loadError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
  retryBtn: {
    minWidth: 140,
  },
});
