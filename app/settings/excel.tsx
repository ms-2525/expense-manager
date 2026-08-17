/**
 * Excel hub — Settings → Data → Backup & Restore → Excel (ticket 09 + 17).
 * Header: Download template; body: Import transactions · Import masters · Export.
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
  MAX_MASTER_SHEET_ROWS,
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
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

type CardTone = 'primary' | 'masters' | 'export';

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
                  size={iconSize.chevron}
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
          Import or export <Text style={styles.introEm}>transactions</Text> and{' '}
          <Text style={styles.introEm}>global masters</Text>. Download the
          multi-sheet template (top right) for official columns, including a
          separate Icon column on masters.
        </Text>

        <View style={styles.cards}>
          <ExcelActionCard
            accessibilityLabel="Import transactions"
            icon="cloud-upload-outline"
            title="Import transactions"
            detail="Reads the Transactions sheet only. Every row is validated first — one error blocks the whole file. Masters must already exist by name."
            meta="Max 1,000 rows · all-or-nothing"
            tone="primary"
            onPress={() => router.push('/settings/excel-import' as Href)}
          />

          <ExcelActionCard
            accessibilityLabel="Import masters"
            icon="list-outline"
            title="Import masters"
            detail="Create-missing categories, subcategories, modes, tags, payees, and cashback rates. Existing names are skipped; Icon applies on create only."
            meta={`Global only · max ${MAX_MASTER_SHEET_ROWS} rows per sheet`}
            tone="masters"
            onPress={() =>
              router.push('/settings/excel-import-masters' as Href)
            }
          />

          <ExcelActionCard
            accessibilityLabel="Export"
            icon="share-outline"
            title="Export"
            detail="See account-wise counts, optionally include master sheets, then share the .xlsx. Always every transaction."
            meta="All rows · Include masters off by default"
            tone="export"
            onPress={() => router.push('/settings/excel-export' as Href)}
          />
        </View>
      </ScrollView>
      {noticeDialog}
    </Screen>
  );
}

function tonePalette(tone: CardTone) {
  if (tone === 'export') {
    return {
      iconColor: colors.moneyPositive,
      border: 'rgba(61, 222, 122, 0.45)',
      wellBg: colors.successSoft,
      wellBorder: 'rgba(61, 222, 122, 0.4)',
      chevronBorder: 'rgba(61, 222, 122, 0.35)',
    };
  }
  if (tone === 'masters') {
    return {
      iconColor: colors.btnWarningLabel,
      border: 'rgba(200, 160, 50, 0.45)',
      wellBg: colors.btnWarningBg,
      wellBorder: 'rgba(200, 160, 50, 0.4)',
      chevronBorder: 'rgba(200, 160, 50, 0.35)',
    };
  }
  return {
    iconColor: colors.primaryBright,
    border: 'rgba(28, 108, 255, 0.5)',
    wellBg: colors.primarySoft,
    wellBorder: 'rgba(28, 108, 255, 0.45)',
    chevronBorder: 'rgba(28, 108, 255, 0.35)',
  };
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
  tone: CardTone;
  onPress: () => void;
}) {
  const palette = tonePalette(tone);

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
          style={[styles.card, { borderColor: palette.border }]}
        >
          <View
            style={[
              styles.iconWell,
              {
                backgroundColor: palette.wellBg,
                borderColor: palette.wellBorder,
              },
            ]}
          >
            <Ionicons name={icon} size={iconSize.empty} color={palette.iconColor} />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardDetail}>{detail}</Text>
            <Text style={[styles.cardMeta, { color: palette.iconColor }]}>
              {meta}
            </Text>
          </View>
          <View
            style={[
              styles.chevronWell,
              {
                backgroundColor: palette.wellBg,
                borderColor: palette.chevronBorder,
              },
            ]}
          >
            <Ionicons
              name="chevron-forward"
              size={iconSize.chevron}
              color={palette.iconColor}
            />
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
  cards: {
    gap: space[20],
    marginBottom: space[16],
  },
  cardSlot: {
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
  iconWell: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1.5,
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
});
