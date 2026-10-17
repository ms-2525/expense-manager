import { balanceMinorThroughDate, type LedgerDeltaInput } from '@/domain/money';

import {
  bankCheckTickTransactionIds,
  showsReconciledTick,
  topTransactionIdByDate,
} from '../bankCheckTick';

function delta(
  partial: Partial<LedgerDeltaInput> & Pick<LedgerDeltaInput, 'id'>,
): LedgerDeltaInput {
  return {
    transactionDate: '2026-08-10',
    transactionTime: null,
    sortKey: 1,
    createdAt: '2026-08-10T00:00:00.000Z',
    type: 'expense',
    incomeAmountMinor: 0,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: 'bank',
    inflowAccountId: null,
    ...partial,
  };
}

function expenseOn(
  id: string,
  transactionDate: string,
  amountMinor: number,
  extra: Partial<LedgerDeltaInput> = {},
): LedgerDeltaInput {
  return delta({
    id,
    transactionDate,
    expenseAmountMinor: amountMinor,
    ...extra,
  });
}

describe('topTransactionIdByDate', () => {
  it('puts the later time above the earlier time on the same day', () => {
    const top = topTransactionIdByDate([
      delta({
        id: 'early',
        transactionTime: '09:00',
        expenseAmountMinor: 100,
      }),
      delta({
        id: 'late',
        transactionTime: '18:30',
        expenseAmountMinor: 200,
      }),
    ]);
    expect(top.get('2026-08-10')).toBe('late');
  });

  it('keeps a row with no time at the bottom of its day', () => {
    const top = topTransactionIdByDate([
      delta({ id: 'no-time', transactionTime: null, expenseAmountMinor: 100 }),
      delta({
        id: 'timed',
        transactionTime: '07:15',
        expenseAmountMinor: 200,
      }),
    ]);
    expect(top.get('2026-08-10')).toBe('timed');
  });

  it('uses a no-time row as the top when it is the only row that day', () => {
    const top = topTransactionIdByDate([
      delta({ id: 'only', transactionTime: null, expenseAmountMinor: 100 }),
    ]);
    expect(top.get('2026-08-10')).toBe('only');
  });

  it('breaks a same-time tie the way the ledger does (sort key, then created)', () => {
    const top = topTransactionIdByDate([
      delta({ id: 'first', transactionTime: '10:00', sortKey: 1 }),
      delta({
        id: 'second',
        transactionTime: '10:00',
        sortKey: 2,
        createdAt: '2026-08-10T00:00:01.000Z',
      }),
    ]);
    expect(top.get('2026-08-10')).toBe('second');
  });

  it('gives every calendar day its own top', () => {
    const top = topTransactionIdByDate([
      expenseOn('a1', '2026-08-10', 100),
      expenseOn('b1', '2026-08-12', 200),
      expenseOn('a2', '2026-08-10', 300, { transactionTime: '20:00' }),
    ]);
    expect([...top.entries()].sort()).toEqual([
      ['2026-08-10', 'a2'],
      ['2026-08-12', 'b1'],
    ]);
  });
});

describe('bankCheckTickTransactionIds', () => {
  const opening = 100_000;

  it('ticks only the top row of the matching day, not the row under it', () => {
    const deltas = [
      delta({
        id: 'early',
        transactionTime: '09:00',
        expenseAmountMinor: 10_000,
      }),
      delta({
        id: 'late',
        transactionTime: '18:00',
        expenseAmountMinor: 20_000,
      }),
    ];
    // 100000 − 10000 − 20000 = 70000
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-08-10', amountMinor: 70_000 }],
    });
    expect([...ticked]).toEqual(['late']);
  });

  it('does not tick earlier days just because they fall before the bank date', () => {
    const deltas = [
      expenseOn('older', '2026-08-05', 5_000),
      expenseOn('day-top', '2026-08-10', 10_000),
    ];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-08-10', amountMinor: 85_000 }],
    });
    expect([...ticked]).toEqual(['day-top']);
  });

  it('ticks the latest earlier day’s top row when the bank day has no transaction', () => {
    const deltas = [
      expenseOn('older-early', '2026-08-05', 1_000, { transactionTime: '09:00' }),
      expenseOn('older-late', '2026-08-05', 4_000, { transactionTime: '18:00' }),
    ];
    // 100000 − 1000 − 4000 = 95000 through 2026-08-09.
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-08-09', amountMinor: 95_000 }],
    });
    expect([...ticked]).toEqual(['older-late']);
  });

  it.each([94_999, 95_001])(
    'ticks nothing when an empty bank day is off by one paisa (%s)',
    (amountMinor) => {
      const deltas = [expenseOn('older', '2026-08-05', 5_000)];
      const ticked = bankCheckTickTransactionIds({
        openingBalanceMinor: opening,
        accountId: 'bank',
        deltas,
        bankDays: [{ checkDate: '2026-08-09', amountMinor }],
      });
      expect([...ticked]).toEqual([]);
    },
  );

  it.each([
    ['zero', 100_000, 0],
    ['negative', 150_000, -50_000],
  ] as const)(
    'ticks the earlier row when the empty bank day closes at %s',
    (_label, expenseMinor, closingMinor) => {
      const deltas = [expenseOn('oct10', '2026-10-10', expenseMinor)];
      const ticked = bankCheckTickTransactionIds({
        openingBalanceMinor: opening,
        accountId: 'bank',
        deltas,
        bankDays: [{ checkDate: '2026-10-17', amountMinor: closingMinor }],
      });
      expect([...ticked]).toEqual(['oct10']);
    },
  );

  it('keeps 10 Oct ticked from a 17 Oct bank day and leaves 20 Oct unticked', () => {
    const deltas = [
      expenseOn('oct10', '2026-10-10', 10_000),
      expenseOn('oct20', '2026-10-20', 1_000),
    ];
    // Through 17 Oct the balance is still 90000. 20 Oct is after the bank day.
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-10-17', amountMinor: 90_000 }],
    });
    expect([...ticked]).toEqual(['oct10']);
  });

  it('leaves the later row unticked when its closing balance equals the bank amount', () => {
    const deltas = [
      expenseOn('oct10', '2026-10-10', 10_000),
      expenseOn('oct20-out', '2026-10-20', 5_000, { transactionTime: '09:00' }),
      delta({
        id: 'oct20-in',
        transactionDate: '2026-10-20',
        transactionTime: '18:00',
        type: 'income',
        incomeAmountMinor: 5_000,
        expenseAmountMinor: 0,
        outflowAccountId: null,
        inflowAccountId: 'bank',
      }),
    ];
    // 20 Oct closes back at 90000, the same figure saved for 17 Oct.
    expect(balanceMinorThroughDate(opening, deltas, 'bank', '2026-10-17')).toBe(
      90_000,
    );
    expect(balanceMinorThroughDate(opening, deltas, 'bank', '2026-10-20')).toBe(
      90_000,
    );
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-10-17', amountMinor: 90_000 }],
    });
    expect([...ticked]).toEqual(['oct10']);
  });

  it('ticks the latest of several earlier days, not an older one', () => {
    const deltas = [
      expenseOn('oct1', '2026-10-01', 5_000),
      expenseOn('oct10-early', '2026-10-10', 4_000, { transactionTime: '09:00' }),
      expenseOn('oct10-late', '2026-10-10', 6_000, { transactionTime: '18:00' }),
    ];
    // 100000 − 5000 − 4000 − 6000 = 85000 through 17 Oct.
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-10-17', amountMinor: 85_000 }],
    });
    expect([...ticked]).toEqual(['oct10-late']);
  });

  it('ticks the latest day on or before a quiet bank day, not a transaction after it', () => {
    const deltas = [
      expenseOn('oct1', '2026-10-01', 5_000),
      expenseOn('oct20', '2026-10-20', 10_000),
    ];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-10-15', amountMinor: 95_000 }],
    });
    expect([...ticked]).toEqual(['oct1']);
  });

  it('ticks nothing when the bank day is before every transaction', () => {
    const deltas = [expenseOn('oct10', '2026-10-10', 10_000)];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-10-01', amountMinor: opening }],
    });
    expect([...ticked]).toEqual([]);
  });

  it('drops the earlier tick when a transaction on or before the bank day changes the balance', () => {
    const deltas = [
      expenseOn('oct10', '2026-10-10', 10_000),
      expenseOn('oct12', '2026-10-12', 1_000),
    ];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-10-17', amountMinor: 90_000 }],
    });
    expect([...ticked]).toEqual([]);
  });

  it('moves the tick onto the bank day once that day has its own transaction', () => {
    const bankDays = [{ checkDate: '2026-10-17', amountMinor: 90_000 }];
    const before = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas: [expenseOn('oct10', '2026-10-10', 10_000)],
      bankDays,
    });
    expect([...before]).toEqual(['oct10']);

    const after = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas: [
        expenseOn('oct10', '2026-10-10', 10_000),
        expenseOn('oct17', '2026-10-17', 0),
      ],
      bankDays,
    });
    expect([...after]).toEqual(['oct17']);
  });

  it('ticks the earlier row once when two empty days both match it', () => {
    const deltas = [expenseOn('oct10', '2026-10-10', 10_000)];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [
        { checkDate: '2026-10-17', amountMinor: 90_000 },
        { checkDate: '2026-10-18', amountMinor: 90_000 },
      ],
    });
    expect([...ticked]).toEqual(['oct10']);
  });

  it('keeps the earlier tick when one empty day matches and another does not', () => {
    const deltas = [expenseOn('oct10', '2026-10-10', 10_000)];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [
        { checkDate: '2026-10-17', amountMinor: 1 },
        { checkDate: '2026-10-18', amountMinor: 90_000 },
      ],
    });
    expect([...ticked]).toEqual(['oct10']);
  });

  it('ticks an earlier transfer only on the account whose later day matches', () => {
    const transfer = delta({
      id: 'shared-transfer',
      transactionDate: '2026-10-10',
      type: 'transfer',
      transferAmountMinor: 50_000,
      outflowAccountId: 'bank',
      inflowAccountId: 'cash',
      expenseAmountMinor: 0,
    });
    const bankTick = bankCheckTickTransactionIds({
      openingBalanceMinor: 100_000,
      accountId: 'bank',
      deltas: [transfer],
      bankDays: [{ checkDate: '2026-10-17', amountMinor: 50_000 }],
    });
    expect([...bankTick]).toEqual(['shared-transfer']);

    const cashTick = bankCheckTickTransactionIds({
      openingBalanceMinor: 20_000,
      accountId: 'cash',
      deltas: [transfer],
      bankDays: [{ checkDate: '2026-10-17', amountMinor: 50_000 }],
    });
    expect([...cashTick]).toEqual([]);
  });

  it.each([
    ['app is more', 70_001],
    ['app is less', 69_999],
  ])('ticks nothing when %s', (_label, amountMinor) => {
    const deltas = [expenseOn('only', '2026-08-10', 30_000)];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-08-10', amountMinor }],
    });
    expect([...ticked]).toEqual([]);
  });

  it('matches paise exactly', () => {
    const deltas = [expenseOn('only', '2026-08-10', 1)];
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: 100,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-08-10', amountMinor: 99 }],
    });
    expect([...ticked]).toEqual(['only']);
  });

  it('ticks a transfer only on the account whose day matched', () => {
    const transfer = delta({
      id: 'shared-transfer',
      type: 'transfer',
      transferAmountMinor: 50_000,
      outflowAccountId: 'bank',
      inflowAccountId: 'cash',
      expenseAmountMinor: 0,
    });
    // Bank: 100000 − 50000 = 50000 (the checked day).
    const bankTick = bankCheckTickTransactionIds({
      openingBalanceMinor: 100_000,
      accountId: 'bank',
      deltas: [transfer],
      bankDays: [{ checkDate: '2026-08-10', amountMinor: 50_000 }],
    });
    expect([...bankTick]).toEqual(['shared-transfer']);

    // Cash: 20000 + 50000 = 70000 ≠ 50000, so the same day does not tick there.
    const cashTick = bankCheckTickTransactionIds({
      openingBalanceMinor: 20_000,
      accountId: 'cash',
      deltas: [transfer],
      bankDays: [{ checkDate: '2026-08-10', amountMinor: 50_000 }],
    });
    expect([...cashTick]).toEqual([]);
  });

  it('keeps the tick while any saved day that points at the row still matches', () => {
    const deltas = [expenseOn('only', '2026-08-10', 30_000)];
    const both = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      // Two entries on one day is the union guard: one stale, one matching.
      bankDays: [
        { checkDate: '2026-08-10', amountMinor: 999 },
        { checkDate: '2026-08-10', amountMinor: 70_000 },
      ],
    });
    expect([...both]).toEqual(['only']);
    const stale = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [{ checkDate: '2026-08-10', amountMinor: 999 }],
    });
    expect([...stale]).toEqual([]);
  });

  it('ticks the top of each matching day across several days', () => {
    const deltas = [
      expenseOn('aug10', '2026-08-10', 10_000),
      expenseOn('aug12', '2026-08-12', 20_000),
    ];
    // Aug 10: 100000 − 10000 = 90000. Aug 12: 90000 − 20000 = 70000.
    const ticked = bankCheckTickTransactionIds({
      openingBalanceMinor: opening,
      accountId: 'bank',
      deltas,
      bankDays: [
        { checkDate: '2026-08-10', amountMinor: 90_000 },
        { checkDate: '2026-08-12', amountMinor: 70_000 },
      ],
    });
    expect([...ticked].sort()).toEqual(['aug10', 'aug12']);
  });

  it('returns nothing with no saved days or no transactions', () => {
    expect(
      bankCheckTickTransactionIds({
        openingBalanceMinor: opening,
        accountId: 'bank',
        deltas: [expenseOn('only', '2026-08-10', 10_000)],
        bankDays: [],
      }).size,
    ).toBe(0);
    expect(
      bankCheckTickTransactionIds({
        openingBalanceMinor: opening,
        accountId: 'bank',
        deltas: [],
        bankDays: [{ checkDate: '2026-08-10', amountMinor: opening }],
      }).size,
    ).toBe(0);
  });
});

describe('showsReconciledTick', () => {
  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
    [true, true, true],
  ] as const)('hand %s + bank %s shows %s', (handTick, bankTick, shown) => {
    expect(showsReconciledTick(handTick, bankTick)).toBe(shown);
  });
});
