import type { OutcomeKind } from '@/ui/presentation/outcomePaint';

export type ExcelImportWizardStep =
  | 'pick'
  | 'validating'
  | 'errors'
  | 'preview'
  | 'committing'
  | 'success'
  | 'failed';

/** Green on success; red on validation errors or commit fail. */
export function excelImportOutcome(
  step: ExcelImportWizardStep,
): OutcomeKind | null {
  if (step === 'success') return 'success';
  if (step === 'failed' || step === 'errors') return 'failed';
  return null;
}
