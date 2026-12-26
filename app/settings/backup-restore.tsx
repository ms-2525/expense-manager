/**
 * Backup & Restore hub — Settings → Data → Backup & Restore.
 * Data card: Excel, Full backup, and Attachments each open their own hub.
 * Full Export card: one tap builds Excel (masters ON) + full backup +
 * attachments zip and opens the system share sheet.
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { exportAndShareFullZip } from '@/importExport/fullZipExport';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  createExclusiveActionLock,
  pressExclusive,
} from '@/ui/components/exclusiveActionLock';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { Screen } from '@/ui/components/Screen';
import {
  SettingsDivider,
  SettingsGroup,
  SettingsRow,
} from '@/ui/components/SettingsList';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

/** Same accent as Settings → Data (Storage mode, Backup & Restore entry). */
const accent = settingsSectionAccents.data;

export default function BackupRestoreScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const [exporting, setExporting] = useState(false);
  const zipLockRef = useRef(createExclusiveActionLock());

  const onFullZipExport = useCallback(async () => {
    if (!userId || exporting) return;
    setExporting(true);
    try {
      const db = await openAppDatabase();
      const result = await exportAndShareFullZip(db, userId);
      if (result.status === 'saved') {
        showNotice(
          'Full ZIP ready',
          `File written as ${result.fileName}, but sharing is not available on this device.`,
        );
      }
    } catch (e) {
      showError('Full ZIP export failed', e, 'Could not create the ZIP file.');
    } finally {
      setExporting(false);
    }
  }, [userId, exporting, showError, showNotice]);

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
      >
        <SettingsGroup accent={accent} label="Data">
          <SettingsRow
            accent={accent}
            icon="document-text-outline"
            title="Excel Export and Import"
            value=""
            detail="Transactions + masters import, full export & share"
            onPress={() => router.push('/settings/excel' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={accent}
            icon="archive-outline"
            title="Full Backup and Restore"
            value=""
            detail="Create or restore .embackup — masters, prefs, transactions…"
            onPress={() => router.push('/settings/full-backup' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={accent}
            icon="images-outline"
            title="Attachments"
            value=""
            detail="Backup or restore file bytes · browse every file"
            onPress={() => router.push('/settings/attachments' as Href)}
          />
        </SettingsGroup>

        <SettingsGroup accent={accent} label="Full Export">
          <SettingsRow
            accent={accent}
            icon="download-outline"
            title="Full ZIP Export"
            value={exporting ? 'Building…' : ''}
            detail="One ZIP: Excel with masters ON + full backup + attachments"
            onPress={
              exporting
                ? undefined
                : pressExclusive(zipLockRef.current, onFullZipExport)
            }
          />
        </SettingsGroup>

        <View style={styles.softNote}>
          <Text style={styles.softNoteText}>
            Offline tip: export periodically via Excel or Full backup. Attachment
            files stay on this device and are never synced online — use the
            Attachments zip for file bytes (Full backup stores attachment records
            only).
          </Text>
        </View>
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
  softNote: {
    marginTop: space[16],
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: colors.btnWarningBg,
    borderWidth: 1,
    borderColor: colors.goldA35,
  },
  softNoteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    lineHeight: 18,
  },
});
