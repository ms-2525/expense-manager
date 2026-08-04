/**
 * Account notes editor (ticket 19 · prototype B).
 * Cancel · Delete · Save + dirty leave — same chrome as transactions.
 */

import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  canSaveAccountNotes,
} from '@/domain/accountNotes';
import {
  activeDraftItems,
  attachmentDraftFingerprint,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import {
  commitAccountNoteAttachmentDraft,
  deleteAccountNoteForAccount,
  discardAttachmentDraftTemps,
  getAccount,
  getAccountNote,
  getAttachmentMutatePlanTier,
  listAttachmentsForAccountNote,
  openAppDatabase,
  saveAccountNoteBody,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  AttachmentFormSection,
  draftItemsFromStored,
} from '@/ui/attachments/AttachmentFormSection';
import { FormFooter, formFooterScrollClearance } from '@/ui/components/formFooterStyles';
import { Screen } from '@/ui/components/Screen';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import {
  useUnsavedLeaveGuard,
  type UnsavedLeaveGuardApi,
} from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export default function AccountNotesEditScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();

  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);
  const committedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hadSavedNote, setHadSavedNote] = useState(false);
  const [body, setBody] = useState('');
  const [initialBody, setInitialBody] = useState('');
  const [attachmentDraft, setAttachmentDraft] = useState<AttachmentDraftItem[]>(
    [],
  );
  const [initialAttachmentFp, setInitialAttachmentFp] = useState('');
  const [planTier, setPlanTier] = useState<'free' | 'subscribed'>('free');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: 'Edit notes' });
  }, [navigation]);

  useEffect(() => {
    if (!userId || !id) return;
    let cancelled = false;
    void (async () => {
      try {
        const db = await openAppDatabase();
        const account = await getAccount(db, userId, id);
        if (!account) {
          throw new Error('Account not found.');
        }
        const tiers = await getAttachmentMutatePlanTier(db, userId);
        const note = await getAccountNote(db, userId, id);
        let draft: AttachmentDraftItem[] = [];
        if (note) {
          const rows = await listAttachmentsForAccountNote(db, userId, note.id);
          draft = draftItemsFromStored(rows);
        }
        if (cancelled) return;
        setPlanTier(tiers);
        setHadSavedNote(note != null);
        setBody(note?.body ?? '');
        setInitialBody(note?.body ?? '');
        setAttachmentDraft(draft);
        setInitialAttachmentFp(attachmentDraftFingerprint(draft));
      } catch (e) {
        if (!cancelled) {
          showError('Could not open notes editor', e);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, id, showError]);

  const activeAttachmentCount = activeDraftItems(attachmentDraft).length;
  const canSave = canSaveAccountNotes(body, activeAttachmentCount);

  const isDirty = useMemo(() => {
    const bodyChanged = body !== initialBody;
    const attChanged =
      attachmentDraftFingerprint(attachmentDraft) !== initialAttachmentFp;
    return bodyChanged || attChanged;
  }, [body, initialBody, attachmentDraft, initialAttachmentFp]);

  const leave = useUnsavedLeaveGuard({
    isDirty,
    leaveGuardRef,
  });

  async function handleSave() {
    if (!userId || !id || saving) return;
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
      const note = await saveAccountNoteBody(db, userId, id, body);
      try {
        await commitAccountNoteAttachmentDraft(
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
    if (!userId || !id) return;
    setConfirmDelete(false);
    try {
      const db = await openAppDatabase();
      await deleteAccountNoteForAccount(db, userId, id);
      committedRef.current = true;
      leave.allowLeaveOnce();
      leaveAfterMutation(() => router.back());
    } catch (e) {
      showError('Could not delete notes', e);
    }
  }

  function handleCancel() {
    leave.requestLeave(() => {
      leave.allowLeaveOnce();
      router.back();
    });
  }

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

  const footerPad = formFooterScrollClearance(insets.bottom);

  return (
    <Screen edges={['left', 'right']} contentStyle={styles.screenFlush}>
      <ScrollView
        contentContainerStyle={[styles.pad, { paddingBottom: footerPad }]}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          value={body}
          onChangeText={setBody}
          multiline
          textAlignVertical="top"
          placeholder="Type account notes…"
          placeholderTextColor={colors.textMuted}
          style={styles.notepad}
          accessibilityLabel="Account notes"
        />
        <View style={styles.dock}>
          <AttachmentFormSection
            draft={attachmentDraft}
            onChange={setAttachmentDraft}
            onError={(message) =>
              showError('Attachments', new Error(message))
            }
            planTier={planTier}
            committedRef={committedRef}
            dense
          />
        </View>
      </ScrollView>

      <FormFooter
        onCancel={handleCancel}
        onDelete={hadSavedNote ? () => setConfirmDelete(true) : undefined}
        onSave={() => void handleSave()}
        saveDisabled={!canSave || saving}
        saving={saving}
      />

      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
      />
      <WarningDialog
        visible={confirmDelete}
        tone="danger"
        title="Delete notes?"
        message="This removes the notes text and all note attachments for this account. This cannot be undone."
        confirmLabel="Delete"
        confirmDestructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
      />
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenFlush: {
    paddingHorizontal: 0,
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pad: {
    paddingHorizontal: space[16],
    paddingTop: space[8],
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
  },
});
