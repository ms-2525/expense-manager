import { buildExportRunningBalanceMaps } from '../exportRunningBalances';
import type { LedgerDeltaInput } from '@/domain/money';

function delta(
  over: Partial<LedgerDeltaInput> & Pick<LedgerDeltaInput, 'id' | 'type'>,
): LedgerDeltaInput {
  return {
    transactionDate: '2026-07-01',
    transactionTime: null,
    sortKey: 0,
    createdAt: '2026-07-01T00:00:00.000Z',
    incomeAmountMinor: 0,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: null,
    ...over,
  };
}

describe('buildExportRunningBalanceMaps', () => {
  it('fills outflow balance for expense and both sides for transfer', () => {
    const cash = 'acc-cash';
    const bank = 'acc-bank';
    const rows = [
      delta({
        id: 'e1',
        type: 'expense',
        expenseAmountMinor: 10_000,
        outflowAccountId: cash,
        sortKey: 1,
      }),
      delta({
        id: 't1',
        type: 'transfer',
        transferAmountMinor: 5000,
        outflowAccountId: bank,
        inflowAccountId: cash,
        transactionDate: '2026-07-02',
        sortKey: 1,
      }),
    ];

    const maps = buildExportRunningBalanceMaps(
      [
        { id: cash, openingBalanceMinor: 50_000, isCreditCard: false },
        { id: bank, openingBalanceMinor: 100_000, isCreditCard: false },
      ],
      rows,
    );

    // Cash: 50000 - 10000 = 40000 after expense
    expect(maps.outflowBalanceAfterMinor.get('e1')).toBe(40_000);
    expect(maps.inflowBalanceAfterMinor.get('e1')).toBeUndefined();

    // Transfer: bank 100000-5000=95000 outflow; cash 40000+5000=45000 inflow
    expect(maps.outflowBalanceAfterMinor.get('t1')).toBe(95_000);
    expect(maps.inflowBalanceAfterMinor.get('t1')).toBe(45_000);

    expect(maps.currentBalanceByAccountId.get(cash)).toBe(45_000);
    expect(maps.currentBalanceByAccountId.get(bank)).toBe(95_000);
  });
});
