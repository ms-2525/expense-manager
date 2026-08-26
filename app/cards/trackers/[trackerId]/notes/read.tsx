/**
 * Bill tracker notes read view.
 */

import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type Href,
} from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { hasAccountNotesContent } from '@/domain/accountNotes';
import {
  getBillTracker,
  getBillTrackerNote,
  listAttachmentsForBillTrackerNote,
} from '@/features/billTracker';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { AttachmentStrip } from '@/ui/attachments/AttachmentStrip';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { ViewOnlyHintStrip } from '@/ui/components/ViewOnlyHintStrip';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import {
  toAttachmentDraftItems,
  type AttachmentListItem,
} from '@/ui/attachments/toAttachmentDraftItems';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export default function BillTrackerNotesReadScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { trackerId } = useLocalSearchParams<{ trackerId: string }>();
  const { userId } = useDataMode();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('Notes');
  const [body, setBody] = useState('');
  const [items, setItems] = useState<AttachmentListItem[]>([]);
  const [viewer, setViewer] = useState<AttachmentListItem | null>(null);

  const reload = useCallback(async () => {
    if (!userId || !trackerId) {
      setLoading(false);
      setError(!trackerId ? 'Tracker not found.' : 'Profile not ready.');
      return;
    }
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const tracker = await getBillTracker(db, userId, trackerId);
      setTitle(tracker?.name ?? 'Notes');
      const note = await getBillTrackerNote(db, userId, trackerId);
      if (!note) {
        router.replace(`/cards/trackers/${trackerId}/notes/edit` as Href);
        return;
      }
      const rows = await listAttachmentsForBillTrackerNote(db, userId, note.id);
      if (!hasAccountNotesContent(note.body, rows.length)) {
        router.replace(`/cards/trackers/${trackerId}/notes/edit` as Href);
        return;
      }
      setBody(note.body);
      setItems(await toAttachmentDraftItems(rows));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load notes.');
    } finally {
      setLoading(false);
    }
  }, [userId, trackerId, router]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title,
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <HeaderIconButton
            icon="create-outline"
            accessibilityLabel="Edit notes"
            onPress={() =>
              router.push(`/cards/trackers/${trackerId}/notes/edit` as Href)
            }
          />
        </View>
      ),
    });
  }, [navigation, title, router, trackerId]);

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <LoadErrorState
          title="Could not load notes"
          body={error}
          onRetry={() => void reload()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ViewOnlyHintStrip />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.body}>{body}</Text>
        <AttachmentStrip
          items={items}
          onPressItem={(item) =>
            setViewer(item as AttachmentListItem)
          }
        />
      </ScrollView>
      <AttachmentFullscreen
        visible={viewer != null}
        item={viewer}
        context="detail"
        planTier="subscribed"
        onClose={() => setViewer(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { gap: space[16], paddingBottom: space[32] },
  body: {
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
});
