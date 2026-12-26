/**
 * Restore full backup — pick → preview → confirm → green success / red fail.
 */

import * as DocumentPicker from 'expo-document-picker';
import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  pickAndImportAttachmentsZip,
  shouldOfferRestoreAttachmentsZip,
} from '@/importExport/attachments';
import {
  buildBackupSummary,
  buildBackupSummaryFromFile,
  clearAttachmentFilesAfterRestore,
  commitRestore,
  fullBackupAttachmentWipeFailCopy,
  liveFeatureWipeWarnings,
  parseBackupFile,
  readBackupFile,
  refreshLiveChromeAfterRestore,
  validateBackupForRestore,
  type FullBackupCounts,
  type FullBackupFileV1,
} from '@/importExport/fullBackup';
import { ensureSmsHelperStore, getUserProfile, openAppDatabase, SCHEMA_VERSION } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { useCardPaymentReminderSync } from '@/ui/cards/CardPaymentReminderProvider';
import { Button } from '@/ui/components/Button';
import { confirmPaint } from '@/ui/components/dialogActionPaint';
import {
  AttachmentsZipTip,
  FullBackupSummaryTables,
} from '@/ui/components/FullBackupSummaryTables';
import { OutcomeFailedStep } from '@/ui/components/OutcomeFailedStep';
import { Screen } from '@/ui/components/Screen';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useAttachmentsZipImportConfirm } from '@/ui/attachments/useAttachmentsZipImportConfirm';
import { useAttachmentsZipOverwriteConfirm } from '@/ui/attachments/useAttachmentsZipOverwriteConfirm';
import { useOutcomeHeaderWash } from '@/ui/components/useOutcomeHeaderWash';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import {
  outcomeTitleColor,
  outcomeWash,
} from '@/ui/presentation/outcomePaint';
import { useHideOverlayForSystemScreen } from '@/ui/motion/useHideOverlayForSystemScreen';
import { usePinLockOptional } from '@/ui/pin/PinLockProvider';
import { useSmsOptional } from '@/ui/sms/SmsProvider';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

type Step = 'pick' | 'preview' | 'committing' | 'success' | 'failed';

type SuccessNotes = {
  modeGateSynced: boolean;
  foreignKeysRestored: boolean;
  attachmentCleanupOk: boolean;
  /** App PIN was on just before this restore (backup never carries the PIN). */
  pinWasOn: boolean;
};

export default function FullBackupRestoreScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const { confirmImport, importDialog } = useAttachmentsZipImportConfirm();
  const { confirmOverwrite, overwriteDialog } =
    useAttachmentsZipOverwriteConfirm();
  const pinLock = usePinLockOptional();
  const sms = useSmsOptional();
  const { refreshSchedule: refreshCardReminders } = useCardPaymentReminderSync();

  const [step, setStep] = useState<Step>('pick');
  const [fileName, setFileName] = useState<string | null>(null);
  const [backup, setBackup] = useState<FullBackupFileV1 | null>(null);
  const [counts, setCounts] = useState<FullBackupCounts | null>(null);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successNotes, setSuccessNotes] = useState<SuccessNotes | null>(null);
  const [failMessage, setFailMessage] = useState<string | null>(null);
  const [offerZip, setOfferZip] = useState(false);
  const {
    away: zipAway,
    busy: zipBusy,
    showAgain: cancelZipTrip,
    runAway: runZipPick,
  } = useHideOverlayForSystemScreen();
  const [wipeWarnings, setWipeWarnings] = useState<string[]>([]);


  const reset = useCallback(() => {
    cancelZipTrip();
    setStep('pick');
    setFileName(null);
    setBackup(null);
    setCounts(null);
    setConfirmOpen(false);
    setSuccessNotes(null);
    setFailMessage(null);
    setOfferZip(false);
    setWipeWarnings([]);
  }, [cancelZipTrip]);

  useEffect(() => {
    if (!userId) return;
    void (async () => {
      try {
        const db = await openAppDatabase();
        const profile = await getUserProfile(db, userId);
        if (profile) setAmountDisplayFormat(profile.amountDisplayFormat);
      } catch {
        // Keep default grouping if profile cannot load.
      }
    })();
  }, [userId]);

  const outcome =
    step === 'success' ? 'success' : step === 'failed' ? 'failed' : null;
  useOutcomeHeaderWash(outcome);

  const onPick = useCallback(async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'application/octet-stream'],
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
      let liveWarnings: string[] = [];
      if (userId) {
        try {
          const db = await openAppDatabase();
          const live = await buildBackupSummary(db, userId);
          liveWarnings = liveFeatureWipeWarnings(summary, live);
        } catch {
          liveWarnings = [];
        }
      }
      setFileName(asset.name ?? 'backup.embackup');
      setBackup(parsed.file);
      setCounts(summary);
      setWipeWarnings(liveWarnings);
      setStep('preview');
    } catch (e) {
      showError('Could not read backup', e, 'Please pick a different file.');
    }
  }, [showError, userId]);

  const onConfirmRestore = useCallback(async () => {
    if (!userId || !backup) return;
    setConfirmOpen(false);
    setStep('committing');
    // Snapshot before commitRestore nulls pin_hash + refresh flips the lock off.
    const pinWasOn = pinLock?.pinEnabled ?? false;
    try {
      const db = await openAppDatabase();
      // If this throws, SQLite rolled back — ledger unchanged.
      const restoreResult = await commitRestore(db, userId, backup);

      try {
        const profile = await getUserProfile(db, userId);
        if (profile) setAmountDisplayFormat(profile.amountDisplayFormat);
      } catch {
        // Keep default grouping if restored profile cannot load.
      }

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

      // Ledger is already replaced — chrome miss must not fail this screen.
      try {
        await refreshLiveChromeAfterRestore({
          refreshPinStatus: () =>
            pinLock?.refreshPinStatus() ?? Promise.resolve(),
          refreshSmsFeatureToggles: () =>
            sms?.refreshFeatureToggles() ?? Promise.resolve(),
          refreshSmsInbox: () => sms?.refreshCatchUp() ?? Promise.resolve(),
          refreshCardReminders,
        });
      } catch {
        // Auxiliary chrome refresh must never flip a restored ledger to failed.
      }

      setSuccessNotes({
        modeGateSynced: restoreResult.modeGateSynced,
        foreignKeysRestored: restoreResult.foreignKeysRestored,
        attachmentCleanupOk,
        pinWasOn,
      });
      if (shouldOfferRestoreAttachmentsZip(counts?.attachments ?? 0)) {
        setOfferZip(true);
      }
      setStep('success');
    } catch (e) {
      const detail = e instanceof Error ? e.message : '';
      setFailMessage(
        detail.trim().length > 0
          ? detail
          : 'Your ledger was not changed. Please try again.',
      );
      setStep('failed');
    }
  }, [userId, backup, counts, pinLock, sms, refreshCardReminders]);

  const onRestoreAttachmentsZip = useCallback(async () => {
    if (!userId || zipBusy) return;
    await runZipPick(async (stillCurrent) => {
      try {
        const result = await pickAndImportAttachmentsZip(userId, {
          confirmImport,
          confirmOverwrite,
        });
        if (!stillCurrent()) return;
        if (result.status === 'cancelled') return;
        setOfferZip(false);
        showNotice(
          'Attachments restored',
          `Restored ${result.restored.length} file(s). Skipped ${result.skipped.length}.`,
        );
      } catch (e) {
        setOfferZip(false);
        showError(
          'Attachments zip failed',
          e,
          'The ledger is still restored. You can pick another zip or tap Done.',
        );
      }
    });
  }, [
    userId,
    zipBusy,
    runZipPick,
    showError,
    showNotice,
    confirmImport,
    confirmOverwrite,
  ]);

  if (step === 'committing') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.centered}>
          <LoadingSpinner />
          <Text style={styles.busyLabel}>Restoring backup…</Text>
        </View>
      </Screen>
    );
  }

  if (step === 'failed') {
    return (
      <Screen
        edges={['bottom', 'left', 'right']}
        canvasTint={outcomeWash('failed')}
      >
        <OutcomeFailedStep
          title="Restore failed"
          message="Your ledger was not changed. Please try again."
          detail={failMessage}
          onTryAgain={() => {
            setFailMessage(null);
            setStep(counts ? 'preview' : 'pick');
          }}
        />
        {noticeDialog}
      </Screen>
    );
  }

  if (step === 'success' && counts) {
    const notes = successNotes;
    return (
      <Screen
        edges={['bottom', 'left', 'right']}
        canvasTint={outcomeWash('success')}
      >
        <ScrollView
          contentContainerStyle={styles.pad}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
        >
          <Text
            style={[
              styles.successTitle,
              { color: outcomeTitleColor('success') },
            ]}
          >
            Restore complete
          </Text>
          <Text style={styles.successSub}>
            Your ledger now matches this backup.
          </Text>
          {notes && !notes.modeGateSynced ? (
            <Text style={styles.partialNote}>
              Note: offline mode flag could not be refreshed. Restart the app if
              Home does not load.
            </Text>
          ) : null}
          {notes && !notes.foreignKeysRestored ? (
            <Text style={styles.partialNote}>
              Note: database checks could not be turned back on. Restart the app
              before changing any data.
            </Text>
          ) : null}
          {notes && !notes.attachmentCleanupOk ? (
            <Text style={styles.partialNote}>
              {fullBackupAttachmentWipeFailCopy()}
            </Text>
          ) : null}
          {notes && notes.pinWasOn ? (
            <Text style={styles.partialNote}>
              Note: App PIN was on before this restore. The backup never
              carries your PIN, so the lock is off now — turn it back on in
              Settings → App PIN.
            </Text>
          ) : null}
          <FullBackupSummaryTables
            counts={counts}
            amountDisplayFormat={amountDisplayFormat}
          />
          <AttachmentsZipTip visible={counts.attachments > 0} />
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label="Done"
            variant="primary"
            disabled={zipBusy}
            onPress={() => router.replace('/(tabs)' as Href)}
          />
        </View>
        {zipAway ? null : (
        <WarningDialog
          visible={offerZip}
          tone="warning"
          title="Restore photos now?"
          message="The books are restored. This backup has attachment records. Restore the attachments zip to put the receipt photos back."
          footnote="Skip keeps the restored ledger. You can restore the zip later from Backup & Restore → Attachments."
          cancelLabel="Not now"
          confirmLabel="Choose attachments zip"
          loading={zipBusy}
          onCancel={() => {
            if (zipBusy) return;
            setOfferZip(false);
          }}
          onConfirm={onRestoreAttachmentsZip}
        />
        )}
        {importDialog}
        {overwriteDialog}
        {noticeDialog}
      </Screen>
    );
  }

  if (step === 'preview' && counts) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.pad}
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
        >
          <Text style={styles.fileName}>{fileName}</Text>
          <View style={styles.warnBanner}>
            <Text style={styles.warnBannerText}>
              This will replace all data on this device.
            </Text>
            {wipeWarnings.map((warning) => (
              <Text key={warning} style={styles.warnBannerText}>
                {warning}
              </Text>
            ))}
          </View>
          <FullBackupSummaryTables
            counts={counts}
            amountDisplayFormat={amountDisplayFormat}
          />
          <AttachmentsZipTip visible={counts.attachments > 0} />
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label="Replace all data"
            {...confirmPaint(true)}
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
          message={
            wipeWarnings.length > 0
              ? `Everything currently on this device will be deleted and replaced with the backup. This cannot be undone. ${wipeWarnings.join(' ')}`
              : 'Everything currently on this device will be deleted and replaced with the backup. This cannot be undone.'
          }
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
              label: 'Budgets',
              value: String(counts.budgets),
            },
            {
              label: 'Bill trackers',
              value: String(counts.billTrackers),
            },
            {
              label: 'Notes',
              value: String(counts.accountNotes),
            },
            {
              label: 'SMS memory',
              value: String(counts.smsFingerprints),
            },
            {
              label: 'SMS mappings',
              value: String(counts.smsMappings),
            },
            {
              label: 'Payee aliases',
              value: String(counts.payeeAliases),
            },
            {
              label: 'Cashback cap rules',
              value: String(counts.cashbackCapRules),
            },
            {
              label: 'Bank check days',
              value: String(counts.bankCheckDays),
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
          onConfirm={onConfirmRestore}
        />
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
    paddingBottom: layout.screenBottomPadding,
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
    backgroundColor: colors.whiteA05,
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
    backgroundColor: colors.btnDangerBg,
    borderWidth: 1,
    borderColor: colors.btnDangerBorder,
  },
  warnBannerText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.btnDangerLabel,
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
