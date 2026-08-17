/**
 * Backup & Restore hub — Settings → Data → Backup & Restore.
 * Data card (Excel Export and Import, Full Backup and Restore) + Attachments card (Backup / Restore / All).
 */

import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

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
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

/** Same accent as Settings → Data (Storage mode, Backup & Restore entry). */
const accent = settingsSectionAccents.data;

export default function BackupRestoreScreen() {
  const router = useRouter();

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
        </SettingsGroup>

        <SettingsGroup accent={accent} label="Attachments">
          <SettingsRow
            accent={accent}
            icon="cloud-upload-outline"
            title="Backup attachments"
            value=""
            detail="Export file bytes as .zip (Format: .zip)"
            onPress={() =>
              router.push('/settings/attachments-backup' as Href)
            }
          />
          <SettingsDivider />
          <SettingsRow
            accent={accent}
            icon="cloud-download-outline"
            title="Restore attachments"
            value=""
            detail="Import .zip and rematch files by id"
            onPress={() =>
              router.push('/settings/attachments-restore' as Href)
            }
          />
          <SettingsDivider />
          <SettingsRow
            accent={accent}
            icon="images-outline"
            title="All attachments"
            value=""
            detail="Browse every file — count, size, sort"
            onPress={() =>
              router.push('/settings/attachments-all' as Href)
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[8],
    paddingBottom: space[32],
  },
  softNote: {
    marginTop: space[16],
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: 'rgba(160,120,30,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(200,160,50,0.35)',
  },
  softNoteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    lineHeight: 18,
  },
});
