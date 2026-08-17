/**
 * Entry: open account notes — empty → edit, else → read.
 */

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { accountNoteHasContent, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { colors, space } from '@/ui/theme/tokens';

export default function AccountNotesEntryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId, isLoading: modeLoading } = useDataMode();
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (modeLoading) return;
    if (!userId || !id) {
      setError(!id ? 'Account not found.' : 'Profile not ready.');
      return;
    }
    let cancelled = false;
    setError(null);
    void (async () => {
      try {
        const db = await openAppDatabase();
        const hasContent = await accountNoteHasContent(db, userId, id);
        if (cancelled) return;
        if (hasContent) {
          router.replace(`/accounts/${id}/notes/read` as Href);
        } else {
          router.replace(`/accounts/${id}/notes/edit` as Href);
        }
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : 'Could not open account notes.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, id, router, modeLoading, retryKey]);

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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
  },
  backWrap: {
    marginTop: space[12],
    width: '100%',
  },
});
