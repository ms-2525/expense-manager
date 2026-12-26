/**
 * Export summary — display-only grand + per-account I/E/T, then system share.
 */

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { shareCacheFileThenDelete } from '@/importExport/shareCacheFile';

import {
  MAX_IMPORT_DATA_ROWS,
  MAX_MASTER_SHEET_ROWS,
  buildExportFileName,
  buildExportWorkbook,
  cacheFileUri,
  loadExportData,
  masterTypeExportLabel,
  writeWorkbookToUri,
  type ExportSummary,
  type LoadedExportData,
} from '@/importExport/excel';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatGroupedCount,
  type AmountDisplayFormat,
} from '@/domain/money';
import { getUserProfile, openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { CountCell, CountGrid } from '@/ui/components/CountCell';
import { confirmPaint } from '@/ui/components/dialogActionPaint';
import { EmptyState } from '@/ui/components/EmptyState';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Toggle } from '@/ui/components/Toggle';
import {
  excelExportLoadErrorMessage,
  excelExportPaint,
} from '@/ui/excel/excelExportPaint';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

/** True only when an exported transaction actually references an archived account. */
function exportUsesArchivedAccount(data: LoadedExportData): boolean {
  const archivedNames = new Set(
    data.masters.accounts
      .filter((account) => account.isArchived)
      .map((account) => account.name.trim().toLowerCase()),
  );
  if (archivedNames.size === 0) return false;
  return data.transactions.some((tx) =>
    [tx.outflowAccountId, tx.inflowAccountId].some((accountId) => {
      if (!accountId) return false;
      const name = data.nameMaps.accountName.get(accountId);
      return name != null && archivedNames.has(name.trim().toLowerCase());
    }),
  );
}

export default function ExcelExportScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, showNotice, noticeDialog } = useNoticeDialog();
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [data, setData] = useState<LoadedExportData | null>(null);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [fileNamePreview, setFileNamePreview] = useState(buildExportFileName());
  /** PRD §14.4 — default off. */
  const [includeMasters, setIncludeMasters] = useState(false);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    beginSoftLoad(userId);
    try {
      const db = await openAppDatabase();
      const [loaded, profile] = await Promise.all([
        loadExportData(db, userId),
        getUserProfile(db, userId),
      ]);
      setData(loaded);
      if (profile) setAmountDisplayFormat(profile.amountDisplayFormat);
      setFileNamePreview(buildExportFileName());
      setError(null);
      markSoftPainted(userId);
    } catch (e) {
      setError(excelExportLoadErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onExport = useCallback(async () => {
    if (!data || exporting) return;
    setExporting(true);
    try {
      const fileName = buildExportFileName();
      setFileNamePreview(fileName);
      const workbook = buildExportWorkbook(data.transactions, data.nameMaps, {
        includeMasters,
        masters: includeMasters ? data.masters : null,
      });
      const uri = cacheFileUri(fileName);
      await writeWorkbookToUri(workbook, uri);
      const share = await shareCacheFileThenDelete(uri, {
        mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: 'Share Excel export',
        UTI: 'org.openxmlformats.spreadsheetml.sheet',
      });
      if (share === 'saved') {
        showNotice(
          'Export ready',
          `File written as ${fileName}, but sharing is not available on this device.`,
        );
      }
    } catch (e) {
      showError('Export failed', e, 'Could not build the export file.');
    } finally {
      setExporting(false);
    }
  }, [data, exporting, includeMasters, showError, showNotice]);

  const paint = excelExportPaint({
    loading,
    error,
    transactionCount: data?.summary.grand.total ?? 0,
    includeMasters,
    hasSummary: data != null,
  });

  const overCapMasterSheets =
    includeMasters && data
      ? (
          [
            ['Categories', data.masters.categories.length],
            ['Subcategories', data.masters.subcategories.length],
            ['Payment Modes', data.masters.paymentModes.length],
            ['Tags', data.masters.tags.length],
            ['Payees', data.masters.payees.length],
            ['Cashback Rates', data.masters.cashbackRates.length],
          ] as const
        )
          .filter(([, count]) => count > MAX_MASTER_SHEET_ROWS)
          .map(([name]) => name)
      : [];

  if (paint === 'loading') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load export"
            body={error ?? 'Could not load export.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  const summary: ExportSummary | null = data?.summary ?? null;
  const empty = paint === 'empty';

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.pad}
        showsVerticalScrollIndicator={false}
      >
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.exportHero}>
          <Text style={styles.exportHeroTitle}>Full export</Text>
          <Text style={styles.exportHeroSub}>
            Every transaction (including Reconciled, SMS text, running balances,
            reward point value, recurring template, and timestamps). Optionally
            add accounts, account types, bill trackers, recurring, budgets, and
            global master sheets (Icon is its own column).
          </Text>
          <View style={styles.filenameBox}>
            <Text style={styles.filenameLabel}>File name</Text>
            <Text style={styles.filenameValue}>{fileNamePreview}</Text>
            <Text style={styles.filenameNote}>
              Stamp is always YYYY-MM-DD_HH-MM (24-hour), not your Settings
              date/time format.
            </Text>
          </View>
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.toggleBody}>
            <Text style={styles.toggleTitle}>Include masters</Text>
            <Text style={styles.toggleSub}>
              Accounts (Reward Point Value, Minimum Balance, Color, Sort Order)
              and Account Types, Bill Trackers (notes + attachment names),
              Recurring, Budgets, plus categories, subcategories, modes, tags,
              payees (aliases), and cashback rates (global; Sort Order
              included). Icon is its own column — never inside the name.
            </Text>
          </View>
          <Toggle value={includeMasters} onValueChange={setIncludeMasters} />
        </View>

        {data && data.summary.grand.total > MAX_IMPORT_DATA_ROWS ? (
          <View style={styles.softNote}>
            <Text style={styles.softNoteText}>
              This file has {data.summary.grand.total} transaction rows. Import
              transactions allows at most {MAX_IMPORT_DATA_ROWS}.
              Use Full backup to migrate the phone - the Transactions sheet
              cannot be imported back into the app.
            </Text>
          </View>
        ) : null}

        {overCapMasterSheets.length > 0 ? (
          <View style={styles.softNote}>
            <Text style={styles.softNoteText}>
              {overCapMasterSheets.join(', ')} has/have more than{' '}
              {MAX_MASTER_SHEET_ROWS} rows. Master import allows at most{' '}
              {MAX_MASTER_SHEET_ROWS} per sheet. Use Full backup to migrate the
              phone - these sheets cannot be imported back into the app.
            </Text>
          </View>
        ) : null}

        {data && exportUsesArchivedAccount(data) ? (
          <View style={styles.softNote}>
            <Text style={styles.softNoteText}>
              This export includes transactions on archived accounts. Import
              transactions refuses the whole file until those pots are
              unarchived, or use Full backup.
            </Text>
          </View>
        ) : null}

        {includeMasters && data?.masters.accountWiseEmpty.length ? (
          <View style={styles.softNote}>
            <Text style={styles.softNoteText}>
              Account-wise types export empty sheets (headers only):{' '}
              {[
                ...new Set(
                  data.masters.accountWiseEmpty.map(masterTypeExportLabel),
                ),
              ].join(', ')}
              . Switch to Global in Master scope to include those lists, or use
              Full backup.
            </Text>
          </View>
        ) : null}

        {empty ? (
          <EmptyState
            title="No transactions yet"
            body="Turn on Include masters to export accounts, account types, bill trackers, recurring, budgets, and global lists, or add transactions first."
          />
        ) : (
          <>
            <CountGrid style={styles.countGrid}>
              <CountCell
                n={summary!.grand.expense}
                label="Exp"
                tone="exp"
                amountDisplayFormat={amountDisplayFormat}
              />
              <CountCell
                n={summary!.grand.investment}
                label="Inv"
                tone="inv"
                amountDisplayFormat={amountDisplayFormat}
              />
              <CountCell
                n={summary!.grand.income}
                label="Inc"
                tone="inc"
                amountDisplayFormat={amountDisplayFormat}
              />
              <CountCell
                n={summary!.grand.transfer}
                label="Trf"
                tone="xfer"
                amountDisplayFormat={amountDisplayFormat}
              />
              <CountCell
                n={summary!.grand.total}
                label="Total"
                amountDisplayFormat={amountDisplayFormat}
              />
            </CountGrid>
            <Text style={styles.listLabel}>By account</Text>
            {summary!.byAccount.map((acct) => (
              <View key={acct.accountId} style={styles.acctCard}>
                <View style={styles.acctHd}>
                  <View style={styles.acctEmoji}>
                    <Text style={styles.acctEmojiText}>
                      {resolveAccountEmoji(acct.accountIcon, acct.accountType)}
                    </Text>
                  </View>
                  <View style={styles.acctNameCol}>
                    <Text style={styles.acctName} numberOfLines={1}>
                      {acct.accountName}
                    </Text>
                    {acct.accountType ? (
                      <Text style={styles.acctType} numberOfLines={1}>
                        {acct.accountType}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.acctTotal}>
                    <Text
                      style={styles.acctTotalN}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                    >
                      {formatGroupedCount(acct.rowTotal, amountDisplayFormat)}
                    </Text>
                    <Text style={styles.acctTotalL}>rows</Text>
                  </View>
                </View>
                <View style={styles.ietRow}>
                  <IetCell
                    n={formatGroupedCount(acct.income, amountDisplayFormat)}
                    label="Inc"
                    tone="inc"
                  />
                  <IetCell
                    n={formatGroupedCount(acct.expense, amountDisplayFormat)}
                    label="Exp"
                    tone="exp"
                  />
                  <IetCell
                    n={formatGroupedCount(acct.investment, amountDisplayFormat)}
                    label="Inv"
                    tone="inv"
                  />
                  <IetCell
                    n={formatGroupedCount(acct.transfer, amountDisplayFormat)}
                    label="Trf"
                    tone="xfer"
                  />
                </View>
              </View>
            ))}
            <Text style={styles.footnote}>
              Transfer rows may appear under both From and To accounts in this
              summary. The file still has one row per transaction.
            </Text>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={exporting ? 'Building…' : 'Export & share'}
          {...confirmPaint(false)}
          loading={exporting}
          disabled={empty || exporting}
          onPress={() => void onExport()}
        />
        <Button
          label="Cancel"
          variant="secondary"
          disabled={exporting}
          onPress={() => router.back()}
          style={styles.footerSecondary}
        />
      </View>
      {noticeDialog}
    </Screen>
  );
}

function IetCell({
  n,
  label,
  tone,
}: {
  n: string | number;
  label: string;
  tone: 'exp' | 'inc' | 'xfer' | 'inv';
}) {
  return (
    <View style={styles.ietCell}>
      <Text
        style={[
          styles.ietN,
          tone === 'exp' && styles.nExp,
          tone === 'inv' && styles.nInv,
          tone === 'inc' && styles.nInc,
          tone === 'xfer' && styles.nXfer,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {n}
      </Text>
      <Text style={styles.ietL}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
    paddingBottom: layout.screenBottomPadding,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  exportHero: {
    padding: space[14],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.primaryGlow,
    backgroundColor: colors.primarySoft,
    marginBottom: space[14],
  },
  exportHeroTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.primaryInk,
  },
  exportHeroSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginTop: space[4],
    lineHeight: 18,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    marginBottom: space[12],
  },
  toggleBody: { flex: 1, minWidth: 0 },
  toggleTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  toggleSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: 4,
    lineHeight: 18,
  },
  softNote: {
    padding: space[12],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.goldA35,
    backgroundColor: colors.warningDeepA16,
    marginBottom: space[12],
  },
  softNoteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    lineHeight: 18,
  },
  filenameBox: {
    marginTop: space[12],
    padding: space[10],
    borderRadius: radii.sm,
    backgroundColor: colors.veilA22,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
  },
  filenameLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: 4,
  },
  filenameValue: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  filenameNote: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 6,
    lineHeight: 16,
  },
  countGrid: {
    marginBottom: space[14],
  },
  nExp: { color: colors.moneyNegative },
  nInv: { color: colors.accentOrange },
  nInc: { color: colors.moneyPositive },
  nXfer: { color: colors.primaryInk },
  listLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: space[8],
  },
  acctCard: {
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    marginBottom: space[10],
  },
  acctHd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    marginBottom: space[12],
  },
  acctEmoji: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.whiteA05,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  acctEmojiText: { fontSize: fontSize.emoji },
  acctNameCol: { flex: 1, minWidth: 0 },
  acctName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  acctType: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  acctTotal: { alignItems: 'flex-end', maxWidth: '48%' },
  acctTotalN: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    textAlign: 'right',
  },
  acctTotalL: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  ietRow: {
    flexDirection: 'row',
    gap: 6,
  },
  ietCell: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.veilA18,
    borderWidth: 1,
    borderColor: colors.stroke,
    alignItems: 'center',
  },
  ietN: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    fontVariant: ['tabular-nums'],
    color: colors.textPrimary,
    alignSelf: 'stretch',
    textAlign: 'center',
  },
  ietL: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginTop: 2,
  },
  footnote: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    lineHeight: 16,
    marginTop: space[4],
  },
  footer: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[12],
    paddingBottom: space[16],
    gap: space[10],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.strokeStrong,
    backgroundColor: colors.background,
  },
  footerSecondary: {
    marginTop: 0,
  },
});
