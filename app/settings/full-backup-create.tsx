/**
 * Create full backup — summary → Create & share.
 */

import * as Sharing from 'expo-sharing';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  buildBackupFileName,
  buildBackupSummary,
  cacheBackupFileUri,
  serializeBackup,
  stringifyBackup,
  writeBackupFile,
  type FullBackupCounts,
} from '@/importExport/fullBackup';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  AttachmentsZipTip,
  FullBackupSummaryTables,
} from '@/ui/components/FullBackupSummaryTables';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function FullBackupCreateScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [counts, setCounts] = useState<FullBackupCounts | null>(null);
  const [fileName, setFileName] = useState(buildBackupFileName());

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const db = await openAppDatabase();
      const summary = await buildBackupSummary(db, userId);
      setCounts(summary);
      setFileName(buildBackupFileName());
    } catch (e) {
      showError('Could not load backup summary', e, 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, [userId, showError]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onShare = useCallback(async () => {
    if (!userId || sharing) return;
    setSharing(true);
    try {
      const db = await openAppDatabase();
      const file = await serializeBackup(db, userId);
      const name = buildBackupFileName();
      setFileName(name);
      setCounts(file.counts);
      const uri = cacheBackupFileUri(name);
      await writeBackupFile(uri, stringifyBackup(file));
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        showNotice(
          'Backup ready',
          `File written as ${name}, but sharing is not available on this device.`,
        );
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: 'application/json',
        dialogTitle: 'Share full backup',
      });
    } catch (e) {
      showError('Backup failed', e, 'Could not create the backup file.');
    } finally {
      setSharing(false);
    }
  }, [userId, sharing, showError, showNotice]);

  if (loading || !counts) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.fileName}>{fileName}</Text>
        <FullBackupSummaryTables counts={counts} />
        <AttachmentsZipTip visible={counts.attachments > 0} />
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={sharing ? 'Building…' : 'Create & share'}
          variant="primary"
          loading={sharing}
          disabled={sharing}
          onPress={() => void onShare()}
        />
        <Button
          label="Cancel"
          variant="secondary"
          disabled={sharing}
          onPress={() => router.back()}
          style={styles.footerSecondary}
        />
      </View>
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[8],
    paddingBottom: space[24],
    paddingHorizontal: space[4],
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  fileName: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[16],
    padding: space[10],
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  footer: {
    paddingTop: space[8],
    paddingBottom: space[8],
    gap: space[8],
  },
  footerSecondary: { marginTop: 0 },
});
