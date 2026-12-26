/**
 * In-memory Home Overview paint cache (soft re-open).
 * UI seeds balances / period lines from here; always revalidates on focus.
 * Invalidated via shared paintInvalidation on money writes / wipe.
 */

import type { HubWarningKind } from '@/domain/creditCardStatus';
import type { DateDisplayFormat, HomePeriodState } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';

import type { Account } from './accounts';
import type { AccountTypeRow } from './accountTypes';
import { getPaintEpoch } from './paintEpoch';
import type { AccountPeriodStatLine } from './transactions';

export type HomeMoneyPaintCache = {
  accounts: Account[];
  accountTypes: AccountTypeRow[];
  groupAccountsByType: boolean;
  /** Account id → current balance minor. */
  balancesById: Map<string, number>;
  periodStatLines: AccountPeriodStatLine[];
  /** Account id → newest transaction_date ISO. */
  lastTxnById: Map<string, string>;
  /** Account id → newest line is reconciled (Home Last-txn date colour). */
  lastTxnReconciledById: Map<string, boolean>;
  /** Credit-card account id → orange/red badge warning. */
  cardWarningByAccountId?: Map<string, HubWarningKind>;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  fyStartMonth: number;
  /** Last period control state the user had when this paint was written. */
  period: HomePeriodState;
};

const paintByUser = new Map<string, HomeMoneyPaintCache>();

export function readHomeMoneyPaintCache(
  userId: string,
): HomeMoneyPaintCache | null {
  return paintByUser.get(userId) ?? null;
}

/**
 * Store paint. When `expectedEpoch` is set, no-op if generation advanced
 * (stale revalidate after a write).
 * @returns true if stored
 */
export function writeHomeMoneyPaintCache(
  userId: string,
  paint: HomeMoneyPaintCache,
  expectedEpoch?: number,
): boolean {
  if (!userId.trim()) return false;
  if (expectedEpoch !== undefined && expectedEpoch !== getPaintEpoch()) {
    return false;
  }
  paintByUser.set(userId, paint);
  return true;
}

/** Home is whole-book money; any account touch drops the snapshot. */
export function invalidateHomeMoneyPaintCache(userId: string): void {
  if (!userId.trim()) return;
  paintByUser.delete(userId);
}

export function clearHomeMoneyPaintCache(): void {
  paintByUser.clear();
}

/** Test / debug only. */
export function homeMoneyPaintCacheSizeForTests(): number {
  return paintByUser.size;
}
