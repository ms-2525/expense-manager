/**
 * New account chrome: types/profile fail must not paint an empty type list.
 */

export type NewAccountPaint = 'loading' | 'error' | 'form';

export function newAccountPaint(input: {
  loading: boolean;
  error: string | null;
}): NewAccountPaint {
  if (input.loading) return 'loading';
  if (input.error) return 'error';
  return 'form';
}

export function newAccountLoadErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Could not load account types.';
}
