/**
 * Full backup hub — Create + Restore (Excel hub parity).
 */

import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { HubActionCard } from '@/ui/components/HubActionCard';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

export default function FullBackupHubScreen() {
  const router = useRouter();

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
      >
        <Text style={styles.intro}>
          Full app data backup: transactions, masters, preferences, recurring,
          and SMS keywords. Attachment <Text style={styles.introEm}>records</Text>{' '}
          are included; file bytes use the separate Attachments zip.
        </Text>

        <View style={styles.cards}>
          <HubActionCard
            accessibilityLabel="Create backup"
            icon="share-outline"
            title="Create backup"
            detail="See summary counts, then share a .embackup file."
            meta="Summary first · date + time stamp"
            tone="export"
            onPress={() =>
              router.push('/settings/full-backup-create' as Href)
            }
          />
          <HubActionCard
            accessibilityLabel="Restore from backup"
            icon="cloud-download-outline"
            title="Restore from backup"
            detail="Pick a .embackup file. Preview, then replace everything on this device."
            meta="Full replace · all-or-nothing"
            tone="primary"
            onPress={() =>
              router.push('/settings/full-backup-restore' as Href)
            }
          />
        </View>

        <View style={styles.softNote}>
          <Text style={styles.softNoteText}>
            Offline tip: create a full backup periodically. Excel remains
            transactions-only; Attachments zip holds receipt file bytes.
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[8],
    paddingBottom: layout.screenBottomPadding,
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
  introEm: {
    color: colors.textSoft,
    fontFamily: fonts.bold,
  },
  cards: {
    gap: space[20],
    marginBottom: space[16],
  },
  softNote: {
    marginTop: space[8],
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
