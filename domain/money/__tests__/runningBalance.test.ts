import {
  computeRunningBalances,
  signedDeltaForAccount,
  sortLedgerInputs,
  type LedgerDeltaInput,
} from '../runningBalance';

function tx(
  partial: Partial<LedgerDeltaInput> & Pick<LedgerDeltaInput, 'id' | 'type'>,
): LedgerDeltaInput {
  return {
    transactionDate: '2026-01-10',
    transactionTime: null,
    sortKey: 1,
    createdAt: '2026-01-10T10:00:00.000Z',
    incomeAmountMinor: 0,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: null,
    ...partial,
  };
}

const ASSET = 'asset' as const;
const CARD = 'credit_card' as const;
const A = 'acct-a';
const B = 'acct-b';
const C = 'card-c';

describe('signedDeltaForAccount', () => {
  it('asset: income / expense / transfer in-out', () => {
    expect(
      signedDeltaForAccount(
        tx({
          id: '1',
          type: 'income',
          incomeAmountMinor: 1000,
          inflowAccountId: A,
        }),
        A,
        ASSET,
      ),
    ).toBe(1000);

    expect(
      signedDeltaForAccount(
        tx({
          id: '2',
          type: 'expense',
          expenseAmountMinor: 300,
          outflowAccountId: A,
        }),
        A,
        ASSET,
      ),
    ).toBe(-300);

    expect(
      signedDeltaForAccount(
        tx({
          id: '3',
          type: 'expense',
          expenseAmountMinor: -50,
          outflowAccountId: A,
        }),
        A,
        ASSET,
      ),
    ).toBe(50);

    expect(
      signedDeltaForAccount(
        tx({
          id: '4',
          type: 'transfer',
          transferAmountMinor: 200,
          outflowAccountId: A,
          inflowAccountId: B,
        }),
        A,
        ASSET,
      ),
    ).toBe(-200);

    expect(
      signedDeltaForAccount(
        tx({
          id: '5',
          type: 'transfer',
          transferAmountMinor: 200,
          outflowAccountId: A,
          inflowAccountId: B,
        }),
        B,
        ASSET,
      ),
    ).toBe(200);
  });

  it('card: spend, refund, payment, income reduce outstanding', () => {
    expect(
      signedDeltaForAccount(
        tx({
          id: '1',
          type: 'expense',
          expenseAmountMinor: 500,
          outflowAccountId: C,
        }),
        C,
        CARD,
      ),
    ).toBe(500);

    expect(
      signedDeltaForAccount(
        tx({
          id: '2',
          type: 'expense',
          expenseAmountMinor: -200,
          outflowAccountId: C,
        }),
        C,
        CARD,
      ),
    ).toBe(-200);

    expect(
      signedDeltaForAccount(
        tx({
          id: '3',
          type: 'transfer',
          transferAmountMinor: 1000,
          outflowAccountId: A,
          inflowAccountId: C,
        }),
        C,
        CARD,
      ),
    ).toBe(-1000);

    expect(
      signedDeltaForAccount(
        tx({
          id: '4',
          type: 'income',
          incomeAmountMinor: 100,
          inflowAccountId: C,
        }),
        C,
        CARD,
      ),
    ).toBe(-100);
  });
});

describe('sortLedgerInputs', () => {
  it('orders by date, then time, sort_key, created_at', () => {
    const rows = [
      tx({
        id: 'late',
        type: 'expense',
        transactionDate: '2026-01-11',
        sortKey: 1,
        createdAt: '2026-01-11T09:00:00.000Z',
      }),
      tx({
        id: 'early-b',
        type: 'expense',
        transactionDate: '2026-01-10',
        sortKey: 2,
        createdAt: '2026-01-10T12:00:00.000Z',
      }),
      tx({
        id: 'early-a',
        type: 'expense',
        transactionDate: '2026-01-10',
        sortKey: 1,
        createdAt: '2026-01-10T11:00:00.000Z',
      }),
      tx({
        id: 'same-key-later-created',
        type: 'expense',
        transactionDate: '2026-01-10',
        sortKey: 1,
        createdAt: '2026-01-10T12:00:00.000Z',
      }),
    ];
    expect(sortLedgerInputs(rows).map((r) => r.id)).toEqual([
      'early-a',
      'same-key-later-created',
      'early-b',
      'late',
    ]);
  });
});

describe('computeRunningBalances', () => {
  it('returns opening when no rows', () => {
    const r = computeRunningBalances(1200000, A, ASSET, []);
    expect(r.currentBalanceMinor).toBe(1200000);
    expect(r.lines).toEqual([]);
  });

  it('asset chain: income, expense, refund, transfer', () => {
    const rows = [
      tx({
        id: 'i1',
        type: 'income',
        incomeAmountMinor: 1000,
        inflowAccountId: A,
        sortKey: 1,
      }),
      tx({
        id: 'e1',
        type: 'expense',
        expenseAmountMinor: 300,
        outflowAccountId: A,
        sortKey: 2,
      }),
      tx({
        id: 'r1',
        type: 'expense',
        expenseAmountMinor: -50,
        outflowAccountId: A,
        sortKey: 3,
      }),
      tx({
        id: 't1',
        type: 'transfer',
        transferAmountMinor: 200,
        outflowAccountId: A,
        inflowAccountId: B,
        sortKey: 4,
      }),
    ];
    const r = computeRunningBalances(0, A, ASSET, rows);
    expect(r.lines.map((l) => l.balanceAfterMinor)).toEqual([
      1000, 700, 750, 550,
    ]);
    expect(r.currentBalanceMinor).toBe(550);
  });

  it('card: open 12000; spend 500 → 12500; pay 1000 → 11500; overpay to negative', () => {
    const open = 12000;
    const spend = tx({
      id: 's1',
      type: 'expense',
      expenseAmountMinor: 500,
      outflowAccountId: C,
      sortKey: 1,
    });
    const pay = tx({
      id: 'p1',
      type: 'transfer',
      transferAmountMinor: 1000,
      outflowAccountId: A,
      inflowAccountId: C,
      sortKey: 2,
    });
    const overpay = tx({
      id: 'p2',
      type: 'transfer',
      transferAmountMinor: 12000,
      outflowAccountId: A,
      inflowAccountId: C,
      sortKey: 3,
    });

    const afterSpend = computeRunningBalances(open, C, CARD, [spend]);
    expect(afterSpend.currentBalanceMinor).toBe(12500);

    const afterPay = computeRunningBalances(open, C, CARD, [spend, pay]);
    expect(afterPay.currentBalanceMinor).toBe(11500);

    const afterOver = computeRunningBalances(open, C, CARD, [
      spend,
      pay,
      overpay,
    ]);
    // 11500 - 12000 = -500
    expect(afterOver.currentBalanceMinor).toBe(-500);
  });

  it('mid-chain delete recomputes subsequent balances', () => {
    const a = tx({
      id: 'a',
      type: 'income',
      incomeAmountMinor: 1000,
      inflowAccountId: A,
      sortKey: 1,
    });
    const b = tx({
      id: 'b',
      type: 'expense',
      expenseAmountMinor: 200,
      outflowAccountId: A,
      sortKey: 2,
    });
    const c = tx({
      id: 'c',
      type: 'expense',
      expenseAmountMinor: 100,
      outflowAccountId: A,
      sortKey: 3,
    });

    const full = computeRunningBalances(0, A, ASSET, [a, b, c]);
    expect(full.lines.map((l) => l.balanceAfterMinor)).toEqual([1000, 800, 700]);

    const withoutB = computeRunningBalances(0, A, ASSET, [a, c]);
    expect(withoutB.lines.map((l) => l.balanceAfterMinor)).toEqual([1000, 900]);
    expect(withoutB.currentBalanceMinor).toBe(900);
  });

  it('transfer dual-account: opposite deltas; independent chains', () => {
    const t = tx({
      id: 't',
      type: 'transfer',
      transferAmountMinor: 500,
      outflowAccountId: A,
      inflowAccountId: B,
    });
    const fromA = computeRunningBalances(1000, A, ASSET, [t]);
    const toB = computeRunningBalances(200, B, ASSET, [t]);
    expect(fromA.currentBalanceMinor).toBe(500);
    expect(toB.currentBalanceMinor).toBe(700);
    expect(fromA.lines[0]?.deltaMinor).toBe(-500);
    expect(toB.lines[0]?.deltaMinor).toBe(500);
  });
});
