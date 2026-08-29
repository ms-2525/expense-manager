/**
 * All-attachments index chrome: a failed load must not paint as empty.
 * Refresh fail with rows already painted keeps the list (`listRefreshPaint`).
 */

import {
  listRefreshPaint,
  type ListRefreshPaint,
} from '@/ui/presentation/listRefreshPaint';

export type AttachmentsAllPaint = ListRefreshPaint;

export function attachmentsAllPaint(input: {
  loading: boolean;
  error: string | null;
  rowCount: number;
}): AttachmentsAllPaint {
  return listRefreshPaint(input);
}

export function attachmentsAllLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load attachments.';
}
