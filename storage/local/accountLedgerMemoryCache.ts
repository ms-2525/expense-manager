/**
 * In-memory AccountLedger paint cache (Settings-style soft load).
 * UI seeds from here for instant re-open; always revalidate on focus.
 * Includes profile presentation so date/amount/currency do not flash defaults.
 * Invalidated when transactions that touch an account are written, or on wipe.
 */

import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';

import { getPaintEpoch } from './paintEpoch';
import type { AccountLedger } from './transactions';

export type AccountLedgerPaintCache = {
  ledger: AccountLedger;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  fyStartMonth: number;
};

function cacheKey(userId: string, accountId: string): string {
  return `${userId}\0${accountId}`;
}

const paintByKey = new Map<string, AccountLedgerPaintCache>();

/** Last known presentation for a user — seeds formats before first ledger paint. */
const presentationByUser = new Map<
  string,
  Omit<AccountLedgerPaintCache, 'ledger'>
>();

export function readAccountLedgerMemoryCache(
  userId: string,
  accountId: string,
): AccountLedgerPaintCache | null {
  return paintByKey.get(cacheKey(userId, accountId)) ?? null;
}

/**
 * Store ledger paint. When `expectedEpoch` is set, no-op if generation advanced.
 * @returns true if stored
 */
export function writeAccountLedgerMemoryCache(
  userId: string,
  accountId: string,
  paint: AccountLedgerPaintCache,
  expectedEpoch?: number,
): boolean {
  if (expectedEpoch !== undefined && expectedEpoch !== getPaintEpoch()) {
    return false;
  }
  paintByKey.set(cacheKey(userId, accountId), paint);
  presentationByUser.set(userId, {
    currencySymbol: paint.currencySymbol,
    dateDisplayFormat: paint.dateDisplayFormat,
    amountDisplayFormat: paint.amountDisplayFormat,
    fyStartMonth: paint.fyStartMonth,
  });
  return true;
}

/** Profile-only presentation (no ledger) — e.g. after any successful profile fetch. */
export function writeAccountLedgerPresentationCache(
  userId: string,
  presentation: Omit<AccountLedgerPaintCache, 'ledger'>,
): void {
  presentationByUser.set(userId, presentation);
}

export function readAccountLedgerPresentationCache(
  userId: string,
): Omit<AccountLedgerPaintCache, 'ledger'> | null {
  return presentationByUser.get(userId) ?? null;
}

/** Drop cached ledgers for the given accounts (null/empty ids ignored). */
export function invalidateAccountLedgerMemoryCache(
  userId: string,
  accountIds: readonly (string | null | undefined)[],
): void {
  for (const id of accountIds) {
    const trimmed = id?.trim();
    if (!trimmed) continue;
    paintByKey.delete(cacheKey(userId, trimmed));
  }
}

export function clearAccountLedgerMemoryCache(): void {
  paintByKey.clear();
  presentationByUser.clear();
}

/** Test / debug only. */
export function accountLedgerMemoryCacheSizeForTests(): number {
  return paintByKey.size;
}
