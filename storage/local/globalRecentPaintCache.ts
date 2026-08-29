/**
 * In-memory Global Transactions tab paint cache (soft re-open).
 * Invalidated via shared paintInvalidation on any money write / wipe.
 */

import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat, LedgerPeriodTotals } from '@/domain/money';

import type { GlobalRecentTransaction } from './transactions';
import { getPaintEpoch } from './paintEpoch';

export type GlobalRecentPaintCache = {
  rows: GlobalRecentTransaction[];
  /** UI limit used when this paint was written (for soft seed). */
  limit: number;
  hasMore: boolean;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  /** Last-good full-day Net for dates on this page. Absent on first-ever paint. */
  dayTotals?: Map<string, LedgerPeriodTotals>;
};

const paintByUser = new Map<string, GlobalRecentPaintCache>();

export function readGlobalRecentPaintCache(
  userId: string,
): GlobalRecentPaintCache | null {
  return paintByUser.get(userId) ?? null;
}

/**
 * Store paint. When `expectedEpoch` is set, no-op if generation advanced
 * (stale revalidate after a write).
 * @returns true if stored
 */
export function writeGlobalRecentPaintCache(
  userId: string,
  paint: GlobalRecentPaintCache,
  expectedEpoch?: number,
): boolean {
  if (!userId.trim()) return false;
  if (expectedEpoch !== undefined && expectedEpoch !== getPaintEpoch()) {
    return false;
  }
  paintByUser.set(userId, paint);
  return true;
}

export function invalidateGlobalRecentPaintCache(userId: string): void {
  if (!userId.trim()) return;
  paintByUser.delete(userId);
}

export function clearGlobalRecentPaintCache(): void {
  paintByUser.clear();
}

/** Test / debug only. */
export function globalRecentPaintCacheSizeForTests(): number {
  return paintByUser.size;
}
