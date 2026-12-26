/**
 * Create full backup — summary → Create & share.
 */

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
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
  countPresentAttachmentFiles,
  exportAndSharePresentAttachments,
  shouldOfferCreateAttachmentsZip,
} from '@/importExport/attachments';
import { shareCacheFileThenDelete } from '@/importExport/shareCacheFile';
import {
  buildBackupFileName,
  buildBackupSummary,
  cacheBackupFileUri,
  serializeBackup,
  stringifyBackup,
  writeBackupFile,
  type FullBackupCounts,
} from '@/importExport/fullBackup';
import { openAppDatabase, getUserProfile } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  fullBackupCreateLoadErrorMessage,
  fullBackupCreatePaint,
} from '@/ui/backup/fullBackupCreatePaint';
import { Button } from '@/ui/components/Button';
import {
  createExclusiveActionLock,
  pressExclusive,
} from '@/ui/components/exclusiveActionLock';
import { confirmPaint } from '@/ui/components/dialogActionPaint';
import {
  AttachmentsZipTip,
  FullBackupSummaryTables,
} from '@/ui/components/FullBackupSummaryTables';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { useHideOverlayForSystemScreen } from '@/ui/motion/useHideOverlayForSystemScreen';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function FullBackupCreateScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading(true);
  const [sharing, setSharing] = useState(false);
  const [offerZip, setOfferZip] = useState(false);
  const {
    away: zipAway,
    busy: zipSharing,
    runAway: runZipShare,
  } = useHideOverlayForSystemScreen();
  const [counts, setCounts] = useState<FullBackupCounts | null>(null);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [fileName, setFileName] = useState(buildBackupFileName());
  const [loadError, setLoadError] = useState<string | null>(null);
  const shareLockRef = useRef(createExclusiveActionLock());

  const load = useCallback(async () => {
    if (!userId) {
      setLoadError('Profile not ready. Restart the app and try again.');
      setLoading(false);
      return;
    }
    beginSoftLoad(userId);
    setLoadError(null);
    try {
      const db = await openAppDatabase();
      const [summary, profile] = await Promise.all([
        buildBackupSummary(db, userId),
        getUserProfile(db, userId),
      ]);
      setCounts(summary);
      if (profile) setAmountDisplayFormat(profile.amountDisplayFormat);
      setFileName(buildBackupFileName());
      markSoftPainted(userId);
    } catch (e) {
      setLoadError(fullBackupCreateLoadErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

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
      const share = await shareCacheFileThenDelete(uri, {
        mimeType: 'application/json',
        dialogTitle: 'Share full backup',
      });
      if (share === 'saved') {
        const present = await countPresentAttachmentFiles(db, userId);
        if (shouldOfferCreateAttachmentsZip(present)) {
          setOfferZip(true);
        } else {
          showNotice(
            'Backup ready',
            `File written as ${name}, but sharing is not available on this device.`,
          );
        }
      } else {
        const present = await countPresentAttachmentFiles(db, userId);
        if (shouldOfferCreateAttachmentsZip(present)) {
          setOfferZip(true);
        }
      }
    } catch (e) {
      showError('Backup failed', e, 'Could not create the backup file.');
    } finally {
      setSharing(false);
    }
  }, [userId, sharing, showError, showNotice]);

  const onShareAttachmentsZip = useCallback(async () => {
    if (!userId || zipSharing) return;
    await runZipShare(async (stillCurrent) => {
      try {
        const db = await openAppDatabase();
        const result = await exportAndSharePresentAttachments(db, userId);
        if (!stillCurrent()) return;
        setOfferZip(false);
        if (result.status === 'empty') {
          showNotice(
            'Nothing to back up',
            'No attachment files are present on this device.',
          );
          return;
        }
        if (result.status === 'saved') {
          showNotice('Attachments zip ready', 'Zip written to app cache.');
        }
      } catch (e) {
        showError(
          'Attachments zip failed',
          e,
          'The books backup is still saved. You can try the zip later from Attachments.',
        );
      }
    });
  }, [userId, zipSharing, runZipShare, showError, showNotice]);

  const paint = fullBackupCreatePaint({
    loading,
    error: loadError,
    hasCounts: counts != null,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error' || !counts) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load backup summary"
            body={loadError ?? 'Could not load backup summary.'}
            onRetry={() => void load()}
          />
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
        {loadError ? <Text style={styles.error}>{loadError}</Text> : null}
        <Text style={styles.fileName}>{fileName}</Text>
        <FullBackupSummaryTables
          counts={counts}
          amountDisplayFormat={amountDisplayFormat}
        />
        <AttachmentsZipTip visible={counts.attachments > 0} />
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={sharing ? 'Building…' : 'Create & share'}
          {...confirmPaint(false)}
          loading={sharing}
          disabled={sharing || zipSharing}
          onPress={pressExclusive(shareLockRef.current, onShare)}
        />
        <Button
          label="Cancel"
          variant="secondary"
          disabled={sharing || zipSharing}
          onPress={() => router.back()}
          style={styles.footerSecondary}
        />
      </View>
      {zipAway ? null : (
      <WarningDialog
        visible={offerZip}
        tone="warning"
        title="Also save the photos?"
        message="The books file is records only. This zip is the receipt photos on this phone."
        footnote="Not now keeps the books backup you already saved. You can still make the zip later from Backup & Restore → Attachments."
        cancelLabel="Not now"
        confirmLabel="Share attachments zip"
        loading={zipSharing}
        onCancel={() => {
          if (zipSharing) return;
          setOfferZip(false);
        }}
        onConfirm={onShareAttachmentsZip}
      />
      )}
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[8],
    paddingBottom: layout.screenBottomPadding,
    paddingHorizontal: space[4],
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  fileName: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[16],
    padding: space[10],
    borderRadius: radii.sm,
    backgroundColor: colors.whiteA05,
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
