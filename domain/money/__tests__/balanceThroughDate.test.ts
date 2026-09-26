import { balanceMinorThroughDate } from '@/domain/money/balanceThroughDate';
import {
  computeRunningBalances,
  type LedgerDeltaInput,
} from '@/domain/money/runningBalance';

function delta(
  partial: Pick<LedgerDeltaInput, 'id' | 'transactionDate' | 'type'> &
    Partial<LedgerDeltaInput>,
): LedgerDeltaInput {
  return {
    transactionTime: null,
    sortKey: 1,
    createdAt: `${partial.transactionDate}T00:00:00.000Z`,
    incomeAmountMinor: 0,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: null,
    ...partial,
  };
}

describe('balanceMinorThroughDate', () => {
  it('uses the same engine as the account screen, including a negative card', () => {
    const opening = -50_000;
    const spend = delta({
      id: 'spend',
      transactionDate: '2026-08-15',
      type: 'expense',
      expenseAmountMinor: 10_000,
      outflowAccountId: 'card',
    });
    const later = delta({
      id: 'later',
      transactionDate: '2026-08-20',
      type: 'expense',
      expenseAmountMinor: 1,
      outflowAccountId: 'card',
    });

    const through = balanceMinorThroughDate(
      opening,
      [spend, later],
      'card',
      '2026-08-15',
    );
    const screen = computeRunningBalances(opening, 'card', [spend]);

    expect(through).toBe(screen.currentBalanceMinor);
    expect(through).toBe(-60_000);
  });

  it.each([
    ['opening only', 40_000, [] as LedgerDeltaInput[], '2026-08-01', 40_000],
    [
      'day of opening includes that day’s transaction',
      40_000,
      [
        delta({
          id: 'in',
          transactionDate: '2026-08-01',
          type: 'income',
          incomeAmountMinor: 500,
          inflowAccountId: 'bank',
        }),
      ],
      '2026-08-01',
      40_500,
    ],
    [
      'a later day is left out',
      0,
      [
        delta({
          id: 'early',
          transactionDate: '2026-08-01',
          type: 'income',
          incomeAmountMinor: 100,
          inflowAccountId: 'bank',
        }),
        delta({
          id: 'late',
          transactionDate: '2026-08-02',
          type: 'income',
          incomeAmountMinor: 999,
          inflowAccountId: 'bank',
        }),
      ],
      '2026-08-01',
      100,
    ],
    ['zero opening and no transactions', 0, [], '2026-08-01', 0],
    [
      'one paise',
      0,
      [
        delta({
          id: 'p',
          transactionDate: '2026-08-01',
          type: 'income',
          incomeAmountMinor: 1,
          inflowAccountId: 'bank',
        }),
      ],
      '2026-08-01',
      1,
    ],
  ])('%s', (_name, opening, deltas, through, expected) => {
    expect(balanceMinorThroughDate(opening, deltas, 'bank', through)).toBe(
      expected,
    );
    expect(
      computeRunningBalances(
        opening,
        'bank',
        deltas.filter((row) => row.transactionDate <= through),
      ).currentBalanceMinor,
    ).toBe(expected);
  });

  it('rejects a date that is not YYYY-MM-DD', () => {
    expect(() => balanceMinorThroughDate(0, [], 'bank', '31-08-2026')).toThrow();
  });
});
