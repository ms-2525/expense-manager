import { computeCycleMoney, type CycleWindows } from '../cycleMath';
import type { CreditCardStatusTxInput } from '../types';

const CARD = 'card-1';

function expense(date: string, amount: number): CreditCardStatusTxInput {
  return {
    id: date + amount,
    transactionDate: date,
    type: 'expense',
    expenseAmountMinor: amount,
    incomeAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: CARD,
    inflowAccountId: null,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

function transferIn(date: string, amount: number): CreditCardStatusTxInput {
  return {
    id: 't' + date,
    transactionDate: date,
    type: 'transfer',
    expenseAmountMinor: 0,
    incomeAmountMinor: 0,
    transferAmountMinor: amount,
    outflowAccountId: 'bank',
    inflowAccountId: CARD,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

function income(date: string, amount: number): CreditCardStatusTxInput {
  return {
    id: 'i' + date + amount,
    transactionDate: date,
    type: 'income',
    expenseAmountMinor: 0,
    incomeAmountMinor: amount,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: CARD,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

function closed(
  start: string,
  close: string,
  due: string,
  prevDue: string | null,
): CycleWindows {
  return {
    periodStartIso: start,
    activityEndIso: close,
    closeIso: close,
    dueIso: due,
    prevDueIso: prevDue,
    isOpen: false,
  };
}

describe('computeCycleMoney', () => {
  it('A: charges in period, paid in (close, due]', () => {
    const txs = [
      expense('2026-01-20', 5_000_00),
      expense('2026-02-05', 2_000_00),
      transferIn('2026-02-20', 3_000_00),
    ];
    const m = computeCycleMoney(
      txs,
      CARD,
      closed('2026-01-14', '2026-02-13', '2026-03-05', null),
    );
    expect(m.chargesMinor).toBe(7_000_00);
    expect(m.paidMinor).toBe(3_000_00);
  });

  it('B: prior grace credit not in charges; post-due credit nets charges', () => {
    const txs = [
      transferIn('2026-02-20', 3_000_00),
      expense('2026-02-28', 1_000_00),
      expense('2026-03-05', -500_00),
      expense('2026-03-10', 2_000_00),
    ];
    const m = computeCycleMoney(
      txs,
      CARD,
      closed('2026-02-14', '2026-03-13', '2026-04-02', '2026-03-03'),
    );
    expect(m.chargesMinor).toBe(2_500_00);
    expect(m.paidMinor).toBe(0);
  });

  it('income + is credit; income − is debit', () => {
    const txs = [
      income('2026-01-20', 1_000_00),
      income('2026-01-25', -200_00),
      expense('2026-01-28', 500_00),
    ];
    const m = computeCycleMoney(
      txs,
      CARD,
      closed('2026-01-14', '2026-02-13', '2026-03-05', null),
    );
    expect(m.chargesMinor).toBe(-300_00);
    expect(m.paidMinor).toBe(0);
  });
});
