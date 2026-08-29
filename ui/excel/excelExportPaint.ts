/**
 * Excel export chrome: a failed load must not paint as “No transactions yet”.
 * Same first-load hole as `listRefreshPaint` / `accountsSettingsPaint`.
 * A refresh fail with already-loaded rows (or a masters-only summary) keeps
 * the summary (export still works).
 */

import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';

export type ExcelExportPaint = 'loading' | 'error' | 'empty' | 'ready';

export function excelExportPaint(input: {
  loading: boolean;
  error: string | null;
  transactionCount: number;
  includeMasters?: boolean;
  hasSummary?: boolean;
}): ExcelExportPaint {
  const paintedCount =
    input.transactionCount > 0
      ? input.transactionCount
      : input.hasSummary && input.includeMasters
        ? 1
        : 0;
  const paint = listRefreshPaint({
    loading: input.loading,
    error: input.error,
    rowCount: paintedCount,
  });
  if (paint === 'list') return 'ready';
  if (paint === 'empty' && input.includeMasters) return 'ready';
  return paint;
}

export function excelExportLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load export.';
}
