/**
 * Restore attachments from a .zip (UUID rematch). Free tier allowed.
 */

import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { pickAndImportAttachmentsZip } from '@/importExport/attachments';
import { useAttachmentsZipImportConfirm } from '@/ui/attachments/useAttachmentsZipImportConfirm';
import { useAttachmentsZipOverwriteConfirm } from '@/ui/attachments/useAttachmentsZipOverwriteConfirm';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppPressable } from '@/ui/components/AppPressable';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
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
  const { confirmImport, importDialog } = useAttachmentsZipImportConfirm();
  const { confirmOverwrite, overwriteDialog } = useAttachmentsZipOverwriteConfirm();
  const [busy, setBusy] = useState(false);

  async function handleRestore() {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const result = await pickAndImportAttachmentsZip(userId, {
        confirmImport,
        confirmOverwrite,
      });
      if (result.status === 'cancelled') return;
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
          Pick an attachments backup zip. After you choose it, confirm how
          many files will rematch. Files rematch by attachment id. If nothing
          matches, the whole import is rejected.
        </Text>
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Restore attachments"
          disabled={busy}
          onPress={() => void handleRestore()}
          style={[styles.btn, busy && styles.btnDisabled]}
        >
          {busy ? (
            <LoadingSpinner />
          ) : (
            <Text style={styles.btnLabel}>Choose .zip</Text>
          )}
        </AppPressable>
      </ScrollView>
      {importDialog}
      {overwriteDialog}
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
