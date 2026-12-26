/**
 * Attachments hub — Settings → Data → Backup & Restore → Attachments.
 * Backup zip / Restore zip / All attachments (Excel + Full backup hub cards).
 */

import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { HubActionCard } from '@/ui/components/HubActionCard';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

export default function AttachmentsHubScreen() {
  const router = useRouter();

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
      >
        <Text style={styles.intro}>
          Receipt photos and files. Backup a .zip of file bytes, restore that zip
          after a books restore, or browse every file. Full backup stores
          attachment <Text style={styles.introEm}>records</Text> only — use this
          zip for the actual files.
        </Text>

        <View style={styles.cards}>
          <HubActionCard
            accessibilityLabel="Backup attachments"
            icon="cloud-upload-outline"
            title="Backup attachments"
            detail="Export present file bytes as a .zip and share."
            meta="File bytes only · Format: .zip"
            tone="export"
            onPress={() =>
              router.push('/settings/attachments-backup' as Href)
            }
          />
          <HubActionCard
            accessibilityLabel="Restore attachments"
            icon="cloud-download-outline"
            title="Restore attachments"
            detail="Pick a .zip. Files rematch to existing receipt records by id."
            meta="Rematch by id · after books restore"
            tone="primary"
            onPress={() =>
              router.push('/settings/attachments-restore' as Href)
            }
          />
          <HubActionCard
            accessibilityLabel="All attachments"
            icon="images-outline"
            title="All attachments"
            detail="Browse every file — count, size, sort."
            meta="Transactions and notes"
            tone="masters"
            onPress={() => router.push('/settings/attachments-all' as Href)}
          />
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
});
