/**
 * Bill tracker notes editor — same chrome as account notes.
 */

import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type Href,
} from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useBufferedTextInput } from '@/ui/components/bufferedTextInput';
import { StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  accountNotesDraftFingerprint,
  canSaveAccountNotes,
} from '@/domain/accountNotes';
import {
  activeDraftItems,
  attachmentDraftFingerprint,
  attachmentIsMissing,
  nextVisibleAttachmentDraft,
  renameDraftAttachment,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import {
  commitBillTrackerNoteAttachmentDraft,
  deleteBillTrackerNoteForTracker,
  getBillTracker,
  getBillTrackerNote,
  listAttachmentsForBillTrackerNote,
  saveBillTrackerNoteBody,
} from '@/features/billTracker';
import {
  discardAttachmentDraftTemps,
  getAttachmentMutatePlanTier,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { accountNotesPadStyles } from '@/ui/accounts/accountNotesPadStyles';
import {
  notesPadParentHref,
  notesReadLoadErrorMessage,
  notesReadPaint,
} from '@/ui/accounts/notesReadPaint';
import {
  AttachmentFormSection,
  draftItemsFromStored,
} from '@/ui/attachments/AttachmentFormSection';
import { AttachmentFullscreen } from '@/ui/attachments/AttachmentFullscreen';
import { useAttachmentRename } from '@/ui/attachments/useAttachmentRename';
import {
  FormFooter,
  formFooterScrollClearance,
} from '@/ui/components/formFooterStyles';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { formFooterCancelLeave } from '@/ui/navigation/formFooterCancelLeave';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors, layout } from '@/ui/theme/tokens';

export default function BillTrackerNotesEditScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { trackerId } = useLocalSearchParams<{ trackerId: string }>();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();
  const enterReady = useEnterTransitionReady();

  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);
  const committedRef = useRef(false);
  const attachmentDraftRef = useRef<AttachmentDraftItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [hadSavedNote, setHadSavedNote] = useState(false);
  const [body, setBody] = useState('');
  const notesInput = useBufferedTextInput(body, setBody);
  const [attachmentDraft, setAttachmentDraft] = useState<AttachmentDraftItem[]>(
    [],
  );
  const [initialFingerprint, setInitialFingerprint] = useState('');
  const [planTier, setPlanTier] = useState<'free' | 'subscribed'>('free');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [viewerItem, setViewerItem] = useState<AttachmentDraftItem | null>(
    null,
  );

  attachmentDraftRef.current = attachmentDraft;

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Edit notes' });
  }, [navigation]);

  useEffect(() => {
    if (!enterReady || !userId || !trackerId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const db = await openAppDatabase();
        const tracker = await getBillTracker(db, userId, trackerId);
        if (!tracker) throw new Error('Bill tracker not found.');
        const tiers = await getAttachmentMutatePlanTier(db, userId);
        const note = await getBillTrackerNote(db, userId, trackerId);
        let draft: AttachmentDraftItem[] = [];
        if (note) {
          const rows = await listAttachmentsForBillTrackerNote(
            db,
            userId,
            note.id,
          );
          draft = await draftItemsFromStored(rows);
        }
        if (cancelled) return;
        const loadedBody = note?.body ?? '';
        setPlanTier(tiers);
        setHadSavedNote(note != null);
        setBody(loadedBody);
        setAttachmentDraft(draft);
        setInitialFingerprint(
          accountNotesDraftFingerprint(
            loadedBody,
            attachmentDraftFingerprint(draft),
          ),
        );
        setError(null);
      } catch (e) {
        if (!cancelled) setError(notesReadLoadErrorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enterReady, userId, trackerId, retryKey]);

  const activeAttachmentCount = activeDraftItems(attachmentDraft).length;
  const canSave = canSaveAccountNotes(body, activeAttachmentCount);
  const isDirty = useMemo(
    () =>
      accountNotesDraftFingerprint(
        body,
        attachmentDraftFingerprint(attachmentDraft),
      ) !== initialFingerprint,
    [body, attachmentDraft, initialFingerprint],
  );
  const leave = useUnsavedLeaveGuard({ isDirty, leaveGuardRef });

  function handleAttachmentDraftChange(next: AttachmentDraftItem[]) {
    setAttachmentDraft(next);
    setViewerItem((prev) => nextVisibleAttachmentDraft(next, prev?.id));
  }

  const { overlay: renameOverlay, openRename } = useAttachmentRename(
    (id, filename) => {
      handleAttachmentDraftChange(
        renameDraftAttachment(attachmentDraftRef.current, id, filename),
      );
    },
  );

  function removeAttachmentFromDraft(attachmentId: string) {
    const current = attachmentDraftRef.current;
    const item = current.find((d) => d.id === attachmentId);
    if (!item) return;
    if (item.origin === 'new') {
      void discardAttachmentDraftTemps([item]);
      handleAttachmentDraftChange(current.filter((d) => d.id !== attachmentId));
      return;
    }
    handleAttachmentDraftChange(
      current.map((d) =>
        d.id === attachmentId ? { ...d, pendingRemove: true } : d,
      ),
    );
  }

  async function handleSave() {
    if (!userId || !trackerId || saving) return;
    if (!canSave) {
      showError(
        'Nothing to save',
        new Error('Add notes text or at least one attachment.'),
      );
      return;
    }
    setSaving(true);
    try {
      const db = await openAppDatabase();
      const note = await saveBillTrackerNoteBody(db, userId, trackerId, body);
      try {
        await commitBillTrackerNoteAttachmentDraft(
          db,
          userId,
          note.id,
          attachmentDraft,
          planTier,
        );
        committedRef.current = true;
      } catch {
        try {
          await discardAttachmentDraftTemps(attachmentDraft);
        } catch {
          // best-effort
        }
        setSaving(false);
        showError(
          'Attachments incomplete',
          new Error(
            'Notes text was saved, but attachments could not be updated. Try again.',
          ),
        );
        return;
      }
      leave.allowLeaveOnce();
      leaveAfterMutation(() => router.back());
    } catch (e) {
      showError('Could not save notes', e);
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!userId || !trackerId) return;
    setConfirmDelete(false);
    try {
      const db = await openAppDatabase();
      await deleteBillTrackerNoteForTracker(db, userId, trackerId);
      committedRef.current = true;
      leave.allowLeaveOnce();
      leaveAfterMutation(() => {
        router.replace(
          notesPadParentHref({ kind: 'tracker', id: trackerId }) as Href,
        );
      });
    } catch (e) {
      showError('Could not delete notes', e);
    }
  }

  const paint = notesReadPaint({ loading, error });

  if (!enterReady) return <SheetEnterShell />;
  if (paint === 'loading') {
    return (
      <Screen>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
        {noticeDialog}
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
            onRetry={() => setRetryKey((n) => n + 1)}
          />
        </View>
        {noticeDialog}
      </Screen>
    );
  }

  const footerPad = formFooterScrollClearance(insets.bottom);

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <View style={[styles.body, { paddingBottom: footerPad }]}>
        <TextInput
          ref={notesInput.inputRef}
          defaultValue={notesInput.defaultValue}
          onChangeText={notesInput.onChangeText}
          multiline
          textAlignVertical="top"
          placeholder="Type card notes…"
          placeholderTextColor={colors.textMuted}
          style={[
            accountNotesPadStyles.notepad,
            accountNotesPadStyles.notepadInput,
            styles.notepadFlex,
          ]}
          accessibilityLabel="Bill tracker notes"
        />
        <View style={accountNotesPadStyles.dock}>
          <AttachmentFormSection
            draft={attachmentDraft}
            onChange={handleAttachmentDraftChange}
            onError={(message) =>
              showError('Attachments', new Error(message))
            }
            onOpenItem={(item) => setViewerItem(item)}
            planTier={planTier}
            committedRef={committedRef}
            dense
          />
        </View>
      </View>
      <FormFooter
        onCancel={() =>
          formFooterCancelLeave({
            requestLeave: leave.requestLeave,
            goBack: () => router.back(),
          })
        }
        onDelete={hadSavedNote ? () => setConfirmDelete(true) : undefined}
        onSave={handleSave}
        saveDisabled={!canSave || saving}
        saving={saving}
      />
      <AttachmentFullscreen
        visible={viewerItem != null}
        item={
          viewerItem
            ? {
                id: viewerItem.id,
                originalFilename: viewerItem.originalFilename,
                contentType: viewerItem.contentType,
                localUri: viewerItem.localUri,
                bytesPresent: !attachmentIsMissing(viewerItem.bytesPresent),
              }
            : null
        }
        context="form"
        planTier={planTier}
        onClose={() => setViewerItem(null)}
        onDelete={(attachmentId) => {
          removeAttachmentFromDraft(attachmentId);
          setViewerItem(null);
        }}
        onRename={openRename}
        onError={(message) => showError('Attachments', new Error(message))}
      />
      {renameOverlay}
      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
      />
      <WarningDialog
        visible={confirmDelete}
        tone="danger"
        title="Delete notes?"
        message="This removes the notes pad and its files for this tracker."
        cancelLabel="Keep notes"
        confirmLabel="Delete"
        confirmDestructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenFlush: { flex: 1, paddingHorizontal: 0 },
  body: { flex: 1, paddingHorizontal: layout.screenHorizontalPadding },
  notepadFlex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorWrap: { flex: 1, justifyContent: 'center', width: '100%' },

});
