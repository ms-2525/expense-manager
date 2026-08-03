/**
 * Shared paint invalidation seam.
 *
 * All money/books write paths call here so in-memory paints (ledger, Home,
 * Cards, …) never stick as permanent truth after a write. Soft paint is OK;
 * stale-after-write is a ship blocker.
 *
 * Write-entry inventory (keep this list current when adding write paths):
 * - transactions.create / update / delete (covers SMS save + recurring accept)
 * - accounts.update / delete
 * - wipeAllLocalUserData (full local wipe)
 * - commitRestore (full backup replace)
 * - commitImport (Excel bulk transaction insert)
 *
 * UI hooks only seed paints and revalidate on focus; they do not invent
 * their own invalidate APIs for write paths.
 */

import {
  clearAccountLedgerMemoryCache,
  invalidateAccountLedgerMemoryCache,
} from './accountLedgerMemoryCache';
import {
  clearCardsHubPaintCache,
  invalidateCardsHubPaintCache,
} from './cardsHubPaintCache';
import {
  clearHomeMoneyPaintCache,
  invalidateHomeMoneyPaintCache,
} from './homeMoneyPaintCache';

function normalizeAccountIds(
  accountIds: readonly (string | null | undefined)[],
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const id of accountIds) {
    const trimmed = id?.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

/**
 * Drop paints that depend on the given accounts (transfer = both legs).
 * Safe to call with null/empty ids (no-op for those entries).
 */
export function invalidatePaintsForAccounts(
  userId: string,
  accountIds: readonly (string | null | undefined)[],
): void {
  const ids = normalizeAccountIds(accountIds);
  if (!userId.trim() || ids.length === 0) return;

  invalidateAccountLedgerMemoryCache(userId, ids);
  invalidateHomeMoneyPaintCache(userId);
  invalidateCardsHubPaintCache(userId, ids);
}

/**
 * Drop every in-memory paint (wipe / full restore / bulk books replace).
 */
export function clearAllPaints(): void {
  clearAccountLedgerMemoryCache();
  clearHomeMoneyPaintCache();
  clearCardsHubPaintCache();
}
