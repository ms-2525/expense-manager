/**
 * Backup & Restore hub — Settings → Data → Backup & Restore.
 * Same SettingsList chrome as root Settings (Payment modes, Payees, …).
 * Accent = Data section so icon wells/borders match the parent group.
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
        <SettingsGroup accent={accent}>
          <SettingsRow
            accent={accent}
            icon="document-text-outline"
            title="Excel"
            value=""
            detail="Transactions template, import wizard, full export & share"
            onPress={() => router.push('/settings/excel' as Href)}
          />
          <SettingsDivider />
          <SettingsRow
            accent={accent}
            icon="archive-outline"
            title="Full backup"
            value="Later"
            detail="One-tap restore of everything — masters, formats, preferences…"
            muted
          />
        </SettingsGroup>

        <View style={styles.softNote}>
          <Text style={styles.softNoteText}>
            Offline tip: export periodically via Excel. Full app backup (when
            ready) restores masters, formats, and preferences.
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
