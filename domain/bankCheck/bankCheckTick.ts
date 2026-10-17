/**
 * Which transaction carries the green tick because of a saved bank day.
 *
 * A matching day ticks one row on that account. When the bank day has a
 * transaction, it is the top row of that day. When it has none, it is the top
 * row of the latest earlier day that has a transaction. A transaction after
 * the bank day does not take the tick. The top row is the one the account list
 * already shows first: later time above earlier time; a row with no time sits
 * at the bottom of the day. Nothing is stored on the transaction — the tick is
 * read from the saved day plus the same balance the account screen already
 * shows, so deleting the day (or an edit that stops matching) simply removes
 * the reason.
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
 * The row a bank day can tick: that day’s top transaction, or the top
 * transaction of the latest earlier day when the bank day itself is empty.
 * A date after the bank day is never chosen. No earlier transaction means
 * there is nothing to tick.
 */
function transactionIdForBankDay(
  topByDate: ReadonlyMap<string, string>,
  checkDate: string,
): string | undefined {
  const sameDay = topByDate.get(checkDate);
  if (sameDay) return sameDay;

  let latestDate: string | undefined;
  for (const date of topByDate.keys()) {
    if (date < checkDate && (latestDate === undefined || date > latestDate)) {
      latestDate = date;
    }
  }
  return latestDate === undefined ? undefined : topByDate.get(latestDate);
}

/**
 * Transaction ids that show the Bank check tick on this account.
 *
 * A day contributes its row only when the app balance through that day equals
 * the saved amount. Days are unioned, so a tick stays while any matching day
 * still points at the row. A bank day before every transaction ticks nothing.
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
    const targetId = transactionIdForBankDay(topByDate, day.checkDate);
    if (!targetId) continue;
    const appBalanceMinor = balanceMinorThroughDate(
      args.openingBalanceMinor,
      args.deltas,
      args.accountId,
      day.checkDate,
    );
    if (appBalanceMinor === day.amountMinor) ticked.add(targetId);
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
