/**
 * Shared paint invalidation seam.
 *
 * All money/books write paths call here so in-memory paints (ledger, Home,
 * Cards, global recent, …) never stick as permanent truth after a write.
 * Soft paint is OK; stale-after-write is a ship blocker.
 *
 * Write-entry inventory (keep this list current when adding write paths):
 * - transactions.create / update / delete (covers SMS save + recurring accept)
 * - accounts.create / update / delete
 * - wipeAllLocalUserData (full local wipe)
 * - commitRestore (full backup replace)
 * - commitImport (Excel bulk transaction insert)
 * - attachments.create / delete (hasAttachment on ledger / global paints)
 *
 * Each invalidate/clear bumps the paint generation epoch so in-flight
 * revalidates cannot write pre-write snapshots back into session paint.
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
  clearGlobalRecentPaintCache,
  invalidateGlobalRecentPaintCache,
} from './globalRecentPaintCache';
import {
  clearHomeMoneyPaintCache,
  invalidateHomeMoneyPaintCache,
} from './homeMoneyPaintCache';
import { bumpPaintEpoch } from './paintEpoch';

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

  bumpPaintEpoch();
  invalidateAccountLedgerMemoryCache(userId, ids);
  invalidateHomeMoneyPaintCache(userId);
  invalidateCardsHubPaintCache(userId, ids);
  invalidateGlobalRecentPaintCache(userId);
}

/**
 * Attachment create/delete changes `hasAttachment` on ledger + global cards.
 * Always drops Home + global recent; also drops account ledger paints when
 * account ids are known (empty ids still clear list paints that show the mark).
 */
export function invalidatePaintsForAttachmentChange(
  userId: string,
  accountIds: readonly (string | null | undefined)[],
): void {
  if (!userId.trim()) return;

  const ids = normalizeAccountIds(accountIds);
  bumpPaintEpoch();
  if (ids.length > 0) {
    invalidateAccountLedgerMemoryCache(userId, ids);
    invalidateCardsHubPaintCache(userId, ids);
  }
  invalidateHomeMoneyPaintCache(userId);
  invalidateGlobalRecentPaintCache(userId);
}

/**
 * Drop every in-memory paint (wipe / full restore / bulk books replace).
 */
export function clearAllPaints(): void {
  bumpPaintEpoch();
  clearAccountLedgerMemoryCache();
  clearHomeMoneyPaintCache();
  clearCardsHubPaintCache();
  clearGlobalRecentPaintCache();
}
