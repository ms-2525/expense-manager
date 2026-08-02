/**
 * Restore full backup — pick → preview → confirm → success → Home.
 */

import * as DocumentPicker from 'expo-document-picker';
import { useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  buildBackupSummaryFromFile,
  clearAttachmentFilesAfterRestore,
  commitRestore,
  parseBackupFile,
  readBackupFile,
  validateBackupForRestore,
  type FullBackupCounts,
  type FullBackupFileV1,
} from '@/importExport/fullBackup';
import { ensureSmsHelperStore, openAppDatabase, SCHEMA_VERSION } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  AttachmentsZipTip,
  FullBackupSummaryTables,
} from '@/ui/components/FullBackupSummaryTables';
import { Screen } from '@/ui/components/Screen';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

type Step = 'pick' | 'preview' | 'committing' | 'success';

type SuccessNotes = {
  modeGateSynced: boolean;
  attachmentCleanupOk: boolean;
};

export default function FullBackupRestoreScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();

  const [step, setStep] = useState<Step>('pick');
  const [fileName, setFileName] = useState<string | null>(null);
  const [backup, setBackup] = useState<FullBackupFileV1 | null>(null);
  const [counts, setCounts] = useState<FullBackupCounts | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successNotes, setSuccessNotes] = useState<SuccessNotes | null>(null);

  const reset = useCallback(() => {
    setStep('pick');
    setFileName(null);
    setBackup(null);
    setCounts(null);
    setConfirmOpen(false);
    setSuccessNotes(null);
  }, []);

  const onPick = useCallback(async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'application/octet-stream', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      const raw = await readBackupFile(asset.uri);
      const parsed = parseBackupFile(raw);
      if (!parsed.ok) {
        showError('Invalid backup', new Error(parsed.message), parsed.message);
        return;
      }
      const gated = validateBackupForRestore(parsed.file, SCHEMA_VERSION);
      if (!gated.ok) {
        showError('Cannot restore', new Error(gated.message), gated.message);
        return;
      }
      const summary = buildBackupSummaryFromFile(parsed.file);
      setFileName(asset.name ?? 'backup.embackup');
      setBackup(parsed.file);
      setCounts(summary);
      setStep('preview');
    } catch (e) {
      showError('Could not read backup', e, 'Please pick a different file.');
    }
  }, [showError]);

  const onConfirmRestore = useCallback(async () => {
    if (!userId || !backup) return;
    setConfirmOpen(false);
    setStep('committing');
    try {
      const db = await openAppDatabase();
      // If this throws, SQLite rolled back — ledger unchanged.
      const restoreResult = await commitRestore(db, userId, backup);

      let attachmentCleanupOk = true;
      try {
        await clearAttachmentFilesAfterRestore();
      } catch {
        attachmentCleanupOk = false;
      }

      try {
        await ensureSmsHelperStore(db, userId);
      } catch {
        // Settings row may already exist from backup; ignore ensure failures.
      }

      setSuccessNotes({
        modeGateSynced: restoreResult.modeGateSynced,
        attachmentCleanupOk,
      });
      setStep('success');
    } catch (e) {
      setStep('preview');
      showError(
        'Restore failed',
        e,
        'Your ledger was not changed. Please try again.',
      );
    }
  }, [userId, backup, showError]);

  if (step === 'committing') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.busyLabel}>Restoring backup…</Text>
        </View>
      </Screen>
    );
  }

  if (step === 'success' && counts) {
    const notes = successNotes;
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.pad}>
          <Text style={styles.successTitle}>Restore complete</Text>
          <Text style={styles.successSub}>
            Your ledger now matches this backup.
          </Text>
          {notes && !notes.modeGateSynced ? (
            <Text style={styles.partialNote}>
              Note: offline mode flag could not be refreshed. Restart the app if
              Home does not load.
            </Text>
          ) : null}
          {notes && !notes.attachmentCleanupOk ? (
            <Text style={styles.partialNote}>
              Note: old attachment files on disk could not be cleared. Ledger
              data is still restored; photos may look missing until you restore
              the attachments zip.
            </Text>
          ) : null}
          <FullBackupSummaryTables counts={counts} />
          <AttachmentsZipTip visible={counts.attachments > 0} />
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label="Done"
            variant="primary"
            onPress={() => router.replace('/(tabs)' as Href)}
          />
        </View>
        {noticeDialog}
      </Screen>
    );
  }

  if (step === 'preview' && counts) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.pad}>
          <Text style={styles.fileName}>{fileName}</Text>
          <View style={styles.warnBanner}>
            <Text style={styles.warnBannerText}>
              This will replace all data on this device.
            </Text>
          </View>
          <FullBackupSummaryTables counts={counts} />
          <AttachmentsZipTip visible={counts.attachments > 0} />
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label="Replace all data"
            variant="primary"
            onPress={() => setConfirmOpen(true)}
          />
          <Button
            label="Cancel"
            variant="secondary"
            onPress={reset}
            style={styles.footerSecondary}
          />
        </View>
        <WarningDialog
          visible={confirmOpen}
          tone="danger"
          title="Replace all data?"
          message="Everything currently on this device will be deleted and replaced with the backup. This cannot be undone."
          details={[
            {
              label: 'Transactions',
              value: String(counts.transactions.total),
            },
            {
              label: 'Accounts',
              value: String(counts.masters.accounts),
            },
            {
              label: 'Attachments (records)',
              value: String(counts.attachments),
            },
          ]}
          footnote="Attachment file bytes are cleared; restore the Attachments zip separately if you have one."
          confirmLabel="Replace"
          confirmDestructive
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void onConfirmRestore()}
        />
        {noticeDialog}
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.intro}>
          Pick a .embackup file. The file is validated before anything is
          changed. Restore is full replace — not a merge.
        </Text>
        <Button
          label="Choose backup file"
          variant="primary"
          onPress={() => void onPick()}
        />
      </ScrollView>
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[8],
    paddingBottom: space[24],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[12],
  },
  busyLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  intro: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: space[16],
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  fileName: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[12],
  },
  warnBanner: {
    marginBottom: space[16],
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: 'rgba(220,60,60,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(220,60,60,0.4)',
  },
  warnBannerText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    lineHeight: 18,
  },
  successTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[4],
  },
  successSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[16],
  },
  partialNote: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    lineHeight: 18,
    marginBottom: space[12],
  },
  footer: {
    paddingTop: space[8],
    paddingBottom: space[8],
    gap: space[8],
  },
  footerSecondary: { marginTop: 0 },
});
