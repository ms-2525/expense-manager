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
import { HubActionCard } from '@/ui/components/HubActionCard';
import { Screen } from '@/ui/components/Screen';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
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
            <ActivityIndicator size="small" color={colors.primaryInk} />
          ) : (
            <View style={styles.hdrBtnInner}>
              <View style={styles.hdrBtnIcon}>
                <Ionicons
                  name="download-outline"
                  size={iconSize.chevron}
                  color={colors.primaryInk}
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
          separate Icon column on masters (and optional Payee aliases).
        </Text>

        <View style={styles.cards}>
          <HubActionCard
            accessibilityLabel="Import transactions"
            icon="cloud-upload-outline"
            title="Import transactions"
            detail="Reads the Transactions sheet only. Every row is validated first — one error blocks the whole file. Masters must already exist by name."
            meta="Max 1,000 rows · all-or-nothing"
            tone="primary"
            onPress={() => router.push('/settings/excel-import' as Href)}
          />

          <HubActionCard
            accessibilityLabel="Import masters"
            icon="list-outline"
            title="Import masters"
            detail="Create-missing categories, subcategories, modes, tags, payees (with optional aliases), and cashback rates. Existing names are skipped; Icon applies on create only."
            meta={`Global only · max ${MAX_MASTER_SHEET_ROWS} rows per sheet`}
            tone="masters"
            onPress={() =>
              router.push('/settings/excel-import-masters' as Href)
            }
          />

          <HubActionCard
            accessibilityLabel="Export"
            icon="share-outline"
            title="Export"
            detail="See account-wise counts, optionally include accounts, account types, bill trackers, recurring, budgets, and master sheets, then share the .xlsx. Always every transaction."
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

const styles = StyleSheet.create({
  pad: {
    paddingTop: space[8],
    paddingBottom: layout.screenBottomPadding,
  },
  hdrBtn: {
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: layout.screenHorizontalPadding,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.btnPrimaryBorder,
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
    color: colors.primaryInk,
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
