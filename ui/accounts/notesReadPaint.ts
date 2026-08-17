/**
 * Account notes read chrome: a failed load must not paint an empty pad.
 * Doorway (`notes/index`) already uses LoadErrorState — this screen must match.
 */

export type NotesReadPaint = 'loading' | 'error' | 'ready';

export function notesReadPaint(input: {
  loading: boolean;
  error: string | null;
}): NotesReadPaint {
  if (input.loading) return 'loading';
  if (input.error) return 'error';
  return 'ready';
}

export function notesReadLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not load notes.';
}
