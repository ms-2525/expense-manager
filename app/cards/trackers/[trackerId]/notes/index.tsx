/**
 * Tracker notes doorway — empty → edit, else → read.
 */

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { billTrackerNoteHasContent } from '@/features/billTracker';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { space } from '@/ui/theme/tokens';

export default function BillTrackerNotesEntryScreen() {
  const router = useRouter();
  const { trackerId } = useLocalSearchParams<{ trackerId: string }>();
  const { userId, isLoading: modeLoading } = useDataMode();
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (modeLoading) return;
    if (!userId || !trackerId) {
      setError(!trackerId ? 'Tracker not found.' : 'Profile not ready.');
      return;
    }
    let cancelled = false;
    setError(null);
    void (async () => {
      try {
        const db = await openAppDatabase();
        const hasContent = await billTrackerNoteHasContent(
          db,
          userId,
          trackerId,
        );
        if (cancelled) return;
        if (hasContent) {
          router.replace(
            `/cards/trackers/${trackerId}/notes/read` as Href,
          );
        } else {
          router.replace(
            `/cards/trackers/${trackerId}/notes/edit` as Href,
          );
        }
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : 'Could not open notes.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, trackerId, router, modeLoading, retryKey]);

  return (
    <Screen>
      {error ? (
        <View style={styles.errorWrap}>
          <LoadErrorState
            title="Could not open notes"
            body={error}
            onRetry={() => setRetryKey((n) => n + 1)}
          />
          <View style={styles.backWrap}>
            <Button
              label="Back"
              variant="secondary"
              onPress={() => router.back()}
            />
          </View>
        </View>
      ) : (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorWrap: { flex: 1, paddingTop: space[16], gap: space[16] },
  backWrap: { paddingHorizontal: space[16] },

});
