/**
 * Restore attachments from a .zip (UUID rematch). Free tier allowed.
 */

import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { importAttachmentsZip } from '@/importExport/attachments';
import { listAllAccountNoteAttachments, listAllAttachments, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppPressable } from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function AttachmentsRestoreScreen() {
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const [busy, setBusy] = useState(false);

  async function handleRestore() {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/zip',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled || !picked.assets?.[0]) return;

      const db = await openAppDatabase();
      const [txnExisting, noteExisting] = await Promise.all([
        listAllAttachments(db, userId),
        listAllAccountNoteAttachments(db, userId),
      ]);
      const existingIds = new Set([
        ...txnExisting.map((r) => r.id),
        ...noteExisting.map((r) => r.id),
      ]);
      const result = await importAttachmentsZip(
        picked.assets[0].uri,
        existingIds,
      );
      showNotice(
        'Restore complete',
        `Restored ${result.restored.length} file(s). Skipped ${result.skipped.length}.`,
      );
    } catch (e) {
      showError('Restore failed', e, 'Could not restore attachments zip.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.pad}>
        <FieldLabel label="Format" />
        <Text style={styles.format}>.zip</Text>
        <Text style={styles.hint}>
          Pick an attachments backup zip. Files rematch by attachment id. If
          nothing matches, the whole import is rejected.
        </Text>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Restore attachments"
          disabled={busy}
          onPress={() => void handleRestore()}
          style={[styles.btn, busy && styles.btnDisabled]}
        >
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.btnLabel}>Choose .zip</Text>
          )}
        </AppPressable>
      </ScrollView>
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingTop: space[8], paddingBottom: space[32], gap: space[12] },
  format: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  hint: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    lineHeight: 20,
  },
  btn: {
    marginTop: space[8],
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: { opacity: 0.5 },
  btnLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primary,
  },
});
