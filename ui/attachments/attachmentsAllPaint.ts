/**
 * All-attachments index chrome: a failed load must not paint as empty.
 */

export type AttachmentsAllPaint = 'loading' | 'error' | 'empty' | 'list';

export function attachmentsAllPaint(input: {
  loading: boolean;
  error: string | null;
  rowCount: number;
}): AttachmentsAllPaint {
  if (input.loading) return 'loading';
  if (input.error) return 'error';
  if (input.rowCount === 0) return 'empty';
  return 'list';
}

export function attachmentsAllLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load attachments.';
}
