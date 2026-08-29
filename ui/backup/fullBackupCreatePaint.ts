/**
 * Create-backup chrome: a failed summary load must not leave a spinner.
 * Same first-load hole as excelExportPaint (error + no data → Try again).
 * Refresh fail with a summary already painted keeps the counts.
 */

import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';

export type FullBackupCreatePaint = 'loading' | 'error' | 'ready';

export function fullBackupCreatePaint(input: {
  loading: boolean;
  error: string | null;
  hasCounts: boolean;
}): FullBackupCreatePaint {
  const paint = listRefreshPaint({
    loading: input.loading,
    error: input.error,
    rowCount: input.hasCounts ? 1 : 0,
  });
  if (paint === 'list') return 'ready';
  if (paint === 'empty') return 'error';
  return paint;
}

export function fullBackupCreateLoadErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Could not load backup summary.';
}
