/**
 * Excel Import masters wizard — pick → validate → errors | preview counts → confirm → success.
 * Rules live in importExport/excel; this screen only wires picker + UI (ticket 17).
 */

import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  commitMastersImport,
  loadMastersImportContext,
  loadWorkbookFromUri,
  rawMasterSheetsFromWorkbook,
  validateMastersImport,
  type CommitMastersImportResult,
  type ImportRowError,
  type ValidateMastersImportOk,
} from '@/importExport/excel';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppPressable } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { Screen } from '@/ui/components/Screen';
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

export default function ExcelImportMastersScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();

  const [step, setStep] = useState<Step>('pick');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<ImportRowError[]>([]);
  const [errorCount, setErrorCount] = useState(0);
  const [validated, setValidated] = useState<ValidateMastersImportOk | null>(
    null,
  );
  const [commitResult, setCommitResult] =
    useState<CommitMastersImportResult | null>(null);

  const resetToPick = useCallback(() => {
    setStep('pick');
    setFile(null);
    setErrors([]);
    setErrorCount(0);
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
      const workbook = await loadWorkbookFromUri(file.uri);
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
        'Could not read or validate the Excel file.',
      );
    }
  }, [file, userId, showError]);

  const runCommit = useCallback(async () => {
    if (!validated || !userId) return;
    setStep('committing');
    try {
      const db = await openAppDatabase();
      const result = await commitMastersImport(db, userId, validated.toCreate);
      setCommitResult(result);
      setStep('success');
    } catch (e) {
      setStep('preview');
      showError('Import failed', e, 'Nothing was saved. Please try again.');
    }
  }, [validated, userId, showError]);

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
          errors={errors}
          onRepick={() => void pickFile().then(() => setStep('pick'))}
          onBack={() => setStep('pick')}
        />
      ) : null}

      {step === 'preview' || step === 'committing' ? (
        <PreviewStep
          validated={validated!}
          committing={step === 'committing'}
          onConfirm={() => void runCommit()}
          onCancel={resetToPick}
        />
      ) : null}

      {step === 'success' && commitResult ? (
        <SuccessStep result={commitResult} onDone={() => router.back()} />
      ) : null}

      {noticeDialog}
    </Screen>
  );
}

function StepChrome({ active, label }: { active: number; label: string }) {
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
            <Text style={styles.bigIco}>📋</Text>
            <Text style={styles.dzTitle}>Choose Excel file</Text>
            <Text style={styles.dzSub}>
              .xlsx · master sheets only{'\n'}Transactions sheet is ignored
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
            <ActivityIndicator size="large" color={colors.btnWarningLabel} />
            <Text style={styles.vTitle}>Validating master sheets…</Text>
            <Text style={styles.vSub}>
              Create-missing only. No lists are written until validation and your
              confirm both pass.
            </Text>
          </View>
        ) : null}

        <View style={styles.ruleList}>
          <Text style={styles.rlTitle}>Before you import</Text>
          <RuleItem text="Only Categories, Subcategories, Payment Modes, Tags, Payees, Cashback Rates" />
          <RuleItem text="Create-missing: existing names (incl. Others) are skipped" />
          <RuleItem text="Icon is its own column — never inside Name" />
          <RuleItem text="Account-wise types with data rows fail the whole import" />
          <RuleItem text="Max 100 data rows per master sheet" />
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
  errors,
  onRepick,
  onBack,
}: {
  errorCount: number;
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
            All-or-nothing for masters: fix the file, then pick it again. No
            partial list updates.
          </Text>
          <View style={styles.errorCountPill}>
            <Text style={styles.errorCountText}>
              ⚠ {errorCount} error{errorCount === 1 ? '' : 's'}
            </Text>
          </View>
        </View>

        {examples.map((err, i) => (
          <View
            key={`${err.excelRow}-${err.column}-${i}`}
            style={styles.errorCard}
          >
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
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        <StepChrome active={1} label="Step 2 of 3 · Preview" />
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
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.successPad}>
        <View style={styles.successRing}>
          <Text style={styles.successCheck}>✓</Text>
        </View>
        <Text style={styles.successTitle}>Masters imported</Text>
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
      <View style={styles.footer}>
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
  flex: { flex: 1 },
  scrollPad: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
    paddingBottom: space[24],
  },
  steps: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: space[8],
  },
  stepDot: {
    flex: 1,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  stepDotDone: { backgroundColor: 'rgba(200,160,50,0.45)' },
  stepDotOn: { backgroundColor: colors.btnWarningLabel },
  stepLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: space[14],
  },
  dropZone: {
    paddingVertical: space[24],
    paddingHorizontal: space[16],
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(200,160,50,0.5)',
    backgroundColor: colors.btnWarningBg,
    alignItems: 'center',
    marginBottom: space[16],
  },
  pressed: { opacity: 0.88 },
  bigIco: { fontSize: 40, marginBottom: space[10] },
  dzTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  dzSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: space[6],
    lineHeight: 18,
  },
  fileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(200,160,50,0.4)',
    backgroundColor: colors.btnWarningBg,
    marginBottom: space[16],
  },
  fileIco: { fontSize: 28 },
  fileBody: { flex: 1, minWidth: 0 },
  fileName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  fileMeta: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  fileX: { padding: space[4] },
  validateBox: {
    alignItems: 'center',
    padding: space[20],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: 'rgba(0,0,0,0.15)',
    marginBottom: space[16],
    gap: space[10],
  },
  vTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  vSub: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  ruleList: {
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  rlTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: space[10],
  },
  ruleItem: {
    flexDirection: 'row',
    gap: space[10],
    paddingVertical: 6,
  },
  ruleCheck: {
    fontFamily: fonts.bold,
    color: colors.moneyPositive,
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
    paddingBottom: space[8],
    gap: space[8],
    borderTopWidth: 1,
    borderTopColor: colors.stroke,
  },
  errorHero: {
    padding: space[16],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(255,122,138,0.4)',
    backgroundColor: colors.dangerSoft,
    marginBottom: space[14],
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
    marginTop: space[6],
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
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    marginBottom: space[10],
  },
  ecRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space[8],
  },
  ecLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  ecVal: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  colPill: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.btnWarningBg,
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
    fontSize: fontSize.md,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  errorMore: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: space[4],
  },
  previewHero: {
    padding: space[14],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: 'rgba(200,160,50,0.4)',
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
    backgroundColor: 'rgba(15,42,82,0.6)',
    alignItems: 'center',
  },
  countN: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.btnWarningLabel,
    letterSpacing: -0.3,
  },
  countL: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 3,
  },
  summaryBox: {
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
    gap: 8,
    paddingVertical: 7,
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
    paddingBottom: space[24],
    alignItems: 'stretch',
  },
  successRing: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.btnWarningBg,
    borderWidth: 1,
    borderColor: 'rgba(200,160,50,0.4)',
    marginBottom: space[16],
  },
  successCheck: {
    fontSize: 32,
    color: colors.btnWarningLabel,
    fontFamily: fonts.bold,
  },
  successTitle: {
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 20,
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
