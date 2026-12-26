/**
 * Shared Excel import wizard chrome (transactions + masters).
 * Screens keep validate/commit/preview/success; this owns pick/errors shell.
 */

import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useCallback, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { ImportRowError } from '@/importExport/excel';
import { AppPressable } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import { type ExcelImportWizardStep } from '@/ui/excel/excelImportOutcome';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

export type { ExcelImportWizardStep } from '@/ui/excel/excelImportOutcome';

export type ExcelPickedFile = {
  uri: string;
  name: string;
  size: number | null;
};

export const EXCEL_IMPORT_ERROR_EXAMPLES = 5;

export const EXCEL_DOCUMENT_PICKER_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
] as const;

export async function pickExcelDocument(): Promise<ExcelPickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [...EXCEL_DOCUMENT_PICKER_TYPES],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  return {
    uri: asset.uri,
    name: asset.name || 'import.xlsx',
    size: asset.size ?? null,
  };
}

/** Common file + step + error list state for both Excel import wizards. */
export function useExcelImportWizardFileState() {
  const [step, setStep] = useState<ExcelImportWizardStep>('pick');
  const [file, setFile] = useState<ExcelPickedFile | null>(null);
  const [errors, setErrors] = useState<ImportRowError[]>([]);
  const [errorCount, setErrorCount] = useState(0);

  const resetToPick = useCallback(() => {
    setStep('pick');
    setFile(null);
    setErrors([]);
    setErrorCount(0);
  }, []);

  const clearFileKeepStep = useCallback(() => {
    setFile(null);
    setErrors([]);
    setStep('pick');
  }, []);

  return {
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
  };
}

export function ExcelImportStepChrome({
  active,
  label,
}: {
  active: number;
  label: string;
}) {
  return (
    <View>
      <View style={excelImportWizardStyles.steps}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[
              excelImportWizardStyles.stepDot,
              i < active && excelImportWizardStyles.stepDotDone,
              i === active && excelImportWizardStyles.stepDotOn,
            ]}
          />
        ))}
      </View>
      <Text style={excelImportWizardStyles.stepLabel}>{label}</Text>
    </View>
  );
}

function RuleItem({ text }: { text: string }) {
  return (
    <View style={excelImportWizardStyles.ruleItem}>
      <Text style={excelImportWizardStyles.ruleCheck}>✓</Text>
      <Text style={excelImportWizardStyles.ruleText}>{text}</Text>
    </View>
  );
}

export function ExcelImportPickStep({
  file,
  validating,
  dropZoneIcon,
  dropZoneSubtitle,
  validatingTitle,
  validatingSubtitle,
  rules,
  spinnerColor,
  onPick,
  onClear,
  onValidate,
  onCancel,
}: {
  file: ExcelPickedFile | null;
  validating: boolean;
  dropZoneIcon: string;
  dropZoneSubtitle: string;
  validatingTitle: string;
  validatingSubtitle: string;
  rules: readonly string[];
  spinnerColor: string;
  onPick: () => void;
  onClear: () => void;
  onValidate: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={excelImportWizardStyles.flex}>
      <ScrollView
        contentContainerStyle={excelImportWizardStyles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        <ExcelImportStepChrome active={0} label="Step 1 of 3 · Pick file" />

        {!file ? (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Choose Excel file"
            onPress={onPick}
            disabled={validating}
            style={({ pressed }) => [
              excelImportWizardStyles.dropZone,
              pressed && excelImportWizardStyles.pressed,
            ]}
          >
            <Text style={excelImportWizardStyles.bigIco}>{dropZoneIcon}</Text>
            <Text style={excelImportWizardStyles.dzTitle}>Choose Excel file</Text>
            <Text style={excelImportWizardStyles.dzSub}>{dropZoneSubtitle}</Text>
          </AppPressable>
        ) : (
          <View style={excelImportWizardStyles.fileChip}>
            <Text style={excelImportWizardStyles.fileIco}>📗</Text>
            <View style={excelImportWizardStyles.fileBody}>
              <Text style={excelImportWizardStyles.fileName} numberOfLines={1}>
                {file.name}
              </Text>
              <Text style={excelImportWizardStyles.fileMeta}>
                {file.size != null
                  ? `${
                      file.size === 0
                        ? '0 KB'
                        : `${Math.max(1, Math.round(file.size / 1024))} KB`
                    } · ready`
                  : 'Ready to validate'}
              </Text>
            </View>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel="Clear file"
              onPress={onClear}
              disabled={validating}
              style={excelImportWizardStyles.fileX}
            >
              <Ionicons name="close" size={iconSize.close} color={colors.textMuted} />
            </AppPressable>
          </View>
        )}

        {validating ? (
          <View style={excelImportWizardStyles.validateBox}>
            <ActivityIndicator size="large" color={spinnerColor} />
            <Text style={excelImportWizardStyles.vTitle}>{validatingTitle}</Text>
            <Text style={excelImportWizardStyles.vSub}>
              {validatingSubtitle}
            </Text>
          </View>
        ) : null}

        <View style={excelImportWizardStyles.ruleList}>
          <Text style={excelImportWizardStyles.rlTitle}>Before you import</Text>
          {rules.map((text) => (
            <RuleItem key={text} text={text} />
          ))}
        </View>
      </ScrollView>

      <View style={excelImportWizardStyles.footer}>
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

export function ExcelImportErrorsStep({
  errorCount,
  errorCountDetail,
  errors,
  heroSubtitle,
  showBlockNote,
  blockNote,
  onRepick,
  onBack,
  headerExtra,
}: {
  errorCount: number;
  /** Appended after the error count in the pill, e.g. ` in ${rowCount} rows`. */
  errorCountDetail?: string;
  errors: ImportRowError[];
  heroSubtitle: string;
  showBlockNote?: boolean;
  blockNote?: ReactNode;
  onRepick: () => void;
  onBack: () => void;
  /** Optional content under StepChrome (e.g. row count for transactions). */
  headerExtra?: ReactNode;
}) {
  const examples = errors.slice(0, EXCEL_IMPORT_ERROR_EXAMPLES);
  const more = errorCount - examples.length;

  return (
    <View style={excelImportWizardStyles.flex}>
      <ScrollView
        contentContainerStyle={excelImportWizardStyles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        <ExcelImportStepChrome
          active={1}
          label="Step 2 of 3 · Validation failed"
        />
        {headerExtra}

        <View style={excelImportWizardStyles.errorHero}>
          <Text style={excelImportWizardStyles.errorHeroTitle}>
            Nothing was imported
          </Text>
          <Text style={excelImportWizardStyles.errorHeroSub}>
            {heroSubtitle}
          </Text>
          <View style={excelImportWizardStyles.errorCountPill}>
            <Text style={excelImportWizardStyles.errorCountText}>
              ⚠ {errorCount} error{errorCount === 1 ? '' : 's'}
              {errorCountDetail ?? ''}
            </Text>
          </View>
        </View>

        {examples.map((err, i) => (
          <View
            key={`${err.excelRow}-${err.column}-${i}`}
            style={excelImportWizardStyles.errorCard}
          >
            <View style={excelImportWizardStyles.ecRow}>
              <Text style={excelImportWizardStyles.ecLabel}>Excel row</Text>
              <Text style={excelImportWizardStyles.ecVal}>{err.excelRow}</Text>
            </View>
            <View style={excelImportWizardStyles.ecRow}>
              <Text style={excelImportWizardStyles.ecLabel}>Column</Text>
              <View style={excelImportWizardStyles.colPill}>
                <Text style={excelImportWizardStyles.colPillText}>
                  {err.column}
                </Text>
              </View>
            </View>
            <Text style={excelImportWizardStyles.ecMsg}>{err.message}</Text>
          </View>
        ))}

        {more > 0 ? (
          <Text style={excelImportWizardStyles.errorMore}>
            + {more} more error{more === 1 ? '' : 's'} not shown
          </Text>
        ) : null}

        {showBlockNote && blockNote ? (
          <View style={excelImportWizardStyles.blockNote}>{blockNote}</View>
        ) : null}
      </ScrollView>

      <View style={excelImportWizardStyles.footer}>
        <Button label="Pick fixed file" variant="primary" onPress={onRepick} />
        <Button label="Back" variant="secondary" onPress={onBack} />
      </View>
    </View>
  );
}

export const excelImportWizardStyles = StyleSheet.create({
  flex: { flex: 1 },
  scrollPad: {
    paddingBottom: space[24],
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
    backgroundColor: colors.whiteA08,
  },
  stepDotOn: {
    backgroundColor: colors.primaryInk,
  },
  stepDotDone: {
    backgroundColor: colors.btnPrimaryBorder,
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
    paddingVertical: space[32],
    paddingHorizontal: space[16],
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.btnPrimaryBorder,
    backgroundColor: colors.primaryA08,
    alignItems: 'center',
  },
  pressed: { opacity: 0.9 },
  bigIco: {
    fontSize: fontSize.emoji,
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
    borderColor: colors.primaryGlow,
    backgroundColor: colors.primarySoft,
  },
  fileIco: { fontSize: fontSize.emoji },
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
    borderRadius: radii.sm,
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
    backgroundColor: colors.veilA18,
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
    backgroundColor: 'transparent',
  },
  errorHero: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: space[14],
    padding: space[16],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.dangerA40,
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
    paddingHorizontal: layout.screenHorizontalPadding,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerA14,
    borderWidth: 1,
    borderColor: colors.dangerA35,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  ecLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  ecVal: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  colPill: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryGlow,
  },
  colPillText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.primaryInk,
  },
  ecMsg: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginTop: 4,
    lineHeight: 18,
  },
  errorMore: {
    marginHorizontal: layout.screenHorizontalPadding,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[12],
  },
  blockNote: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginTop: space[4],
    padding: space[14],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.stroke,
    backgroundColor: colors.veilA18,
  },
  blockNoteText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    lineHeight: 18,
  },
  blockNoteStrong: {
    fontFamily: fonts.bold,
    color: colors.textPrimary,
  },
});
