/**
 * Excel Import masters wizard — pick → validate → errors | preview counts → confirm → success.
 * Rules live in importExport/excel; this screen only wires picker + UI (ticket 17).
 */

import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  MAX_IMPORT_DATA_ROWS,
  MAX_MASTER_SHEET_ROWS,
  commitMastersImport,
  loadMastersImportContext,
  loadWorkbookFromUri,
  rawMasterSheetsFromWorkbook,
  validateMastersImport,
  type CommitMastersImportResult,
  type ValidateMastersImportOk,
} from '@/importExport/excel';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import {
  createExclusiveActionLock,
  runExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { OutcomeFailedStep } from '@/ui/components/OutcomeFailedStep';
import { Screen } from '@/ui/components/Screen';
import { SwapFadeView } from '@/ui/motion';
import {
  ExcelImportErrorsStep,
  ExcelImportPickStep,
  ExcelImportStepChrome,
  excelImportWizardStyles,
  pickExcelDocument,
  useExcelImportWizardFileState,
} from '@/ui/excel/excelImportWizardShared';
import { excelImportOutcome } from '@/ui/excel/excelImportOutcome';
import { excelWorkbookOpenErrorMessage } from '@/ui/excel/excelPickerCopy';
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

export default function ExcelImportMastersScreen() {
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

  const [validated, setValidated] = useState<ValidateMastersImportOk | null>(
    null,
  );
  const [commitResult, setCommitResult] =
    useState<CommitMastersImportResult | null>(null);
  const [failMessage, setFailMessage] = useState<string | null>(null);
  const commitLockRef = useRef(createExclusiveActionLock());

  const resetAll = useCallback(() => {
    resetToPick();
    setValidated(null);
    setCommitResult(null);
    setFailMessage(null);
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
      const workbook = await loadWorkbookFromUri(file.uri).catch(() => {
        throw new Error(excelWorkbookOpenErrorMessage(file.name));
      });
      const sheets = rawMasterSheetsFromWorkbook(workbook);
      const context = await loadMastersImportContext(db, userId, file.name);
      const result = validateMastersImport(sheets, context);
      if (!result.ok) {
        setErrors(result.errors);
        setErrorCount(result.errorCount);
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
        const result = await commitMastersImport(db, userId, validated.toCreate);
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
            dropZoneIcon="📋"
            dropZoneSubtitle={
              '.xlsx · master sheets only\nTransactions sheet is ignored'
            }
            validatingTitle="Validating master sheets…"
            validatingSubtitle="Create-missing only. No lists are written until validation and your confirm both pass."
            rules={[
              'Only Categories, Subcategories, Payment Modes, Tags, Payees, Cashback Rates',
              'Create-missing: existing names (incl. Others) are skipped',
              'Icon is its own column — never inside Name',
              'Payees may include Aliases (comma-separated, 3–80 chars); stored on create only',
              'Tags cannot contain comma or semicolon; Cashback Percent must be > 0',
              'Account-wise types with data rows fail the whole import',
              `Max ${MAX_MASTER_SHEET_ROWS} data rows per master sheet`,
            ]}
            spinnerColor={colors.btnWarningLabel}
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
            errors={errors}
            heroSubtitle="All-or-nothing for masters: fix the file, then pick it again. No partial list updates."
            onRepick={() => void pickFile().then(() => setStep('pick'))}
            onBack={() => setStep('pick')}
          />
        ) : null}

        {step === 'preview' || step === 'committing' ? (
          <PreviewStep
            validated={validated!}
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
          <SuccessStep result={commitResult} onDone={() => router.back()} />
        ) : null}
      </SwapFadeView>

      {noticeDialog}
    </Screen>
  );
}

function PreviewStep({
  validated,
  committing,
  onConfirm,
  onCancel,
}: {
  validated: ValidateMastersImportOk;
  committing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const c = validated.counts;
  const total =
    c.categories +
    c.subcategories +
    c.paymentModes +
    c.tags +
    c.payees +
    c.cashbackRates;

  return (
    <View style={excelImportWizardStyles.flex}>
      <ScrollView
        contentContainerStyle={excelImportWizardStyles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        <ExcelImportStepChrome active={1} label="Step 2 of 3 · Preview" />
        <View style={styles.previewHero}>
          <Text style={styles.previewHeroTitle}>Ready to create masters</Text>
          <Text style={styles.previewHeroSub}>
            Counts only — existing names will stay unchanged. Nothing is written
            until you confirm.
          </Text>
        </View>

        <View style={styles.countGrid}>
          <CountCell n={c.categories} label="Categories" />
          <CountCell n={c.subcategories} label="Subcats" />
          <CountCell n={c.paymentModes} label="Modes" />
          <CountCell n={c.tags} label="Tags" />
          <CountCell n={c.payees} label="Payees" />
          <CountCell n={c.cashbackRates} label="Cashback" />
        </View>

        <View style={styles.summaryBox}>
          <SumRow k="File" v={validated.fileName} />
          <SumRow k="Will create" v={`${total} new master${total === 1 ? '' : 's'}`} />
          <SumRow
            k="Skipped existing"
            v={String(c.skippedExisting)}
            mono
          />
          <SumRow
            k="Duplicates collapsed"
            v={String(c.duplicatesCollapsed)}
            mono
          />
          <SumRow k="Scope" v="Global only · Icon on create" accent />
        </View>
      </ScrollView>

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

function CountCell({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.countCell}>
      <Text style={styles.countN}>{n}</Text>
      <Text style={styles.countL}>{label}</Text>
    </View>
  );
}

function SuccessStep({
  result,
  onDone,
}: {
  result: CommitMastersImportResult;
  onDone: () => void;
}) {
  const c = result.created;
  const total =
    c.categories +
    c.subcategories +
    c.paymentModes +
    c.tags +
    c.payees +
    c.cashbackRates;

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
          Masters imported
        </Text>
        <Text style={styles.successSub}>
          {total} new master{total === 1 ? '' : 's'} created. Existing names were
          left unchanged.
        </Text>
        <View style={styles.successStats}>
          <SumRow k="Categories" v={String(c.categories)} />
          <SumRow k="Subcategories" v={String(c.subcategories)} />
          <SumRow k="Payment modes" v={String(c.paymentModes)} />
          <SumRow k="Tags" v={String(c.tags)} />
          <SumRow k="Payees" v={String(c.payees)} />
          <SumRow k="Cashback rates" v={String(c.cashbackRates)} />
        </View>
      </ScrollView>
      <View style={excelImportWizardStyles.footer}>
        <Button label="Done" variant="primary" onPress={onDone} />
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

const styles = StyleSheet.create({
  previewHero: {
    marginHorizontal: layout.screenHorizontalPadding,
    padding: space[14],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.goldA40,
    backgroundColor: colors.btnWarningBg,
    marginBottom: space[12],
  },
  previewHeroTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.btnWarningLabel,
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
    flexWrap: 'wrap',
    gap: 8,
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[12],
  },
  countCell: {
    width: '31%',
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: colors.surfaceHighlightVeil60,
    alignItems: 'center',
  },
  countN: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
    color: colors.btnWarningLabel,
    letterSpacing: -0.3,
  },
  countL: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 3,
  },
  summaryBox: {
    marginHorizontal: layout.screenHorizontalPadding,
    paddingVertical: space[4],
    paddingHorizontal: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space[8],
    paddingVertical: space[8],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  sumK: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  sumV: {
    flexShrink: 1,
    textAlign: 'right',
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  sumMono: {
    fontFamily: fonts.semibold,
  },
  sumAccent: {
    color: colors.btnWarningLabel,
  },
  successPad: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[24],
    paddingBottom: layout.screenBottomPadding,
    alignItems: 'stretch',
  },
  successRing: {
    width: 64,
    height: 64,
    borderRadius: radii.card,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.btnWarningBg,
    borderWidth: 1,
    borderColor: colors.goldA40,
    marginBottom: space[16],
  },
  successCheck: {
    fontSize: fontSize['5xl'],
    color: colors.btnWarningLabel,
    fontFamily: fonts.bold,
  },
  successTitle: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  successSub: {
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: space[8],
    marginBottom: space[20],
    lineHeight: 18,
  },
  successStats: {
    paddingHorizontal: space[14],
    paddingVertical: space[4],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
});
