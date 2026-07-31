/**
 * Shared create/edit modal chrome for master lists
 * (soft Cancel · Delete · Save — §28.4–28.5).
 *
 * Soft keyboard + clamp/scroll: owned by `CenteredOverlay`.
 * Name + icon preview: `TextField` list-row mode; icon pick: `EmojiIconField`
 * without a left well (preview lives on the name row only).
 */

import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { EmojiIconField } from '@/ui/components/EmojiIconField';
import { TextField } from '@/ui/components/TextField';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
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
  /** Extra fields (kind SelectField, manage-subs link, etc.). */
  children?: ReactNode;
  busy: boolean;
  showDelete?: boolean;
  onCancel: () => void;
  onSave: () => void;
  onDelete?: () => void;
};

type TextFieldKeyboardType =
  | 'default'
  | 'number-pad'
  | 'decimal-pad'
  | 'numeric'
  | 'email-address'
  | 'phone-pad'
  | 'url';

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
  children,
  busy,
  showDelete = false,
  onCancel,
  onSave,
  onDelete,
}: MasterEditorModalProps) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onCancel}
      dismissOnBackdrop={!busy}
      bodyStyle={styles.body}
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
        listRowPreview={showIcon}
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
      <View style={styles.modalActions}>
        <Button
          label="Cancel"
          variant="warning"
          onPress={onCancel}
          disabled={busy}
          style={styles.modalBtn}
        />
        {showDelete && onDelete ? (
          <Button
            label="Delete"
            variant="danger"
            onPress={onDelete}
            disabled={busy}
            style={styles.modalBtn}
          />
        ) : null}
        <Button
          label="Save"
          variant="success"
          onPress={onSave}
          loading={busy}
          disabled={busy}
          style={styles.modalBtn}
        />
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: space[16],
    gap: space[10],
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
    marginTop: space[8],
  },
  modalBtn: {
    flex: 1,
  },
});
