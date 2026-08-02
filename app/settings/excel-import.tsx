/**
 * Excel import wizard — pick → validate → errors | preview → confirm → success.
 * Business rules live in importExport/excel; this screen only wires picker + UI.
 */

import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  totalsByIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  commitImport,
  loadImportMasterContext,
  loadWorkbookFromUri,
  rawSheetFromWorkbook,
  validateImport,
  type CommitImportResult,
  type ImportRowError,
  type ImportTypeCounts,
  type ValidateImportOk,
  type ValidatedImportRow,
} from '@/importExport/excel';
import { openAppDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppPressable } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList } from '@/ui/components/LedgerDaySectionList';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { Screen } from '@/ui/components/Screen';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

type Step =
  | 'pick'
  | 'validating'
  | 'errors'
  | 'preview'
  | 'committing'
  | 'success';

type PickedFile = {
  uri: string;
  name: string;
  size: number | null;
};

const ERROR_EXAMPLES = 5;

export default function ExcelImportScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();

  const [step, setStep] = useState<Step>('pick');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<ImportRowError[]>([]);
  const [errorCount, setErrorCount] = useState(0);
  const [rowCount, setRowCount] = useState(0);
  const [validated, setValidated] = useState<ValidateImportOk | null>(null);
  const [commitResult, setCommitResult] = useState<CommitImportResult | null>(
    null,
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );

  const resetToPick = useCallback(() => {
    setStep('pick');
    setFile(null);
    setErrors([]);
    setErrorCount(0);
    setRowCount(0);
    setValidated(null);
    setCommitResult(null);
  }, []);

  const pickFile = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'application/octet-stream',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setFile({
        uri: asset.uri,
        name: asset.name || 'import.xlsx',
        size: asset.size ?? null,
      });
      setErrors([]);
      setValidated(null);
      setStep('pick');
    } catch (e) {
      showError('Could not open file', e, 'Document picker failed.');
    }
  }, [showError]);

  const runValidate = useCallback(async () => {
    if (!file || !userId) return;
    setStep('validating');
    try {
      const db = await openAppDatabase();
      const [profile, workbook, context] = await Promise.all([
        getUserProfile(db, userId),
        loadWorkbookFromUri(file.uri),
        loadImportMasterContext(db, userId),
      ]);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setAmountFormat(profile.amountDisplayFormat);
        setDateFormat(profile.dateDisplayFormat);
      }
      const sheet = rawSheetFromWorkbook(workbook, file.name);
      const result = validateImport(sheet, context);
      if (!result.ok) {
        setErrors(result.errors);
        setErrorCount(result.errorCount);
        setRowCount(result.rowCount);
        setValidated(null);
        setStep('errors');
        return;
      }
      setValidated(result);
      setErrors([]);
      setStep('preview');
    } catch (e) {
      setStep('pick');
      showError(
        'Validation failed',
        e,
        'Could not read or validate the Excel file.',
      );
    }
  }, [file, userId, showError]);

  const runCommit = useCallback(async () => {
    if (!validated || !userId) return;
    setStep('committing');
    try {
      const db = await openAppDatabase();
      const result = await commitImport(db, userId, validated.rows);
      setCommitResult(result);
      setStep('success');
    } catch (e) {
      setStep('preview');
      showError('Import failed', e, 'Nothing was saved. Please try again.');
    }
  }, [validated, userId, showError]);

  const previewLines = useMemo(() => {
    if (!validated) return [];
    // Newest-first for Global Transactions chrome
    return [...validated.rows]
      .sort((a, b) => {
        if (a.transactionDate !== b.transactionDate) {
          return a.transactionDate < b.transactionDate ? 1 : -1;
        }
        return b.fileRowIndex - a.fileRowIndex;
      })
      .map((row) => ({
        ...row,
        id: `preview-${row.fileRowIndex}`,
        deltaMinor: row.amountMinor,
      }));
  }, [validated]);

  const dayTotals = useMemo(
    () => totalsByIsoDate(previewLines),
    [previewLines],
  );

  const sections = useMemo(
    () => buildDaySections(previewLines, dayTotals, dateFormat),
    [previewLines, dayTotals, dateFormat],
  );

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      {step === 'pick' || step === 'validating' ? (
        <PickStep
          file={file}
          validating={step === 'validating'}
          onPick={() => void pickFile()}
          onClear={() => setFile(null)}
          onValidate={() => void runValidate()}
          onCancel={() => router.back()}
        />
      ) : null}

      {step === 'errors' ? (
        <ErrorsStep
          errorCount={errorCount}
          rowCount={rowCount}
          errors={errors}
          onRepick={() => void pickFile().then(() => setStep('pick'))}
          onBack={() => setStep('pick')}
        />
      ) : null}

      {step === 'preview' || step === 'committing' ? (
        <PreviewStep
          validated={validated!}
          sections={sections}
          currencySymbol={currencySymbol}
          amountFormat={amountFormat}
          committing={step === 'committing'}
          onConfirm={() => void runCommit()}
          onCancel={resetToPick}
        />
      ) : null}

      {step === 'success' && commitResult ? (
        <SuccessStep
          result={commitResult}
          onDone={() => router.back()}
        />
      ) : null}

      {noticeDialog}
    </Screen>
  );
}

function StepChrome({
  active,
  label,
}: {
  active: number;
  label: string;
}) {
  return (
    <View>
      <View style={styles.steps}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[
              styles.stepDot,
              i < active && styles.stepDotDone,
              i === active && styles.stepDotOn,
            ]}
          />
        ))}
      </View>
      <Text style={styles.stepLabel}>{label}</Text>
    </View>
  );
}

function PickStep({
  file,
  validating,
  onPick,
  onClear,
  onValidate,
  onCancel,
}: {
  file: PickedFile | null;
  validating: boolean;
  onPick: () => void;
  onClear: () => void;
  onValidate: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        <StepChrome active={0} label="Step 1 of 3 · Pick file" />

        {!file ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Choose Excel file"
            onPress={onPick}
            disabled={validating}
            style={({ pressed }) => [
              styles.dropZone,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.bigIco}>📑</Text>
            <Text style={styles.dzTitle}>Choose Excel file</Text>
            <Text style={styles.dzSub}>
              .xlsx · Transactions sheet only{'\n'}Up to 1,000 rows · other sheets
              ignored
            </Text>
          </AppPressable>
        ) : (
          <View style={styles.fileChip}>
            <Text style={styles.fileIco}>📗</Text>
            <View style={styles.fileBody}>
              <Text style={styles.fileName} numberOfLines={1}>
                {file.name}
              </Text>
              <Text style={styles.fileMeta}>
                {file.size != null
                  ? `${Math.max(1, Math.round(file.size / 1024))} KB · ready`
                  : 'Ready to validate'}
              </Text>
            </View>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Clear file"
              onPress={onClear}
              disabled={validating}
              style={styles.fileX}
            >
              <Ionicons name="close" size={16} color={colors.textMuted} />
            </AppPressable>
          </View>
        )}

        {validating ? (
          <View style={styles.validateBox}>
            <ActivityIndicator size="large" color={colors.primaryBright} />
            <Text style={styles.vTitle}>Validating all rows…</Text>
            <Text style={styles.vSub}>
              Zod + domain rules. No rows are written until validation and your
              confirm both pass.
            </Text>
          </View>
        ) : null}

        <View style={styles.ruleList}>
          <Text style={styles.rlTitle}>Before you import</Text>
          <RuleItem text="Only the Transactions sheet is read (master sheets ignored)" />
          <RuleItem text="Account, category, payee names must already exist in the app" />
          <RuleItem text="Subcategory must belong to that row’s category" />
          <RuleItem text="Dates: YYYY-MM-DD or Excel date cells (not “01/08/26” text)" />
          <RuleItem text="One bad row fails the whole file — fix and re-import" />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label="Validate file"
          variant="primary"
          disabled={!file || validating}
          loading={validating}
          onPress={onValidate}
        />
        <Button
          label="Cancel"
          variant="secondary"
          disabled={validating}
          onPress={onCancel}
        />
      </View>
    </View>
  );
}

function RuleItem({ text }: { text: string }) {
  return (
    <View style={styles.ruleItem}>
      <Text style={styles.ruleCheck}>✓</Text>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

function ErrorsStep({
  errorCount,
  rowCount,
  errors,
  onRepick,
  onBack,
}: {
  errorCount: number;
  rowCount: number;
  errors: ImportRowError[];
  onRepick: () => void;
  onBack: () => void;
}) {
  const examples = errors.slice(0, ERROR_EXAMPLES);
  const more = errorCount - examples.length;

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        <StepChrome active={1} label="Step 2 of 3 · Validation failed" />

        <View style={styles.errorHero}>
          <Text style={styles.errorHeroTitle}>Nothing was imported</Text>
          <Text style={styles.errorHeroSub}>
            All-or-nothing: fix the file, then pick it again. No partial write,
            no half ledger.
          </Text>
          <View style={styles.errorCountPill}>
            <Text style={styles.errorCountText}>
              ⚠ {errorCount} error{errorCount === 1 ? '' : 's'}
              {rowCount > 0 ? ` in ${rowCount} rows` : ''}
            </Text>
          </View>
        </View>

        {examples.map((err, i) => (
          <View key={`${err.excelRow}-${err.column}-${i}`} style={styles.errorCard}>
            <View style={styles.ecRow}>
              <Text style={styles.ecLabel}>Excel row</Text>
              <Text style={styles.ecVal}>{err.excelRow}</Text>
            </View>
            <View style={styles.ecRow}>
              <Text style={styles.ecLabel}>Column</Text>
              <View style={styles.colPill}>
                <Text style={styles.colPillText}>{err.column}</Text>
              </View>
            </View>
            <Text style={styles.ecMsg}>{err.message}</Text>
          </View>
        ))}

        {more > 0 ? (
          <Text style={styles.errorMore}>
            + {more} more error{more === 1 ? '' : 's'} not shown
          </Text>
        ) : null}

        <View style={styles.blockNote}>
          <Text style={styles.blockNoteText}>
            <Text style={styles.blockNoteStrong}>Entire file blocked. </Text>
            Fix the sheet (or re-download Template), then pick the file again.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button label="Pick fixed file" variant="primary" onPress={onRepick} />
        <Button label="Back" variant="secondary" onPress={onBack} />
      </View>
    </View>
  );
}

function PreviewStep({
  validated,
  sections,
  currencySymbol,
  amountFormat,
  committing,
  onConfirm,
  onCancel,
}: {
  validated: ValidateImportOk;
  sections: ReturnType<typeof buildDaySections<ValidatedImportRow & { id: string; deltaMinor: number }>>;
  currencySymbol: string;
  amountFormat: AmountDisplayFormat;
  committing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const counts = validated.counts;
  const dateLabel =
    validated.dateRange != null
      ? `${validated.dateRange.min} → ${validated.dateRange.max}`
      : '—';

  const ListHeader = (
    <View style={styles.previewHeader}>
      <StepChrome active={1} label="Step 2 of 3 · Preview" />
      <View style={styles.previewHero}>
        <Text style={styles.previewHeroTitle}>Ready to import</Text>
        <Text style={styles.previewHeroSub}>
          Review every row below. Nothing is written until you confirm.
        </Text>
      </View>
      <CountGrid counts={counts} />
      <View style={styles.summaryBox}>
        <SumRow k="File" v={validated.fileName} />
        <SumRow k="Date range" v={dateLabel} mono />
        <SumRow k="New ids on save" v="T-###### assigned on insert" mono />
        <SumRow k="Source status" v="Excel Import" accent />
        <SumRow k="Reconciled" v="Not set on import" />
        <SumRow k="Balances" v="Recalculated after insert" />
      </View>
      <View style={styles.previewListLabel}>
        <Text style={styles.previewListLabelText}>All rows</Text>
        <Text style={styles.previewListLabelCount}>
          {counts.total} transaction{counts.total === 1 ? '' : 's'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.flex}>
      <LedgerDaySectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountFormat}
        dayTotalsDensity="typeCounts"
        bleedHorizontal
        ListHeaderComponent={ListHeader}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TransactionLedgerCard
            line={{
              type: item.type,
              categoryName: item.categoryName,
              subcategoryName: item.subcategoryName,
              payeeName: item.payeeName,
              paymentModeName: item.paymentModeName,
              cashbackPercentBp: item.cashbackPercentBp,
              remarks: item.remarks,
              categoryIcon: item.categoryIcon,
              subcategoryIcon: item.subcategoryIcon,
              status: 'excel_import',
            }}
            amountMinor={item.amountMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountFormat}
            onPress={() => {}}
            accountLabel={item.accountLabel}
            accountIcon={item.accountIcon}
            accountType={item.accountType}
            accountToLabel={item.accountToLabel}
            accountToIcon={item.accountToIcon}
            accountToType={item.accountToType}
            showRunningBalance={false}
          />
        )}
      />

      <View style={styles.footer}>
        <Button
          label={committing ? 'Importing…' : 'Confirm import'}
          variant="success"
          loading={committing}
          disabled={committing}
          onPress={onConfirm}
        />
        <Button
          label="Cancel"
          variant="secondary"
          disabled={committing}
          onPress={onCancel}
        />
      </View>
    </View>
  );
}

function SuccessStep({
  result,
  onDone,
}: {
  result: CommitImportResult;
  onDone: () => void;
}) {
  const idRange =
    result.firstDisplayId === result.lastDisplayId
      ? result.firstDisplayId
      : `${result.firstDisplayId} → ${result.lastDisplayId}`;

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.successPad}>
        <View style={styles.successRing}>
          <Text style={styles.successCheck}>✓</Text>
        </View>
        <Text style={styles.successTitle}>Import complete</Text>
        <Text style={styles.successSub}>
          {result.insertedCount} transaction
          {result.insertedCount === 1 ? '' : 's'} saved with source status Excel
          Import.
        </Text>
        <View style={styles.successStats}>
          <SuccessRow k="Rows inserted" v={String(result.insertedCount)} />
          <SuccessRow k="Display ids" v={idRange} mono />
          <SuccessRow k="Source status" v="Excel Import" accent />
          <SuccessRow
            k="Breakdown"
            v={`E ${result.counts.expense} · I ${result.counts.income} · T ${result.counts.transfer}`}
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Done" variant="primary" onPress={onDone} />
      </View>
    </View>
  );
}

function CountGrid({ counts }: { counts: ImportTypeCounts }) {
  return (
    <View style={styles.countGrid}>
      <View style={styles.countCell}>
        <Text style={[styles.countN, styles.nExp]}>{counts.expense}</Text>
        <Text style={styles.countL}>Expense</Text>
      </View>
      <View style={styles.countCell}>
        <Text style={[styles.countN, styles.nInc]}>{counts.income}</Text>
        <Text style={styles.countL}>Income</Text>
      </View>
      <View style={styles.countCell}>
        <Text style={[styles.countN, styles.nXfer]}>{counts.transfer}</Text>
        <Text style={styles.countL}>Transfer</Text>
      </View>
    </View>
  );
}

function SumRow({
  k,
  v,
  mono,
  accent,
}: {
  k: string;
  v: string;
  mono?: boolean;
  accent?: boolean;
}) {
  return (
    <View style={styles.sumRow}>
      <Text style={styles.sumK}>{k}</Text>
      <Text
        style={[
          styles.sumV,
          mono && styles.sumMono,
          accent && styles.sumAccent,
        ]}
        numberOfLines={2}
      >
        {v}
      </Text>
    </View>
  );
}

function SuccessRow({
  k,
  v,
  mono,
  accent,
}: {
  k: string;
  v: string;
  mono?: boolean;
  accent?: boolean;
}) {
  return (
    <View style={styles.ssRow}>
      <Text style={styles.ssK}>{k}</Text>
      <Text
        style={[
          styles.ssV,
          mono && styles.sumMono,
          accent && styles.sumAccent,
        ]}
      >
        {v}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollPad: {
    paddingBottom: space[24],
  },
  listContent: {
    paddingBottom: space[24],
  },
  previewHeader: {
    paddingBottom: space[4],
  },
  steps: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[10],
  },
  stepDot: {
    flex: 1,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  stepDotOn: {
    backgroundColor: colors.primaryBright,
  },
  stepDotDone: {
    backgroundColor: 'rgba(61,130,255,0.45)',
  },
  stepLabel: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[10],
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  dropZone: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[16],
    paddingVertical: 28,
    paddingHorizontal: 18,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(61,130,255,0.45)',
    backgroundColor: 'rgba(28,108,255,0.08)',
    alignItems: 'center',
  },
  pressed: { opacity: 0.9 },
  bigIco: {
    fontSize: 40,
    marginBottom: 10,
    textAlign: 'center',
    width: '100%',
  },
  dzTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    textAlign: 'center',
    width: '100%',
  },
  dzSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
    width: '100%',
  },
  fileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[16],
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(28,108,255,0.35)',
    backgroundColor: colors.primarySoft,
  },
  fileIco: { fontSize: 28 },
  fileBody: { flex: 1, minWidth: 0 },
  fileName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  fileMeta: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  fileX: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  validateBox: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[16],
    padding: space[20],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  vTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    marginTop: space[14],
  },
  vSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },
  ruleList: {
    marginHorizontal: layout.screenHorizontalPadding,
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  rlTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: space[10],
  },
  ruleItem: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 6,
  },
  ruleCheck: {
    color: colors.moneyPositive,
    fontFamily: fonts.bold,
  },
  ruleText: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    lineHeight: 18,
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
  errorHero: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[14],
    padding: space[16],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(255,122,138,0.4)',
    backgroundColor: colors.dangerSoft,
  },
  errorHeroTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.moneyNegative,
  },
  errorHeroSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginTop: 6,
    lineHeight: 18,
  },
  errorCountPill: {
    alignSelf: 'flex-start',
    marginTop: space[12],
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,122,138,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,122,138,0.4)',
  },
  errorCountText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
  errorCard: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[10],
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  ecRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ecLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  ecVal: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  colPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(160,120,30,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(200,160,50,0.4)',
  },
  colPillText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.btnWarningLabel,
  },
  ecMsg: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    lineHeight: 20,
    marginTop: 4,
  },
  errorMore: {
    marginHorizontal: layout.screenHorizontalPadding,
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  blockNote: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginTop: space[16],
    padding: space[12],
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  blockNoteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    lineHeight: 18,
  },
  blockNoteStrong: {
    color: colors.textPrimary,
    fontFamily: fonts.bold,
  },
  previewHero: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[12],
    padding: space[14],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(61,222,122,0.35)',
    backgroundColor: colors.successSoft,
  },
  previewHeroTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.moneyPositive,
  },
  previewHeroSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginTop: 5,
    lineHeight: 18,
  },
  countGrid: {
    flexDirection: 'row',
    gap: space[8],
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[12],
  },
  countCell: {
    flex: 1,
    paddingVertical: space[10],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: 'rgba(15,42,82,0.6)',
    alignItems: 'center',
  },
  countN: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.textPrimary,
  },
  countL: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginTop: 3,
  },
  nExp: { color: colors.moneyNegative },
  nInc: { color: colors.moneyPositive },
  nXfer: { color: colors.primaryBright },
  summaryBox: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[14],
    paddingHorizontal: space[14],
    paddingVertical: space[4],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
    gap: space[8],
  },
  sumK: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  sumV: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  sumMono: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
  },
  sumAccent: {
    color: colors.primaryBright,
  },
  previewListLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingBottom: space[8],
  },
  previewListLabelText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  previewListLabelCount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  successPad: {
    alignItems: 'center',
    paddingTop: 40,
    paddingHorizontal: space[24],
    paddingBottom: space[24],
  },
  successRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successSoft,
    borderWidth: 2,
    borderColor: 'rgba(61,222,122,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  successCheck: {
    fontSize: 36,
    color: colors.moneyPositive,
  },
  successTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  successSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 280,
  },
  successStats: {
    width: '100%',
    marginTop: 28,
    padding: space[16],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  ssRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
    gap: space[8],
  },
  ssK: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  ssV: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
});
