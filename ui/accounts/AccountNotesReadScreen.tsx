/**
 * Shared notes read view for accounts and bill trackers.
 * Both routes pass only their storage loader — chrome, paint, and Edit stay here.
 */

import { useFocusEffect, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { hasAccountNotesContent } from '@/domain/accountNotes';
import { openAppDatabase, type AppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { accountNotesPadStyles } from '@/ui/accounts/accountNotesPadStyles';
import {
  notesReadLoadErrorMessage,
  notesReadPaint,
} from '@/ui/accounts/notesReadPaint';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { AttachmentStrip } from '@/ui/attachments/AttachmentStrip';
import {
  toAttachmentDraftItems,
  type AttachmentListItem,
  type AttachmentListSourceRow,
} from '@/ui/attachments/toAttachmentDraftItems';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { ViewOnlyHintStrip } from '@/ui/components/ViewOnlyHintStrip';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

export type NotesReadLoadResult = {
  title: string;
  body: string | null;
  rows: AttachmentListSourceRow[];
};

type AccountNotesReadScreenProps = {
  kind: 'account' | 'tracker';
  parentId: string | undefined;
  load: (
    db: AppDatabase,
    userId: string,
    parentId: string,
  ) => Promise<NotesReadLoadResult>;
};

export function AccountNotesReadScreen({
  kind,
  parentId,
  load,
}: AccountNotesReadScreenProps) {
  const router = useRouter();
  const navigation = useNavigation();
  const { userId } = useDataMode();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accountName, setAccountName] = useState('Notes');
  const [body, setBody] = useState('');
  const [items, setItems] = useState<AttachmentListItem[]>([]);
  const [viewer, setViewer] = useState<AttachmentListItem | null>(null);

  const editHref = (
    kind === 'account'
      ? `/accounts/${parentId}/notes/edit`
      : `/cards/trackers/${parentId}/notes/edit`
  ) as Href;

  const reload = useCallback(async () => {
    if (!userId || !parentId) {
      setLoading(false);
      setError(
        !parentId
          ? kind === 'account'
            ? 'Account not found.'
            : 'Tracker not found.'
          : 'Profile not ready.',
      );
      return;
    }
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const result = await load(db, userId, parentId);
      setAccountName(result.title);
      if (result.body == null) {
        router.replace(editHref);
        return;
      }
      if (!hasAccountNotesContent(result.body, result.rows.length)) {
        router.replace(editHref);
        return;
      }
      setBody(result.body);
      setItems(await toAttachmentDraftItems(result.rows));
      setError(null);
    } catch (e) {
      setError(notesReadLoadErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId, parentId, kind, load, router, editHref]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const paint = notesReadPaint({ loading, error });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: accountName,
      headerRight:
        paint === 'ready'
          ? () => (
              <View style={stackHeaderActionsStyle.row}>
                <HeaderIconButton
                  icon="create-outline"
                  accessibilityLabel="Edit notes"
                  onPress={() => {
                    if (!parentId) return;
                    router.push(editHref);
                  }}
                />
              </View>
            )
          : undefined,
    });
  }, [navigation, accountName, parentId, router, paint, editHref]);

  if (paint === 'loading') {
    return (
      <Screen>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen>
        <View style={styles.errorWrap}>
          <LoadErrorState
            title="Could not load notes"
            body={error ?? 'Could not load notes.'}
            onRetry={() => void reload()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ViewOnlyHintStrip />
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
  },
  pad: {
    // Screen already applies layout.screenHorizontalPadding (12).
    paddingBottom: layout.screenBottomPadding,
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
