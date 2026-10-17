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
 * - convertMasterScope (Global ↔ Account-wise)
 * - wipeAllLocalUserData (full local wipe)
 * - commitRestore (full backup replace)
 * - commitImport (Excel bulk transaction insert)
 * - attachments.create / delete (hasAttachment on ledger / global paints)
 * - bill tracker master / cycle / payment writes → {@link notifyBillTrackerBooksChanged} (reminders only)
 * - categories create / update / delete when the investment flag changes, or an
 *   investment category is removed → {@link invalidatePaintsForInvestmentFlagChange}
 * - profile display-pref updates (not reads) → {@link invalidatePaintsForProfileDisplayPrefs}
 *
 * Each invalidate/clear bumps the paint generation epoch so in-flight
 * revalidates cannot write pre-write snapshots back into session paint.
 *
 * UI hooks only seed paints and revalidate on focus; they do not invent
 * their own invalidate APIs for write paths.
 *
 * Card payment reminders subscribe via {@link subscribeAccountBooksInvalidation}
 * (account books writes only — not attachment-only).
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

/** Wipe / restore / Excel — every signed-in user should treat books as dirty. */
export const ACCOUNT_BOOKS_INVALIDATION_ALL_USERS = '*';

export type AccountBooksInvalidationKind = 'ledger' | 'accounts' | 'all';

export type AccountBooksInvalidationListener = (
  userId: string,
  kind: AccountBooksInvalidationKind,
) => void;

const accountBooksInvalidationListeners = new Set<AccountBooksInvalidationListener>();

/**
 * Notify when ledger / account books changed (txn, account, wipe, restore, Excel).
 * Not fired for attachment-only paints (those do not change card dues).
 */
export function subscribeAccountBooksInvalidation(
  listener: AccountBooksInvalidationListener,
): () => void {
  accountBooksInvalidationListeners.add(listener);
  return () => {
    accountBooksInvalidationListeners.delete(listener);
  };
}

/** Test helper — drop leaked listeners between suites. */
export function resetAccountBooksInvalidationListenersForTests(): void {
  accountBooksInvalidationListeners.clear();
}

function notifyAccountBooksInvalidation(
  userId: string,
  kind: AccountBooksInvalidationKind,
): void {
  for (const listener of accountBooksInvalidationListeners) {
    try {
      listener(userId, kind);
    } catch {
      // Listener must not break paint invalidation.
    }
  }
}

/**
 * Bill-tracker writes are not Home/ledger paints. They still reschedule
 * the Android card-reminder jobs (statement generated + pending).
 * `accounts` = master add/edit/delete (statement horizon). `ledger` = tick / payments.
 */
export function notifyBillTrackerBooksChanged(
  userId: string,
  kind: AccountBooksInvalidationKind,
): void {
  if (!userId.trim()) return;
  notifyAccountBooksInvalidation(userId, kind);
}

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
  kind: AccountBooksInvalidationKind = 'ledger',
): void {
  const ids = normalizeAccountIds(accountIds);
  if (!userId.trim() || ids.length === 0) return;

  bumpPaintEpoch();
  invalidateAccountLedgerMemoryCache(userId, ids);
  invalidateHomeMoneyPaintCache(userId);
  invalidateCardsHubPaintCache(userId, ids);
  invalidateGlobalRecentPaintCache(userId);
  notifyAccountBooksInvalidation(userId, kind);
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
 * Home, Cards, and global recent are per user. Ledger keys are per account
 * and there is no per-user wipe, so every ledger snapshot drops — Inv tags
 * and display prefs can sit on any account. Does not notify account-books
 * listeners: balances and card dues are unchanged.
 */
function invalidateDisplayPaintSnapshots(userId: string): void {
  if (!userId.trim()) return;

  bumpPaintEpoch();
  invalidateHomeMoneyPaintCache(userId);
  clearAccountLedgerMemoryCache();
  invalidateCardsHubPaintCache(userId, []);
  invalidateGlobalRecentPaintCache(userId);
}

/**
 * Investment flag on, off, or delete of an investment category.
 * Rebuckets Home flow and list kind tags without rewriting transactions.
 */
export function invalidatePaintsForInvestmentFlagChange(userId: string): void {
  invalidateDisplayPaintSnapshots(userId);
}

/**
 * Date, amount, time, currency, financial-year month, Home period,
 * group-by-type, and card-reminder prefs. Home (and the other paints)
 * store those display values; bumping the epoch stops an in-flight
 * revalidate from writing the old snapshot back. Not used on profile reads.
 */
export function invalidatePaintsForProfileDisplayPrefs(userId: string): void {
  invalidateDisplayPaintSnapshots(userId);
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
  notifyAccountBooksInvalidation(ACCOUNT_BOOKS_INVALIDATION_ALL_USERS, 'all');
}
