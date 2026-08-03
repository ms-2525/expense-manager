import { currentBalanceMinor } from '../currentBalance';
import { MoneyFormatError } from '../minorUnits';
import type { LedgerDeltaInput } from '../runningBalance';

function income(id: string, amount: number, accountId: string): LedgerDeltaInput {
  return {
    id,
    transactionDate: '2026-01-10',
    transactionTime: null,
    sortKey: 1,
    createdAt: '2026-01-10T10:00:00.000Z',
    type: 'income',
    incomeAmountMinor: amount,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: accountId,
  };
}

function expense(
  id: string,
  amount: number,
  accountId: string,
): LedgerDeltaInput {
  return {
    id,
    transactionDate: '2026-01-10',
    transactionTime: null,
    sortKey: 1,
    createdAt: '2026-01-10T10:00:00.000Z',
    type: 'expense',
    incomeAmountMinor: 0,
    expenseAmountMinor: amount,
    transferAmountMinor: 0,
    outflowAccountId: accountId,
    inflowAccountId: null,
  };
}

describe('currentBalanceMinor (ticket 05)', () => {
  it('returns opening when there are no transactions', () => {
    expect(currentBalanceMinor(1200000, [], 'a')).toBe(1200000);
    expect(currentBalanceMinor(-500, [], 'a')).toBe(-500);
  });

  it('rejects non-integer opening', () => {
    expect(() => currentBalanceMinor(10.5, [], 'a')).toThrow(MoneyFormatError);
  });

  it('applies deltas for the account', () => {
    const bal = currentBalanceMinor(1000, [income('1', 500, 'a')], 'a');
    expect(bal).toBe(1500);
  });

  it('uses the same cash-flow signs for every account id (incl. cards)', () => {
    // Debt opening −12k; spend −500; payment transfer handled at ledger level.
    const card = 'card-1';
    const bal = currentBalanceMinor(
      -12_000,
      [expense('s', 500, card)],
      card,
    );
    expect(bal).toBe(-12_500);
  });
});
