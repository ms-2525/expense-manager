/**
 * Restore attachments from a .zip (UUID rematch). Free tier allowed.
 */

import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { pickAndImportAttachmentsZip } from '@/importExport/attachments';
import { useAttachmentsZipImportConfirm } from '@/ui/attachments/useAttachmentsZipImportConfirm';
import { useAttachmentsZipOverwriteConfirm } from '@/ui/attachments/useAttachmentsZipOverwriteConfirm';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  createExclusiveActionLock,
  pressExclusive,
} from '@/ui/components/exclusiveActionLock';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

export default function AttachmentsRestoreScreen() {
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const { confirmImport, importDialog } = useAttachmentsZipImportConfirm();
  const { confirmOverwrite, overwriteDialog } = useAttachmentsZipOverwriteConfirm();
  const [busy, setBusy] = useState(false);
  const restoreLockRef = useRef(createExclusiveActionLock());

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
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <FieldLabel label="Format" />
        <Text style={styles.format}>.zip</Text>
        <Text style={styles.hint}>
          Restore the full backup first so receipt records exist (All
          attachments shows grey “File not on this phone” rows). Then pick
          the zip made with that backup. Files rematch by attachment id
          (wrapping-folder zips still work). Unmatched files can still rematch
          by unique filename + size. If nothing matches, the whole import is
          rejected.
        </Text>
        <Button
          label={busy ? 'Opening…' : 'Choose .zip'}
          variant="primary"
          loading={busy}
          disabled={busy}
          onPress={pressExclusive(restoreLockRef.current, handleRestore)}
          accessibilityLabel="Restore attachments"
        />
      </ScrollView>
      {importDialog}
      {overwriteDialog}
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingTop: space[8], paddingBottom: layout.screenBottomPadding, gap: space[12] },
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
});
