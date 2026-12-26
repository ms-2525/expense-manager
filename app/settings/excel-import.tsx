/**
 * Excel import wizard — pick → validate → errors | preview → confirm → success.
 * Business rules live in importExport/excel; this screen only wires picker + UI.
 */

import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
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
  type ImportTypeCounts,
  type ValidateImportOk,
  type ValidatedImportRow,
} from '@/importExport/excel';
import { openAppDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  EXCEL_ADD_ONLY_PICK_RULE,
  EXCEL_ADD_ONLY_PREVIEW_SUB,
} from '@/ui/excel/excelAddOnlyCopy';
import { excelImportOutcome } from '@/ui/excel/excelImportOutcome';
import { excelWorkbookOpenErrorMessage } from '@/ui/excel/excelPickerCopy';
import { Button } from '@/ui/components/Button';
import {
  createExclusiveActionLock,
  runExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import { buildDaySections } from '@/ui/components/ledgerDaySections';
import { LedgerDaySectionList } from '@/ui/components/LedgerDaySectionList';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { OutcomeFailedStep } from '@/ui/components/OutcomeFailedStep';
import { Screen } from '@/ui/components/Screen';
import { TransactionLedgerCard } from '@/ui/components/TransactionLedgerCard';
import { SwapFadeView } from '@/ui/motion';
import {
  ExcelImportErrorsStep,
  ExcelImportPickStep,
  ExcelImportStepChrome,
  excelImportWizardStyles,
  pickExcelDocument,
  useExcelImportWizardFileState,
} from '@/ui/excel/excelImportWizardShared';
import { useOutcomeHeaderWash } from '@/ui/components/useOutcomeHeaderWash';
import {
  outcomeTitleColor,
  outcomeWash,
} from '@/ui/presentation/outcomePaint';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function ExcelImportScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();

  const {
    step,
    setStep,
    file,
    setFile,
    errors,
    setErrors,
    errorCount,
    setErrorCount,
    resetToPick,
    clearFileKeepStep,
  } = useExcelImportWizardFileState();

  const [rowCount, setRowCount] = useState(0);
  const [validated, setValidated] = useState<ValidateImportOk | null>(null);
  const [commitResult, setCommitResult] = useState<CommitImportResult | null>(
    null,
  );
  const [failMessage, setFailMessage] = useState<string | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [amountFormat, setAmountFormat] = useState<AmountDisplayFormat>(
    DEFAULT_AMOUNT_DISPLAY_FORMAT,
  );
  const [dateFormat, setDateFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const commitLockRef = useRef(createExclusiveActionLock());

  const resetAll = useCallback(() => {
    resetToPick();
    setValidated(null);
    setCommitResult(null);
    setFailMessage(null);
    setRowCount(0);
  }, [resetToPick]);

  const outcome = excelImportOutcome(step);
  useOutcomeHeaderWash(outcome);

  const pickFile = useCallback(async () => {
    try {
      const picked = await pickExcelDocument();
      if (!picked) return;
      setFile(picked);
      setErrors([]);
      setValidated(null);
      setStep('pick');
    } catch (e) {
      showError('Could not open file', e, 'Document picker failed.');
    }
  }, [setFile, setErrors, setStep, showError]);

  const runValidate = useCallback(async () => {
    if (!file || !userId) return;
    setStep('validating');
    try {
      const db = await openAppDatabase();
      const [profile, workbook, context] = await Promise.all([
        getUserProfile(db, userId),
        loadWorkbookFromUri(file.uri).catch(() => {
          throw new Error(excelWorkbookOpenErrorMessage(file.name));
        }),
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
        excelWorkbookOpenErrorMessage(file.name),
      );
    }
  }, [file, userId, showError, setStep, setErrors, setErrorCount]);

  const runCommit = useCallback(async () => {
    await runExclusiveAction(commitLockRef.current, async () => {
      if (!validated || !userId) return;
      setStep('committing');
      try {
        const db = await openAppDatabase();
        const result = await commitImport(db, userId, validated.rows);
        setCommitResult(result);
        setStep('success');
      } catch (e) {
        setFailMessage(
          e instanceof Error
            ? e.message
            : 'Nothing was saved. Please try again.',
        );
        setStep('failed');
      }
    });
  }, [validated, userId, setStep]);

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
    <Screen
      edges={['bottom', 'left', 'right']}
      canvasTint={outcome ? outcomeWash(outcome) : undefined}
    >
      <SwapFadeView swapKey={step} style={{ flex: 1 }}>
        {step === 'pick' || step === 'validating' ? (
          <ExcelImportPickStep
            file={file}
            validating={step === 'validating'}
            dropZoneIcon="📑"
            dropZoneSubtitle={
              '.xlsx · Transactions sheet only\nUp to 1,000 rows · other sheets ignored'
            }
            validatingTitle="Validating all rows…"
            validatingSubtitle="Zod + domain rules. No rows are written until validation and your confirm both pass."
            rules={[
              'Only the Transactions sheet is read (master sheets ignored)',
              'Account, category, payee names must already exist in the app (payee matches by Name only)',
              'Subcategory must belong to that row’s category',
              'Required headers: Date + Type; optional / unused columns may be blank or omitted',
              'Dates: YYYY-MM-DD or Excel date cells (not “01/08/26” text)',
              'Amounts may include ₹ or $ (and spaces); still up to 2 decimals',
              'Cashback %: blank = none; 0 or 0% = explicit 0%; Excel 5% cell = 5%; transfers cannot set %',
              'Archived accounts cannot receive imported transactions (whole file refused)',
              'A single Linked Transaction Id can be a live T-id or a Transaction Id in this file; Linked Parent Id (export) sets the parent; self-links refused',
              EXCEL_ADD_ONLY_PICK_RULE,
              'One bad row fails the whole file — fix and re-import',
            ]}
            spinnerColor={colors.primaryInk}
            onPick={() => void pickFile()}
            onClear={() => {
              clearFileKeepStep();
              setValidated(null);
            }}
            onValidate={() => void runValidate()}
            onCancel={() => router.back()}
          />
        ) : null}

        {step === 'errors' ? (
          <ExcelImportErrorsStep
            errorCount={errorCount}
            errorCountDetail={
              rowCount > 0
                ? ` in ${rowCount} ${rowCount === 1 ? 'row' : 'rows'}`
                : undefined
            }
            errors={errors}
            heroSubtitle="All-or-nothing: fix the file, then pick it again. No partial write, no half ledger."
            showBlockNote
            blockNote={
              <Text style={excelImportWizardStyles.blockNoteText}>
                <Text style={excelImportWizardStyles.blockNoteStrong}>
                  Entire file blocked.{' '}
                </Text>
                Fix the sheet (or re-download Template), then pick the file again.
              </Text>
            }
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
            onConfirm={runCommit}
            onCancel={resetAll}
          />
        ) : null}

        {step === 'failed' ? (
          <OutcomeFailedStep
            title="Import failed"
            message="Nothing was saved. Please try again."
            detail={failMessage}
            onTryAgain={() => {
              setFailMessage(null);
              setStep(validated ? 'preview' : 'pick');
            }}
          />
        ) : null}

        {step === 'success' && commitResult ? (
          <SuccessStep
            result={commitResult}
            onDone={() => router.back()}
          />
        ) : null}
      </SwapFadeView>

      {noticeDialog}
    </Screen>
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
      <ExcelImportStepChrome active={1} label="Step 2 of 3 · Preview" />
      <View style={styles.previewHero}>
        <Text style={styles.previewHeroTitle}>Ready to import</Text>
        <Text style={styles.previewHeroSub}>
          {EXCEL_ADD_ONLY_PREVIEW_SUB} Nothing is written until you confirm.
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
    <View style={excelImportWizardStyles.flex}>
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

      <View style={excelImportWizardStyles.footer}>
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
    <View style={excelImportWizardStyles.flex}>
      <ScrollView
        contentContainerStyle={styles.successPad}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <View style={styles.successRing}>
          <Text style={styles.successCheck}>✓</Text>
        </View>
        <Text
          style={[
            styles.successTitle,
            { color: outcomeTitleColor('success') },
          ]}
        >
          Import complete
        </Text>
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
      <View style={excelImportWizardStyles.footer}>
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
  listContent: {
    paddingBottom: layout.screenBottomPadding,
  },
  previewHeader: {
    paddingBottom: space[4],
  },
  previewHero: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[12],
    padding: space[14],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.successA35,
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
    backgroundColor: colors.surfaceHighlightVeil60,
    alignItems: 'center',
  },
  countN: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
    color: colors.textPrimary,
  },
  countL: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginTop: 3,
  },
  nExp: { color: colors.moneyNegative },
  nInc: { color: colors.moneyPositive },
  nXfer: { color: colors.primaryInk },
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
    paddingVertical: space[8],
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
    color: colors.primaryInk,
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
    paddingTop: space[40],
    paddingHorizontal: space[24],
    paddingBottom: layout.screenBottomPadding,
  },
  successRing: {
    width: 72,
    height: 72,
    borderRadius: radii.pill,
    backgroundColor: colors.successSoft,
    borderWidth: 2,
    borderColor: colors.successA45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[16],
  },
  successCheck: {
    fontSize: fontSize['5xl'],
    color: colors.moneyPositive,
  },
  successTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize['3xl'],
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  successSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textMuted,
    marginTop: space[8],
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 280,
  },
  successStats: {
    width: '100%',
    marginTop: space[32],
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
