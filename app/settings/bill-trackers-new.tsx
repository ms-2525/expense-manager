/**
 * Settings → Bill trackers → Add.
 */

import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  BillTrackerForm,
  createBillTracker,
  type BillTrackerWriteInput,
} from '@/features/billTracker';
import { openAppDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import type { UnsavedLeaveGuardApi } from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors } from '@/ui/theme/tokens';

export default function BillTrackerNewScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const enterReady = useEnterTransitionReady();
  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoadError('Profile not ready. Restart the app and try again.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      if (profile) setDateDisplayFormat(profile.dateDisplayFormat);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!enterReady) return;
    void load();
  }, [enterReady, load]);

  async function handleSubmit(input: BillTrackerWriteInput) {
    if (!userId) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await createBillTracker(db, userId, input);
      leaveGuardRef.current?.allowLeaveOnce();
      leaveAfterMutation(() => router.back());
    } catch (e) {
      setSaving(false);
      setError(e instanceof Error ? e.message : 'Could not save.');
    }
  }

  if (!enterReady) {
    return <SheetEnterShell />;
  }

  if (loading) {
    return (
      <Screen edges={['left', 'right']}>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (loadError) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not open form"
            body={loadError}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.body}>
      <BillTrackerForm
        submitLabel="Save"
        saving={saving}
        error={error}
        dateDisplayFormat={dateDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
        leaveGuardRef={leaveGuardRef}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, backgroundColor: colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
