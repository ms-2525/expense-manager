/**
 * Statement landing paint: keep last ledger on refresh fail; EmptyState when
 * the card or cycle is gone. Do not `return null` (blank page).
 * Full-screen error only when there is no ledger (`listRefreshPaint`).
 * The screen shows that error inline when the statement stays.
 */

import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';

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
  // First focus sets loading even when a cached ledger is already on screen.
  const gate = listRefreshPaint({
    loading: input.loading && (!input.hasLedger || !input.hasStatus),
    error: input.error,
    rowCount: input.hasLedger ? 1 : 0,
  });
  if (gate === 'loading') return 'loading';
  if (gate === 'error') return 'error';
  if (input.notFound || !input.hasLedger) return 'notFound';
  if (!input.hasCycle) return 'cycleMissing';
  return 'ready';
}
