/**
 * Notes pad chrome (account + tracker): a failed load must not paint an empty pad.
 * Doorway (`notes/index`) already uses LoadErrorState — Read **and Edit** must match.
 * Empty→Edit on index/read is the **doorway** for a new pad, not the post-Delete leave.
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

/** After Delete, leave the notes stack. Do not replace to notes index/read. */
export function notesPadParentHref(input: {
  kind: 'account' | 'tracker';
  id: string;
}): string {
  return input.kind === 'account'
    ? `/accounts/${input.id}`
    : `/cards/trackers/${input.id}`;
}
