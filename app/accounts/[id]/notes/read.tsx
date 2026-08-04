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

import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  getAccount,
  getAccountNote,
  listAttachmentsForAccountNote,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { AttachmentStrip } from '@/ui/attachments/AttachmentStrip';
import type { AttachmentListItem } from '@/ui/attachments/AttachmentReadSection';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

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
      setBody(note.body);
      const rows = await listAttachmentsForAccountNote(db, userId, note.id);
      const next: AttachmentListItem[] = [];
      for (const row of rows) {
        const present = await attachmentBytesExist(row.storageKey);
        next.push({
          id: row.id,
          originalFilename: row.originalFilename,
          contentType: row.contentType,
          byteSize: row.byteSize,
          localUri: absoluteAttachmentUri(row.storageKey),
          origin: 'existing',
          pendingRemove: false,
          bytesPresent: present,
        });
      }
      setItems(next);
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
        <HeaderIconButton
          icon="create-outline"
          accessibilityLabel="Edit notes"
          onPress={() => {
            if (!id) return;
            router.push(`/accounts/${id}/notes/edit` as Href);
          }}
        />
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
        <View style={styles.notepad}>
          <Text style={styles.body}>
            {body.trim().length > 0 ? body : ' '}
          </Text>
        </View>
        {items.length > 0 ? (
          <View style={styles.dock}>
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
    paddingHorizontal: space[16],
    paddingBottom: space[24],
    flexGrow: 1,
  },
  notepad: {
    flexGrow: 1,
    minHeight: 220,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: '#071526',
    padding: space[12],
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  dock: {
    marginTop: space[12],
    padding: space[10],
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(61,130,255,0.35)',
    backgroundColor: 'rgba(28,108,255,0.1)',
    gap: space[8],
  },
  dockLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
});
