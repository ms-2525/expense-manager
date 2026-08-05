/**
 * Account notes read view (ticket 19 · prototype B).
 */

import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { hasAccountNotesContent } from '@/domain/accountNotes';
import {
  getAccount,
  getAccountNote,
  listAttachmentsForAccountNote,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { accountNotesPadStyles } from '@/ui/accounts/accountNotesPadStyles';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { AttachmentStrip } from '@/ui/attachments/AttachmentStrip';
import { HeaderIconButton, stackHeaderActionsStyle } from '@/ui/components/AppHeader';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';
import {
  toListItems,
  type AttachmentListItem,
} from '@/ui/attachments/AttachmentReadSection';

export default function AccountNotesReadScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();

  const [loading, setLoading] = useState(true);
  const [accountName, setAccountName] = useState('Notes');
  const [body, setBody] = useState('');
  const [items, setItems] = useState<AttachmentListItem[]>([]);
  const [viewer, setViewer] = useState<AttachmentListItem | null>(null);

  const reload = useCallback(async () => {
    if (!userId || !id) return;
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const account = await getAccount(db, userId, id);
      setAccountName(account?.name ?? 'Notes');
      const note = await getAccountNote(db, userId, id);
      if (!note) {
        router.replace(`/accounts/${id}/notes/edit` as Href);
        return;
      }
      const rows = await listAttachmentsForAccountNote(db, userId, note.id);
      if (!hasAccountNotesContent(note.body, rows.length)) {
        router.replace(`/accounts/${id}/notes/edit` as Href);
        return;
      }
      setBody(note.body);
      setItems(await toListItems(rows));
    } catch (e) {
      showError('Could not load notes', e);
    } finally {
      setLoading(false);
    }
  }, [userId, id, router, showError]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: accountName,
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <HeaderIconButton
            icon="create-outline"
            accessibilityLabel="Edit notes"
            onPress={() => {
              if (!id) return;
              router.push(`/accounts/${id}/notes/edit` as Href);
            }}
          />
        </View>
      ),
    });
  }, [navigation, accountName, id, router]);

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
        {noticeDialog}
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={accountNotesPadStyles.notepad}>
          <Text style={accountNotesPadStyles.notepadInput}>
            {body.trim().length > 0 ? body : ' '}
          </Text>
        </View>
        {items.length > 0 ? (
          <View style={[accountNotesPadStyles.dock, styles.dockGap]}>
            <Text style={styles.dockLabel}>
              {items.length} file{items.length === 1 ? '' : 's'}
            </Text>
            <AttachmentStrip
              items={items}
              removable={false}
              onPressItem={(item) => {
                const full = items.find((i) => i.id === item.id);
                if (full) setViewer(full);
              }}
            />
          </View>
        ) : null}
      </ScrollView>

      <AttachmentFullscreen
        visible={viewer != null}
        item={
          viewer
            ? {
                id: viewer.id,
                originalFilename: viewer.originalFilename,
                contentType: viewer.contentType,
                localUri: viewer.localUri,
                bytesPresent: viewer.bytesPresent,
              }
            : null
        }
        context="detail"
        planTier="subscribed"
        onClose={() => setViewer(null)}
      />
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pad: {
    // Screen already applies layout.screenHorizontalPadding (12).
    paddingBottom: space[24],
    flexGrow: 1,
  },
  dockGap: {
    gap: space[8],
  },
  dockLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
});
