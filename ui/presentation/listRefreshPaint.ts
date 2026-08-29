/**
 * Shared list/hub load chrome: keep the last successful paint on a failed
 * refresh. Full-screen `LoadErrorState` only when there is nothing to show.
 * Spinner only while `loading` is true (callers use `useSoftRefreshLoading`
 * so that is first visit, not every focus).
 *
 * Do not invent a second SQLite paint cache. Catch handlers must set the
 * error message only — never clear rows / summary.
 */

export type ListRefreshPaint = 'loading' | 'error' | 'empty' | 'list';

export function listRefreshPaint(input: {
  loading: boolean;
  error: string | null;
  rowCount: number;
}): ListRefreshPaint {
  if (input.loading) return 'loading';
  if (input.error && input.rowCount === 0) return 'error';
  if (input.rowCount === 0) return 'empty';
  return 'list';
}
