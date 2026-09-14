/**
 * Credit-card status engine: windows → cycleMath → status presentation → hub.
 */

import {
  buildStatementWindowsFromHistory,
  calendarDaysFromToday,
  type StatementWindow,
} from '@/domain/dates';
import { signedCashbackAmountMinor } from '@/domain/money';

import { classifyCardTx, creditMagnitude } from './classify';
import {
  computeCycleMoney,
  outstandingFromTxs,
  type CycleWindows,
} from './cycleMath';
import {
  applyClosedCycleStatusPresentation,
  isSettledForStatus,
  type PaymentEvent,
} from './statusPresentation';
import type {
  CoveredByPrior,
  CreditCardCycleSnapshot,
  CreditCardHubFields,
  CreditCardStatusAccountInput,
  CreditCardStatusResult,
  CreditCardStatusTxInput,
  HubLastStatus,
} from './types';

function minIso(a: string, b: string): string {
  return a <= b ? a : b;
}

function sumCashback(
  txs: readonly CreditCardStatusTxInput[],
  accountId: string,
  start: string,
  end: string,
  todayIso: string,
  capToday: boolean,
): number {
  let s = 0;
  for (const tx of txs) {
    if (tx.transactionDate < start || tx.transactionDate > end) continue;
    if (capToday && tx.transactionDate > todayIso) continue;
    const onCard =
      (tx.type === 'expense' && tx.outflowAccountId === accountId) ||
      (tx.type === 'income' && tx.inflowAccountId === accountId) ||
      (tx.type === 'transfer' &&
        (tx.outflowAccountId === accountId ||
          tx.inflowAccountId === accountId));
    if (!onCard) continue;
    const amount =
      tx.type === 'expense'
        ? tx.expenseAmountMinor
        : tx.type === 'income'
          ? tx.incomeAmountMinor
          : tx.transferAmountMinor;
    s += signedCashbackAmountMinor(
      amount,
      tx.cashbackPercentBp,
      tx.type,
      tx.rewardPointValuePaise,
    );
  }
  return s;
}

function hubLastStatus(
  dueIso: string,
  todayIso: string,
  pendingMinor: number,
  presentationSettled?: boolean,
): HubLastStatus {
  if (presentationSettled || isSettledForStatus(pendingMinor)) {
    return { kind: 'paid' };
  }
  const days = calendarDaysFromToday(dueIso, todayIso);
  if (days < 0) return { kind: 'overdue', days: -days };
  return { kind: 'due_in', days };
}

function collectCredits(
  txs: readonly CreditCardStatusTxInput[],
  accountId: string,
): PaymentEvent[] {
  const out: PaymentEvent[] = [];
  for (const tx of txs) {
    if (classifyCardTx(tx, accountId) !== 'credit') continue;
    const mag = creditMagnitude(tx, accountId);
    if (mag <= 0) continue;
    out.push({ date: tx.transactionDate, amountMinor: mag, id: tx.id });
  }
  return out;
}

function closedWindows(
  w: StatementWindow,
  prevDueIso: string | null,
): CycleWindows {
  return {
    periodStartIso: w.startIso,
    activityEndIso: w.closeIso,
    closeIso: w.closeIso,
    dueIso: w.dueIso,
    prevDueIso,
    isOpen: false,
  };
}

function coveredByPriorNote(
  cf: number,
  charges: number,
  pending: number,
  paid: number,
  closeIso: string,
): CoveredByPrior | null {
  if (cf < 0 && charges > 0 && pending < 0 && paid === 0) {
    return {
      paymentDateIso: closeIso,
      paymentId: 'credit',
      note: 'Covered by payment(s) from last cycle',
    };
  }
  return null;
}

export function buildCreditCardStatus(
  account: CreditCardStatusAccountInput,
  txs: readonly CreditCardStatusTxInput[],
  todayIso: string,
): CreditCardStatusResult {
  const openingOutstanding = -account.openingBalanceMinor;
  const outstandingMinor = outstandingFromTxs(
    openingOutstanding,
    txs,
    account.id,
  );
  const outstandingDisplayMinor = -outstandingMinor;
  const limit =
    account.creditLimitMinor == null
      ? null
      : {
          totalMinor: account.creditLimitMinor,
          usedMinor: outstandingMinor,
          availableMinor: account.creditLimitMinor - outstandingMinor,
        };

  if (account.billingCycleDay == null || account.paymentDueDay == null) {
    return {
      incomplete: true,
      outstandingMinor,
      outstandingDisplayMinor,
      hub: {
        accountId: account.id,
        name: account.name,
        icon: account.icon,
        archived: account.isArchived,
        incomplete: true,
        outstandingMinor,
        outstandingDisplayMinor,
        current: null,
        last: null,
        limit,
      },
      cycles: [],
    };
  }

  let historyFrom = account.openingAsOfDate;
  for (const tx of txs) {
    if (tx.transactionDate < historyFrom) historyFrom = tx.transactionDate;
  }

  const windows = buildStatementWindowsFromHistory(
    todayIso,
    account.billingCycleDay,
    account.paymentDueDay,
    historyFrom,
  );
  const open = windows[0]!;
  const closedOldestFirst = windows
    .filter((w) => !w.isOpen)
    .slice()
    .reverse();

  let cf = openingOutstanding;
  let prevDue: string | null = null;

  type Built = {
    w: StatementWindow;
    cfMinor: number;
    activityMinor: number;
    dueMinor: number;
    paidMinor: number;
    pendingMinor: number;
    cashbackMinor: number;
    lastPaymentDateIso: string | null;
    coveredByPrior: CoveredByPrior | null;
  };

  const closedBuilt: Built[] = [];
  for (const w of closedOldestFirst) {
    const money = computeCycleMoney(
      txs,
      account.id,
      closedWindows(w, prevDue),
    );
    const dueMinor = cf + money.chargesMinor;
    const pendingMinor = dueMinor - money.paidMinor;
    closedBuilt.push({
      w,
      cfMinor: cf,
      activityMinor: money.chargesMinor,
      dueMinor,
      paidMinor: money.paidMinor,
      pendingMinor,
      cashbackMinor: sumCashback(
        txs,
        account.id,
        w.startIso,
        w.closeIso,
        todayIso,
        false,
      ),
      lastPaymentDateIso: money.lastPayDateIso,
      coveredByPrior: coveredByPriorNote(
        cf,
        money.chargesMinor,
        pendingMinor,
        money.paidMinor,
        w.closeIso,
      ),
    });
    cf = pendingMinor;
    prevDue = w.dueIso;
  }

  const openEnd = minIso(open.closeIso, todayIso);
  const openMoney = computeCycleMoney(txs, account.id, {
    periodStartIso: open.startIso,
    activityEndIso: openEnd,
    closeIso: open.closeIso,
    dueIso: open.dueIso,
    prevDueIso: prevDue,
    isOpen: true,
  });
  const openDue = cf + openMoney.chargesMinor;

  const openCycle: CreditCardCycleSnapshot = {
    id: `open:${open.closeIso}`,
    color: 'blue',
    isOpen: true,
    periodStartIso: open.startIso,
    periodEndIso: open.closeIso,
    statementDateIso: open.closeIso,
    dueDateIso: open.dueIso,
    cfMinor: cf,
    activityMinor: openMoney.chargesMinor,
    dueMinor: openDue,
    paidMinor: null,
    pendingMinor: null,
    balancePositionMinor: openDue - openMoney.paidMinor,
    cashbackMinor: sumCashback(
      txs,
      account.id,
      open.startIso,
      open.closeIso,
      todayIso,
      true,
    ),
    lastPaymentDateIso: openMoney.lastPayDateIso,
    fullyPaidDateIso: null,
    paidLate: false,
    lateByDays: null,
    daysPending: null,
    daysPendingKind: null,
    statementDays: calendarDaysFromToday(open.closeIso, todayIso),
    dueDays: calendarDaysFromToday(open.dueIso, todayIso),
    coveredByPrior: null,
  };

  const statusOut = applyClosedCycleStatusPresentation(
    closedBuilt.map((c) => ({
      closeIso: c.w.closeIso,
      dueIso: c.w.dueIso,
      dueMinor: c.dueMinor,
      pendingMinor: c.pendingMinor,
      lastPaymentDateIso: c.lastPaymentDateIso,
    })),
    collectCredits(txs, account.id),
    todayIso,
  );

  const closedCycles: CreditCardCycleSnapshot[] = [];
  for (let i = closedBuilt.length - 1; i >= 0; i--) {
    const c = closedBuilt[i]!;
    const st = statusOut[i]!;
    const { w } = c;
    closedCycles.push({
      id: `closed:${w.closeIso}`,
      color: st.color,
      isOpen: false,
      periodStartIso: w.startIso,
      periodEndIso: w.closeIso,
      statementDateIso: w.closeIso,
      dueDateIso: w.dueIso,
      cfMinor: c.cfMinor,
      activityMinor: c.activityMinor,
      dueMinor: c.dueMinor,
      paidMinor: c.paidMinor,
      pendingMinor: c.pendingMinor,
      balancePositionMinor: null,
      cashbackMinor: c.cashbackMinor,
      lastPaymentDateIso: c.lastPaymentDateIso,
      fullyPaidDateIso: st.fullyPaidDateIso,
      paidLate: st.paidLate,
      lateByDays: st.lateByDays,
      daysPending: st.daysPending,
      daysPendingKind: st.daysPendingKind,
      statementDays: null,
      dueDays: null,
      coveredByPrior: c.coveredByPrior,
    });
  }

  const lastClosed = closedCycles[0] ?? null;

  return {
    incomplete: false,
    outstandingMinor,
    outstandingDisplayMinor,
    hub: {
      accountId: account.id,
      name: account.name,
      icon: account.icon,
      archived: account.isArchived,
      incomplete: false,
      outstandingMinor,
      outstandingDisplayMinor,
      current: {
        periodStartIso: open.startIso,
        periodEndIso: open.closeIso,
        statementDateIso: open.closeIso,
        statementDays: calendarDaysFromToday(open.closeIso, todayIso),
        dueDateIso: open.dueIso,
        dueDays: calendarDaysFromToday(open.dueIso, todayIso),
      },
      last: lastClosed
        ? {
            periodStartIso: lastClosed.periodStartIso,
            periodEndIso: lastClosed.periodEndIso,
            statementDateIso: lastClosed.statementDateIso,
            statementDays: calendarDaysFromToday(
              lastClosed.statementDateIso,
              todayIso,
            ),
            dueDateIso: lastClosed.dueDateIso,
            dueMinor: lastClosed.dueMinor,
            paidMinor: lastClosed.paidMinor ?? 0,
            pendingMinor: lastClosed.pendingMinor ?? 0,
            status: hubLastStatus(
              lastClosed.dueDateIso,
              todayIso,
              lastClosed.pendingMinor ?? 0,
              lastClosed.color === 'green',
            ),
          }
        : null,
      limit,
    },
    cycles: [openCycle, ...closedCycles],
  };
}
