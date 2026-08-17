/**
 * Excel export chrome: a failed load must not paint as “No transactions yet”.
 * Same first-load hole as `attachmentsAllPaint` / `accountsSettingsPaint`.
 * A refresh fail with already-loaded rows keeps the summary (export still works).
 */

export type ExcelExportPaint = 'loading' | 'error' | 'empty' | 'ready';

export function excelExportPaint(input: {
  loading: boolean;
  error: string | null;
  transactionCount: number;
  includeMasters?: boolean;
}): ExcelExportPaint {
  if (input.loading) return 'loading';
  if (input.error && input.transactionCount === 0) return 'error';
  if (input.transactionCount === 0 && !input.includeMasters) return 'empty';
  return 'ready';
}

export function excelExportLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load export.';
}
