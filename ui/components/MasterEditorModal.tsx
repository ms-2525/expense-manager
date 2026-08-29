/**
 * Shared create/edit modal chrome for master lists
 * (soft Cancel · Delete · Save — §28.4–28.5).
 *
 * Soft keyboard + clamp/scroll: owned by `CenteredOverlay`.
 * Name + icon preview: form `TextField` (same 16px / fieldBorder as Add txn);
 * emoji sits in the value row. Icon pick: `EmojiIconField` without a left well.
 *
 * Ambiguous dismiss (backdrop / Android back) uses unsaved-changes guard.
 * Footer Cancel and Save always close without that dialog.
 */

import { type ReactNode, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import {
  createExclusiveActionLock,
  pressExclusive,
  type ExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { EmojiIconField } from '@/ui/components/EmojiIconField';
import { TextField } from '@/ui/components/TextField';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';
import { useUnsavedLeaveGuard } from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export type MasterEditorModalProps = {
  visible: boolean;
  title: string;
  name: string;
  onChangeName: (value: string) => void;
  nameEditable?: boolean;
  namePlaceholder?: string;
  /** Field title — default "Name"; cashback rates use "Percentage". */
  nameLabel?: string;
  /**
   * Fixed prefix shown before the name (e.g. `#` for tags).
   * Not part of the controlled `name` value — parent stores bare text.
   */
  namePrefix?: string;
  /** Trailing adornment inside the field (e.g. `%`). */
  nameSuffix?: string;
  nameKeyboardType?: TextFieldKeyboardType;
  nameAutoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  systemNote?: string | null;
  /** Optional single-emoji icon (same control as Accounts). */
  showIcon?: boolean;
  icon?: string;
  onChangeIcon?: (value: string) => void;
  /**
   * Extra editable fields owned by the parent (kind, categoryId, isCard, …).
   * Included in dirty snapshot when the modal opens.
   */
  extraSnapshot?: unknown;
  /** Extra fields (kind SelectField, manage-subs link, etc.). */
  children?: ReactNode;
  busy: boolean;
  /**
   * Which footer action is working. Delete-prep must not spin Save
   * (users hit Delete and saw a Save spinner for seconds).
   * Default `'save'` preserves existing screens.
   */
  busyAction?: 'save' | 'delete';
  showDelete?: boolean;
  onCancel: ExclusiveAction;
  onSave: ExclusiveAction;
  onDelete?: ExclusiveAction;
};

type TextFieldKeyboardType =
  | 'default'
  | 'number-pad'
  | 'decimal-pad'
  | 'numeric'
  | 'email-address'
  | 'phone-pad'
  | 'url';

type EditorSnapshot = {
  name: string;
  icon: string;
  extra: unknown;
};

function buildSnapshot(
  name: string,
  icon: string,
  extraSnapshot: unknown,
): EditorSnapshot {
  return {
    name,
    icon,
    extra: extraSnapshot ?? null,
  };
}

export function MasterEditorModal({
  visible,
  title,
  name,
  onChangeName,
  nameEditable = true,
  namePlaceholder = 'Name',
  nameLabel = 'Name',
  namePrefix,
  nameSuffix,
  nameKeyboardType,
  nameAutoCapitalize = 'words',
  systemNote,
  showIcon = false,
  icon = '',
  onChangeIcon,
  extraSnapshot,
  children,
  busy,
  busyAction = 'save',
  showDelete = false,
  onCancel,
  onSave,
  onDelete,
}: MasterEditorModalProps) {
  const baselineRef = useRef<EditorSnapshot | null>(null);
  const wasVisibleRef = useRef(false);
  const actionLockRef = useRef(createExclusiveActionLock());
  const saveLoading = busy && busyAction === 'save';
  const deleteLoading = busy && busyAction === 'delete';

  if (visible && !wasVisibleRef.current) {
    baselineRef.current = buildSnapshot(name, icon, extraSnapshot);
  }
  if (!visible) {
    baselineRef.current = null;
  }
  wasVisibleRef.current = visible;

  const current = buildSnapshot(name, icon, extraSnapshot);
  const isDirty =
    baselineRef.current != null &&
    !snapshotsEqual(current, baselineRef.current);

  const leave = useUnsavedLeaveGuard({
    isDirty,
    enabled: visible && !busy,
    interceptBeforeRemove: false,
  });

  function handleAmbiguousDismiss() {
    if (busy) return;
    leave.requestLeave(onCancel);
  }

  const actionRow = (
    <View style={styles.modalActions}>
      <Button
        label="Cancel"
        variant="warning"
        onPress={pressExclusive(actionLockRef.current, onCancel)}
        disabled={busy}
        style={styles.modalBtn}
      />
      {showDelete && onDelete ? (
        <Button
          label="Delete"
          variant="danger"
          onPress={pressExclusive(actionLockRef.current, onDelete)}
          loading={deleteLoading}
          disabled={busy}
          style={styles.modalBtn}
        />
      ) : null}
      <Button
        label="Save"
        variant="success"
        onPress={pressExclusive(actionLockRef.current, onSave)}
        loading={saveLoading}
        disabled={busy}
        style={styles.modalBtn}
      />
    </View>
  );

  return (
    <>
      <CenteredOverlay
        visible={visible}
        onDismiss={handleAmbiguousDismiss}
        dismissOnBackdrop={!busy}
        bodyStyle={styles.body}
        // Sticky under scroll — avoids backdrop/scroll stealing CTA taps.
        footer={actionRow}
      >
        <Text style={styles.modalTitle}>{title}</Text>
        <TextField
          dense
          label={nameLabel}
          value={name}
          onChangeText={onChangeName}
          editable={!busy && nameEditable}
          placeholder={namePlaceholder}
          autoCapitalize={nameAutoCapitalize}
          keyboardType={nameKeyboardType}
          prefix={namePrefix}
          prefixVariant={namePrefix ? 'accent' : 'soft'}
          suffix={nameSuffix}
          leadingEmoji={showIcon ? resolveMasterEmoji(icon) : undefined}
          accessibilityLabel={
            namePrefix ? `${nameLabel}, starts with ${namePrefix}` : nameLabel
          }
        />
        {systemNote ? <Text style={styles.systemNote}>{systemNote}</Text> : null}
        {children}
        {showIcon && onChangeIcon ? (
          <EmojiIconField
            value={icon}
            onChange={onChangeIcon}
            editable={!busy}
          />
        ) : null}
      </CenteredOverlay>

      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={leave.discardAndLeave}
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: space[16],
    gap: space[10],
    flexGrow: 0,
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[4],
  },
  systemNote: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  modalActions: {
    flexDirection: 'row',
    gap: space[10],
    paddingHorizontal: space[16],
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  modalBtn: {
    flex: 1,
  },
});
