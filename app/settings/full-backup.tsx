/**
 * Full backup hub — Create + Restore (Excel hub parity).
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Screen } from '@/ui/components/Screen';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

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
          <ActionCard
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
          <ActionCard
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

function ActionCard({
  accessibilityLabel,
  icon,
  title,
  detail,
  meta,
  tone,
  onPress,
}: {
  accessibilityLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
  meta: string;
  tone: 'primary' | 'export';
  onPress: () => void;
}) {
  const isPrimary = tone === 'primary';
  const iconColor = isPrimary ? colors.primaryBright : colors.moneyPositive;
  const metaColor = iconColor;

  return (
    <View style={styles.cardSlot}>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.cardPressed]}
      >
        <GradientSurface
          variant="custom"
          borderRadius={radii.card}
          borderWidth={1.5}
          style={[
            styles.card,
            isPrimary ? styles.cardPrimary : styles.cardExport,
          ]}
        >
          <View
            style={[
              styles.iconWell,
              isPrimary ? styles.iconWellPrimary : styles.iconWellExport,
            ]}
          >
            <Ionicons name={icon} size={iconSize.empty} color={iconColor} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardDetail}>{detail}</Text>
            <Text style={[styles.cardMeta, { color: metaColor }]}>{meta}</Text>
          </View>
          <View
            style={[
              styles.chevronWell,
              isPrimary ? styles.chevronWellPrimary : styles.chevronWellExport,
            ]}
          >
            <Ionicons name="chevron-forward" size={iconSize.chevron} color={iconColor} />
          </View>
        </GradientSurface>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[8],
    paddingBottom: space[32],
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
  introEm: {
    color: colors.textSoft,
    fontFamily: fonts.bold,
  },
  cards: {
    gap: space[20],
    marginBottom: space[16],
  },
  cardSlot: { alignSelf: 'stretch' },
  cardPressed: { opacity: 0.88 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[14],
    paddingVertical: space[16],
    paddingHorizontal: space[16],
    minHeight: 112,
  },
  cardPrimary: { borderColor: 'rgba(28, 108, 255, 0.5)' },
  cardExport: { borderColor: 'rgba(61, 222, 122, 0.45)' },
  iconWell: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1.5,
  },
  iconWellPrimary: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.45)',
  },
  iconWellExport: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(61, 222, 122, 0.4)',
  },
  cardBody: { flex: 1, minWidth: 0 },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    lineHeight: 22,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  cardDetail: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: space[4],
    lineHeight: 18,
  },
  cardMeta: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    marginTop: space[8],
    lineHeight: 16,
  },
  chevronWell: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
  },
  chevronWellPrimary: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.35)',
  },
  chevronWellExport: {
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(61, 222, 122, 0.35)',
  },
  softNote: {
    marginTop: space[8],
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
