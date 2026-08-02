/**
 * In-memory AccountLedger paint cache (Settings-style soft load).
 * UI seeds from here for instant re-open; always revalidate on focus.
 * Invalidated when transactions that touch an account are written, or on wipe.
 */

import type { AccountLedger } from './transactions';

function cacheKey(userId: string, accountId: string): string {
  return `${userId}\0${accountId}`;
}

const ledgerByKey = new Map<string, AccountLedger>();

export function readAccountLedgerMemoryCache(
  userId: string,
  accountId: string,
): AccountLedger | null {
  return ledgerByKey.get(cacheKey(userId, accountId)) ?? null;
}

export function writeAccountLedgerMemoryCache(
  userId: string,
  accountId: string,
  ledger: AccountLedger,
): void {
  ledgerByKey.set(cacheKey(userId, accountId), ledger);
}

/** Drop cached ledgers for the given accounts (null/empty ids ignored). */
export function invalidateAccountLedgerMemoryCache(
  userId: string,
  accountIds: readonly (string | null | undefined)[],
): void {
  for (const id of accountIds) {
    const trimmed = id?.trim();
    if (!trimmed) continue;
    ledgerByKey.delete(cacheKey(userId, trimmed));
  }
}

export function clearAccountLedgerMemoryCache(): void {
  ledgerByKey.clear();
}

/** Test / debug only. */
export function accountLedgerMemoryCacheSizeForTests(): number {
  return ledgerByKey.size;
}
