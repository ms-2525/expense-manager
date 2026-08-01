/**
 * Excel hub — Settings → Data → Backup & Restore → Excel (ticket 09).
 * Header: Download template (icon + label); body: Import + Export cards.
 */

import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Sharing from 'expo-sharing';

import {
  buildTemplateFileName,
  buildTemplateWorkbook,
  cacheFileUri,
  writeWorkbookToUri,
} from '@/importExport/excel';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function ExcelHubScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const [templateBusy, setTemplateBusy] = useState(false);

  const downloadTemplate = useCallback(async () => {
    if (templateBusy) return;
    setTemplateBusy(true);
    try {
      const workbook = buildTemplateWorkbook();
      const fileName = buildTemplateFileName();
      const uri = cacheFileUri(fileName);
      await writeWorkbookToUri(workbook, uri);
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        showNotice(
          'Template saved',
          'Sharing is not available on this device. The template was written to app cache.',
        );
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: 'Download import template',
        UTI: 'org.openxmlformats.spreadsheetml.sheet',
      });
    } catch (e) {
      showError('Template failed', e, 'Could not build the template.');
    } finally {
      setTemplateBusy(false);
    }
  }, [showError, showNotice, templateBusy]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel="Download template"
          accessibilityState={{ busy: templateBusy, disabled: templateBusy }}
          onPress={() => void downloadTemplate()}
          disabled={templateBusy}
          style={({ pressed }) => [
            styles.hdrBtn,
            pressed && !templateBusy && styles.hdrBtnPressed,
            templateBusy && styles.hdrBtnDisabled,
          ]}
        >
          {templateBusy ? (
            <ActivityIndicator size="small" color={colors.primaryBright} />
          ) : (
            <View style={styles.hdrBtnInner}>
              <View style={styles.hdrBtnIcon}>
                <Ionicons
                  name="download-outline"
                  size={18}
                  color={colors.primaryBright}
                />
              </View>
              <Text style={styles.hdrBtnText}>Download template</Text>
            </View>
          )}
        </AppPressable>
      ),
    });
  }, [navigation, downloadTemplate, templateBusy]);

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
      >
        <Text style={styles.intro}>
          Transactions only. Masters must already exist by name. Use{' '}
          <Text style={styles.introEm}>Download template</Text> (top right) for
          the official columns.
        </Text>

        <View style={styles.cards}>
          <ExcelActionCard
            accessibilityLabel="Import transactions"
            icon="cloud-upload-outline"
            title="Import transactions"
            detail="Pick an .xlsx file. Every row is validated first — one error blocks the whole file."
            meta="Max 1,000 rows · all-or-nothing"
            tone="primary"
            onPress={() => router.push('/settings/excel-import' as Href)}
          />

          <ExcelActionCard
            accessibilityLabel="Export all transactions"
            icon="share-outline"
            title="Export all transactions"
            detail="See account-wise counts, then share the .xlsx. Always every transaction."
            meta="All rows · fixed file name stamp"
            tone="export"
            onPress={() => router.push('/settings/excel-export' as Href)}
          />
        </View>
      </ScrollView>
      {noticeDialog}
    </Screen>
  );
}

function ExcelActionCard({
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
  const metaColor = isPrimary ? colors.primaryBright : colors.moneyPositive;

  return (
    // Outer View owns spacing — margin on Pressable is unreliable on some Android builds.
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
            <Ionicons name={icon} size={26} color={iconColor} />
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
            <Ionicons name="chevron-forward" size={18} color={iconColor} />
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
  hdrBtn: {
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(28,108,255,0.45)',
    backgroundColor: colors.primarySoft,
  },
  hdrBtnPressed: { opacity: 0.85 },
  hdrBtnDisabled: { opacity: 0.55 },
  /** Icon + label on one baseline-centered row. */
  hdrBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hdrBtnIcon: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hdrBtnText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    lineHeight: 18,
    color: colors.primaryBright,
    includeFontPadding: false,
    textAlignVertical: 'center',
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
  /** Stack gap between Import / Export so borders never touch. */
  cards: {
    gap: space[20],
    marginBottom: space[16],
  },
  cardSlot: {
    // Keep each card’s layout box distinct (Android Pressable + LinearGradient).
    alignSelf: 'stretch',
  },
  cardPressed: {
    opacity: 0.88,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[14],
    paddingVertical: space[16],
    paddingHorizontal: space[16],
    minHeight: 112,
  },
  cardPrimary: {
    borderColor: 'rgba(28, 108, 255, 0.5)',
  },
  cardExport: {
    borderColor: 'rgba(61, 222, 122, 0.45)',
  },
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
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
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
});
