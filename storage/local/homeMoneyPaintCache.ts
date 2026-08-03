/**
 * In-memory Home Overview paint cache (soft re-open).
 * UI seeds balances / period lines from here; always revalidates on focus.
 * Invalidated via shared paintInvalidation on money writes / wipe.
 */

import type { DateDisplayFormat, HomePeriodState } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';

import type { Account } from './accounts';
import type { AccountTypeRow } from './accountTypes';
import type { AccountPeriodStatLine } from './transactions';

export type HomeMoneyPaintCache = {
  accounts: Account[];
  accountTypes: AccountTypeRow[];
  groupAccountsByType: boolean;
  /** Account id → current balance minor. */
  balancesById: Map<string, number>;
  periodStatLines: AccountPeriodStatLine[];
  /** Account id → max transaction_date ISO. */
  lastTxnById: Map<string, string>;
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

export function writeHomeMoneyPaintCache(
  userId: string,
  paint: HomeMoneyPaintCache,
): void {
  if (!userId.trim()) return;
  paintByUser.set(userId, paint);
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
