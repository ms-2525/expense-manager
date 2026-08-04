/**
 * Entry: open account notes — empty → edit, else → read.
 */

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { accountNoteHasContent, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Screen } from '@/ui/components/Screen';
import { colors } from '@/ui/theme/tokens';

export default function AccountNotesEntryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !id) return;
    let cancelled = false;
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
  }, [userId, id, router]);

  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {error ? null : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
      </View>
    </Screen>
  );
}
