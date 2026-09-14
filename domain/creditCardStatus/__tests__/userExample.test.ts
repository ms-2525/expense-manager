/**
 * Exact user two-cycle example (cycle day 13, grace 20).
 */
import { buildCreditCardStatus } from '../buildCreditCardStatus';
import type {
  CreditCardStatusAccountInput,
  CreditCardStatusTxInput,
} from '../types';

const CARD = 'card-1';

// Grace 18 → statement 13 Feb due 3 Mar (matches user example dates).
const account: CreditCardStatusAccountInput = {
  id: CARD,
  name: 'Test',
  icon: null,
  isArchived: false,
  openingBalanceMinor: 0,
  openingAsOfDate: '2026-01-01',
  creditLimitMinor: null,
  billingCycleDay: 13,
  paymentDueDay: 18,
};

function purchase(id: string, date: string, major: number): CreditCardStatusTxInput {
  return {
    id,
    transactionDate: date,
    type: 'expense',
    expenseAmountMinor: major * 100,
    incomeAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: CARD,
    inflowAccountId: null,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

function payment(id: string, date: string, major: number): CreditCardStatusTxInput {
  return {
    id,
    transactionDate: date,
    type: 'transfer',
    expenseAmountMinor: 0,
    incomeAmountMinor: 0,
    transferAmountMinor: major * 100,
    outflowAccountId: 'bank',
    inflowAccountId: CARD,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

function refund(id: string, date: string, major: number): CreditCardStatusTxInput {
  return {
    id,
    transactionDate: date,
    type: 'expense',
    expenseAmountMinor: -major * 100,
    incomeAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: CARD,
    inflowAccountId: null,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
  };
}

describe('user two-cycle example', () => {
  it('matches statement A and B maths', () => {
    // Cycle A: 14 Jan–13 Feb, due 3 Mar
    // Cycle B: 14 Feb–13 Mar, due 2 Apr (13 Mar + 20)
    const txs = [
      purchase('p1', '2026-01-20', 5_000),
      purchase('p2', '2026-02-05', 2_000),
      payment('pay', '2026-02-20', 3_000), // A paid, not B charges
      purchase('p3', '2026-02-28', 1_000),
      refund('ref', '2026-03-05', 500), // after A due → B charges net
      purchase('p4', '2026-03-10', 2_000),
    ];
    const r = buildCreditCardStatus(account, txs, '2026-03-20');

    const a = r.cycles.find((c) => c.periodEndIso === '2026-02-13' && !c.isOpen)!;
    const b = r.cycles.find((c) => c.periodEndIso === '2026-03-13' && !c.isOpen)!;

    expect(a.periodStartIso).toBe('2026-01-14');
    expect(a.dueDateIso).toBe('2026-03-03');
    expect(a.cfMinor).toBe(0);
    expect(a.activityMinor).toBe(7_000_00);
    expect(a.dueMinor).toBe(7_000_00);
    expect(a.paidMinor).toBe(3_000_00);
    expect(a.pendingMinor).toBe(4_000_00);

    expect(b.cfMinor).toBe(4_000_00);
    expect(b.activityMinor).toBe(2_500_00);
    expect(b.dueMinor).toBe(6_500_00);
    expect(b.paidMinor).toBe(0);
    expect(b.pendingMinor).toBe(6_500_00);
  });
});

