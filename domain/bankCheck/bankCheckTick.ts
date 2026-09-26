/**
 * Which transaction carries the green tick because of a saved bank day.
 *
 * A matching day ticks the **top transaction of that same calendar day** on
 * that account only. The top row is the one the account list already shows
 * first: later time above earlier time; a row with no time sits at the bottom
 * of the day. Nothing is stored on the transaction — the tick is read from the
 * saved day plus the same balance the account screen already shows, so
 * deleting the day (or an edit that stops matching) simply removes the reason.
 */

import {
  balanceMinorThroughDate,
  sortLedgerInputs,
  type LedgerDeltaInput,
} from '@/domain/money';

/** A saved bank day. Storage owns one row per account per calendar day. */
export type BankCheckDayAmount = {
  checkDate: string;
  amountMinor: number;
};

/**
 * Top row of each calendar day, same order as the account list sections.
 * Ledger order is ascending, so the last row seen for a date is the latest
 * time that day — the first row of that day’s section on screen.
 */
export function topTransactionIdByDate(
  deltas: readonly LedgerDeltaInput[],
): Map<string, string> {
  const ordered = sortLedgerInputs(deltas);
  const topByDate = new Map<string, string>();
  for (const row of ordered) {
    topByDate.set(row.transactionDate, row.id);
  }
  return topByDate;
}

/**
 * Transaction ids that show the Bank check tick on this account.
 *
 * A day contributes its top transaction only when the app balance through
 * that day equals the saved amount. Days are unioned, so a tick stays while
 * any matching day still points at it and a day with no transaction ticks
 * nothing.
 */
export function bankCheckTickTransactionIds(args: {
  openingBalanceMinor: number;
  accountId: string;
  deltas: readonly LedgerDeltaInput[];
  bankDays: readonly BankCheckDayAmount[];
}): Set<string> {
  const ticked = new Set<string>();
  if (args.bankDays.length === 0 || args.deltas.length === 0) return ticked;

  const topByDate = topTransactionIdByDate(args.deltas);
  for (const day of args.bankDays) {
    const topId = topByDate.get(day.checkDate);
    if (!topId) continue;
    const appBalanceMinor = balanceMinorThroughDate(
      args.openingBalanceMinor,
      args.deltas,
      args.accountId,
      day.checkDate,
    );
    if (appBalanceMinor === day.amountMinor) ticked.add(topId);
  }
  return ticked;
}

/**
 * The row shows the existing green tick when either reason applies:
 * the owner’s own tick, or this account’s Bank check tick.
 */
export function showsReconciledTick(
  handTick: boolean,
  bankCheckTick: boolean,
): boolean {
  return handTick || bankCheckTick;
}
