/**
 * Bulk-apply cashback % onto matching spends (Analysis → Cashback rates).
 * Pure — no SQLite / React. Writes go through storage `updateTransactionsCashbackPercentBp`.
 */

import { transactionTouchesArchivedAccount } from '@/domain/accounts';

import type { TransactionType } from './transactionType';
import {
  emptyTransactionSearchFilters,
  type TransactionSearchFilters,
} from './transactionSearch';

export {
  matchesCashbackSearchFilter,
} from './transactionSearch';

/** Transfers never store a cashback % (same as Add / Edit). */
export function cashbackApplyAcceptsType(type: TransactionType): boolean {
  return type !== 'transfer';
}

export function seedCashbackApplyFilters(input: {
  startIso: string;
  endIso: string;
  accountId?: string | null;
  hideArchivedAccounts?: boolean;
}): TransactionSearchFilters {
  return {
    ...emptyTransactionSearchFilters(),
    types: ['expense'],
    startDateIso: input.startIso,
    endDateIso: input.endIso,
    accountIds: input.accountId ? [input.accountId] : [],
    hideArchivedAccounts: input.hideArchivedAccounts === true,
    cashback: { kind: 'none' },
  };
}

/** Account-wise cashback rates: exactly one account, same as Add transaction chips. */
export function cashbackApplyAccountReady(args: {
  accountWise: boolean;
  accountIds: readonly string[];
}): boolean {
  if (!args.accountWise) return true;
  return args.accountIds.length === 1;
}

export function snapCashbackPercentBp(
  selectedBp: number | null,
  rates: readonly { percentBp: number }[],
): number | null {
  if (rates.length === 0) return null;
  if (selectedBp != null && rates.some((r) => r.percentBp === selectedBp)) {
    return selectedBp;
  }
  return rates[0]!.percentBp;
}

export function cashbackApplyTouchesArchived(
  row: {
    outflowAccountId: string | null;
    inflowAccountId: string | null;
  },
  archivedAccountIds: ReadonlySet<string>,
): boolean {
  return transactionTouchesArchivedAccount(
    row.outflowAccountId != null &&
      archivedAccountIds.has(row.outflowAccountId),
    row.inflowAccountId != null && archivedAccountIds.has(row.inflowAccountId),
  );
}

export function filterCashbackApplyLiveRows<
  T extends {
    outflowAccountId: string | null;
    inflowAccountId: string | null;
  },
>(rows: readonly T[], archivedAccountIds: ReadonlySet<string>): T[] {
  return rows.filter(
    (row) => !cashbackApplyTouchesArchived(row, archivedAccountIds),
  );
}

export function pruneSelectedIds(
  selectedIds: ReadonlySet<string>,
  visibleIds: readonly string[],
): Set<string> {
  const visible = new Set(visibleIds);
  const next = new Set<string>();
  for (const id of selectedIds) {
    if (visible.has(id)) next.add(id);
  }
  return next;
}

export function pickSearchAccountIds(
  current: readonly string[],
  tappedId: string,
  mode: 'multi' | 'single',
): string[] {
  if (mode === 'single') {
    if (current.length === 1 && current[0] === tappedId) return [];
    return [tappedId];
  }
  return current.includes(tappedId)
    ? current.filter((id) => id !== tappedId)
    : [...current, tappedId];
}

export type CashbackApplyBlockReason =
  | 'no_account'
  | 'no_rates'
  | 'no_rate'
  | 'no_selection';

export function cashbackApplyBlockReason(args: {
  accountWise: boolean;
  accountIds: readonly string[];
  rateCount: number;
  percentBp: number | null;
  selectedCount: number;
}): CashbackApplyBlockReason | null {
  if (!cashbackApplyAccountReady(args)) return 'no_account';
  if (args.rateCount === 0) return 'no_rates';
  if (args.percentBp == null || args.percentBp <= 0) return 'no_rate';
  if (args.selectedCount < 1) return 'no_selection';
  return null;
}

export function countCashbackOverwrites(
  rows: readonly { cashbackPercentBp: number | null }[],
  percentBp: number,
): number {
  let n = 0;
  for (const row of rows) {
    if (
      row.cashbackPercentBp != null &&
      row.cashbackPercentBp > 0 &&
      row.cashbackPercentBp !== percentBp
    ) {
      n += 1;
    }
  }
  return n;
}
