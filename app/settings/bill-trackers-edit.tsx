/**
 * Settings → Bill trackers → Edit / delete.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  BillTrackerForm,
  deleteBillTracker,
  getBillTracker,
  updateBillTracker,
  type BillTracker,
  type BillTrackerWriteInput,
} from '@/features/billTracker';
import { openAppDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import type { UnsavedLeaveGuardApi } from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors } from '@/ui/theme/tokens';

export default function BillTrackerEditScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const params = useLocalSearchParams<{ id: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const enterReady = useEnterTransitionReady();
  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [tracker, setTracker] = useState<BillTracker | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState<'impact' | 'final' | null>(
    null,
  );

  const load = useCallback(async () => {
    if (!userId || !id) {
      setLoadError(!id ? 'Bill tracker not found.' : 'Profile not ready.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const db = await openAppDatabase();
      const [row, profile] = await Promise.all([
        getBillTracker(db, userId, id),
        getUserProfile(db, userId),
      ]);
      if (!row) {
        setLoadError('Bill tracker not found.');
        setTracker(null);
      } else {
        setTracker(row);
      }
      if (profile) setDateDisplayFormat(profile.dateDisplayFormat);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load.');
    } finally {
      setLoading(false);
    }
  }, [userId, id]);

  useEffect(() => {
    if (!enterReady) return;
    void load();
  }, [enterReady, load]);

  async function handleSubmit(input: BillTrackerWriteInput) {
    if (!userId || !id) {
      throw new Error('Profile not ready. Restart the app and try again.');
    }
    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateBillTracker(db, userId, id, input);
      leaveGuardRef.current?.allowLeaveOnce();
      leaveAfterMutation(() => router.back());
    } catch (e) {
      setSaving(false);
      setError(e instanceof Error ? e.message : 'Could not save.');
    }
  }

  async function confirmDelete() {
    if (!userId || !id) return;
    setDeleting(true);
    setDeleteStep(null);
    try {
      const db = await openAppDatabase();
      await deleteBillTracker(db, userId, id);
      leaveGuardRef.current?.allowLeaveOnce();
      leaveAfterMutation(() => router.back());
    } catch (e) {
      setDeleting(false);
      setError(e instanceof Error ? e.message : 'Could not delete.');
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

  if (loadError || !tracker) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load bill tracker"
            body={loadError ?? 'Bill tracker not found.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.body}>
      <BillTrackerForm
        initial={tracker}
        submitLabel="Save"
        saving={saving}
        deleting={deleting}
        error={error}
        dateDisplayFormat={dateDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
        onDelete={() => setDeleteStep('impact')}
        leaveGuardRef={leaveGuardRef}
      />
      <WarningDialog
        visible={deleteStep === 'impact'}
        tone="danger"
        title="Delete this bill tracker?"
        message="This permanently removes the tracker, its statement history, payments, and notes."
        footnote="This cannot be undone except by restoring a backup."
        cancelLabel="Keep tracker"
        confirmLabel="Continue"
        confirmDestructive
        onCancel={() => setDeleteStep(null)}
        onConfirm={() => setDeleteStep('final')}
      />
      <WarningDialog
        visible={deleteStep === 'final'}
        tone="danger"
        title="Final confirmation"
        message={`Really delete “${tracker.name}”? This is permanent.`}
        cancelLabel="Keep tracker"
        confirmLabel="Delete"
        confirmDestructive
        onCancel={() => setDeleteStep(null)}
        onConfirm={() => void confirmDelete()}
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
