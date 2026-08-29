/**
 * Statement landing paint: keep last ledger on refresh fail; EmptyState when
 * the card or cycle is gone. Do not `return null` (blank page).
 */

export type CardStatementLandingPaint =
  | 'loading'
  | 'error'
  | 'notFound'
  | 'cycleMissing'
  | 'ready';

export function cardStatementLandingPaint(input: {
  loading: boolean;
  error: string | null;
  hasLedger: boolean;
  hasStatus: boolean;
  notFound: boolean;
  hasCycle: boolean;
}): CardStatementLandingPaint {
  if (input.loading && (!input.hasLedger || !input.hasStatus)) {
    return 'loading';
  }
  if (input.error && !input.hasLedger) return 'error';
  if (input.notFound || !input.hasLedger) return 'notFound';
  if (!input.hasCycle) return 'cycleMissing';
  return 'ready';
}
