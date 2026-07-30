/**
 * Shared create/edit modal chrome for master lists
 * (soft Cancel · Delete · Save — §28.4–28.5).
 */

import { type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/ui/components/Button';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type MasterEditorModalProps = {
  visible: boolean;
  title: string;
  name: string;
  onChangeName: (value: string) => void;
  nameEditable?: boolean;
  namePlaceholder?: string;
  systemNote?: string | null;
  /** Optional Ionicons key field (masters store keys, not account emoji). */
  showIconKey?: boolean;
  iconKey?: string;
  onChangeIconKey?: (value: string) => void;
  iconKeyPlaceholder?: string;
  /** Extra fields (kind SelectField, manage-subs link, etc.). */
  children?: ReactNode;
  busy: boolean;
  showDelete?: boolean;
  onCancel: () => void;
  onSave: () => void;
  onDelete?: () => void;
};

export function MasterEditorModal({
  visible,
  title,
  name,
  onChangeName,
  nameEditable = true,
  namePlaceholder = 'Name',
  systemNote,
  showIconKey = false,
  iconKey = '',
  onChangeIconKey,
  iconKeyPlaceholder = 'e.g. card-outline',
  children,
  busy,
  showDelete = false,
  onCancel,
  onSave,
  onDelete,
}: MasterEditorModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.modalBackdrop} onPress={onCancel} />
      <View style={styles.modalCard}>
        <Text style={styles.modalTitle}>{title}</Text>
        <Text style={styles.fieldLabel}>Name</Text>
        <TextInput
          value={name}
          onChangeText={onChangeName}
          editable={!busy && nameEditable}
          placeholder={namePlaceholder}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, !nameEditable && styles.inputDisabled]}
          autoCapitalize="words"
        />
        {systemNote ? (
          <Text style={styles.systemNote}>{systemNote}</Text>
        ) : null}
        {children}
        {showIconKey ? (
          <>
            <Text style={styles.fieldLabel}>Icon key (optional)</Text>
            <TextInput
              value={iconKey}
              onChangeText={onChangeIconKey}
              editable={!busy}
              placeholder={iconKeyPlaceholder}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.systemNote}>
              Ionicons name shown once as a leading glyph in pickers.
            </Text>
          </>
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
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  modalCard: {
    marginHorizontal: space[20],
    marginTop: '30%',
    padding: space[16],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    gap: space[10],
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[4],
  },
  fieldLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  input: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
    paddingHorizontal: space[14],
    paddingVertical: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  inputDisabled: {
    opacity: 0.65,
  },
  systemNote: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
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
