/**
 * Backup attachments — export present file bytes as .zip and share.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { formatAttachmentBytes } from '@/domain/attachments';
import {
  exportAndSharePresentAttachments,
  listPresentAttachmentExportEntries,
} from '@/importExport/attachments';
import { listAllBillTrackerNoteAttachments } from '@/features/billTracker';
import {
  listAllAccountNoteAttachments,
  listAllAttachments,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  createExclusiveActionLock,
  pressExclusive,
} from '@/ui/components/exclusiveActionLock';
import { confirmPaint } from '@/ui/components/dialogActionPaint';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

function attachmentsBackupLoadErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Could not load attachment counts.';
}

export default function AttachmentsBackupScreen() {
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasPainted, setHasPainted] = useState(false);
  const [count, setCount] = useState(0);
  const [presentCount, setPresentCount] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const backupLockRef = useRef(createExclusiveActionLock());

  const refresh = useCallback(async () => {
    if (!userId) {
      setError('Profile not ready. Restart the app and try again.');
      setLoading(false);
      return;
    }
    beginSoftLoad(userId);
    try {
      const db = await openAppDatabase();
      const [txnRows, noteRows, trackerNoteRows] = await Promise.all([
        listAllAttachments(db, userId),
        listAllAccountNoteAttachments(db, userId),
        listAllBillTrackerNoteAttachments(db, userId),
      ]);
      const rows = [...txnRows, ...noteRows, ...trackerNoteRows];
      const presentEntries = await listPresentAttachmentExportEntries(
        db,
        userId,
      );
      setCount(rows.length);
      setPresentCount(presentEntries.length);
      setTotalBytes(
        presentEntries.reduce((sum, entry) => sum + entry.byteSize, 0),
      );
      setHasPainted(true);
      setError(null);
      markSoftPainted(userId);
    } catch (e) {
      setError(attachmentsBackupLoadErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleBackup() {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      const result = await exportAndSharePresentAttachments(db, userId);
      if (result.status === 'empty') {
        showNotice(
          'Nothing to back up',
          'No attachment files are present on this device.',
        );
        return;
      }
      if (result.status === 'saved') {
        showNotice('Backup saved', 'Zip written to app cache.');
      }
    } catch (e) {
      showError('Backup failed', e, 'Could not create attachments zip.');
    } finally {
      setBusy(false);
    }
  }

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: hasPainted ? 1 : 0,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error' || paint === 'empty') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load attachment counts"
            body={error ?? 'Could not load attachment counts.'}
            onRetry={() => void refresh()}
          />
        </View>
        {noticeDialog}
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.cards}>
          <View style={styles.card}>
            <FieldLabel label="Attachments" />
            <Text style={styles.stat}>{count}</Text>
            <Text style={styles.sub}>{presentCount} with file bytes</Text>
          </View>
          <View style={styles.card}>
            <FieldLabel label="Present size" />
            <Text style={styles.stat}>{formatAttachmentBytes(totalBytes)}</Text>
            <Text style={styles.sub}>Format: .zip</Text>
          </View>
        </View>

        <Button
          label={busy ? 'Building…' : 'Backup & share'}
          {...confirmPaint(false)}
          loading={busy}
          disabled={busy}
          onPress={pressExclusive(backupLockRef.current, handleBackup)}
          accessibilityLabel="Backup attachments"
        />
      </ScrollView>
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingTop: space[8], paddingBottom: layout.screenBottomPadding, gap: space[16] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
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
});
