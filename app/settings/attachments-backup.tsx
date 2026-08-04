/**
 * Backup attachments — export present file bytes as .zip and share.
 */

import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  attachmentsZipCacheUri,
  exportAttachmentsZip,
} from '@/importExport/attachments';
import {
  absoluteAttachmentUri,
  attachmentBytesExist,
  listAllAccountNoteAttachments,
  listAllAttachments,
  openAppDatabase,
} from '@/storage/local';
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

export default function AttachmentsBackupScreen() {
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [presentCount, setPresentCount] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const db = await openAppDatabase();
    const [txnRows, noteRows] = await Promise.all([
      listAllAttachments(db, userId),
      listAllAccountNoteAttachments(db, userId),
    ]);
    const rows = [...txnRows, ...noteRows];
    let present = 0;
    let bytes = 0;
    for (const row of rows) {
      if (await attachmentBytesExist(row.storageKey)) {
        present += 1;
        bytes += row.byteSize;
      }
    }
    setCount(rows.length);
    setPresentCount(present);
    setTotalBytes(bytes);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleBackup() {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      const [txnRows, noteRows] = await Promise.all([
        listAllAttachments(db, userId),
        listAllAccountNoteAttachments(db, userId),
      ]);
      const rows = [...txnRows, ...noteRows];
      const entries = [];
      for (const row of rows) {
        if (!(await attachmentBytesExist(row.storageKey))) continue;
        entries.push({
          attachmentId: row.id,
          originalFilename: row.originalFilename,
          contentType: row.contentType,
          byteSize: row.byteSize,
          fileUri: absoluteAttachmentUri(row.storageKey),
        });
      }
      if (entries.length === 0) {
        showNotice(
          'Nothing to back up',
          'No attachment files are present on this device.',
        );
        return;
      }
      const destUri = attachmentsZipCacheUri(
        `attachments_backup_${Date.now()}.zip`,
      );
      await exportAttachmentsZip(entries, destUri);
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        showNotice('Backup saved', 'Zip written to app cache.');
        return;
      }
      await Sharing.shareAsync(destUri, {
        mimeType: 'application/zip',
        dialogTitle: 'Backup attachments',
      });
    } catch (e) {
      showError('Backup failed', e, 'Could not create attachments zip.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={styles.cards}>
          <View style={styles.card}>
            <FieldLabel label="Attachments" />
            <Text style={styles.stat}>{count}</Text>
            <Text style={styles.sub}>{presentCount} with file bytes</Text>
          </View>
          <View style={styles.card}>
            <FieldLabel label="Present size" />
            <Text style={styles.stat}>{formatBytes(totalBytes)}</Text>
            <Text style={styles.sub}>Format: .zip</Text>
          </View>
        </View>

        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Backup attachments"
          disabled={busy}
          onPress={() => void handleBackup()}
          style={[styles.btn, busy && styles.btnDisabled]}
        >
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.btnLabel}>Backup & share</Text>
          )}
        </AppPressable>
      </ScrollView>
      {noticeDialog}
    </Screen>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const styles = StyleSheet.create({
  pad: { paddingTop: space[8], paddingBottom: space[32], gap: space[16] },
  cards: { flexDirection: 'row', gap: space[10] },
  card: {
    flex: 1,
    padding: space[12],
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    gap: space[4],
  },
  stat: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
  },
  sub: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  btn: {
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
