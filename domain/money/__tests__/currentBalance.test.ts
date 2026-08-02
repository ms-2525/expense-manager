import {
  accountBalanceDisplayMinor,
  accountMoneyKind,
  currentBalanceMinor,
} from '../currentBalance';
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

describe('currentBalanceMinor (ticket 05)', () => {
  it('returns opening when there are no transactions', () => {
    expect(currentBalanceMinor(1200000, [], 'a', 'asset')).toBe(1200000);
    expect(currentBalanceMinor(-500, [], 'a', 'asset')).toBe(-500);
  });

  it('rejects non-integer opening', () => {
    expect(() => currentBalanceMinor(10.5, [], 'a', 'asset')).toThrow(
      MoneyFormatError,
    );
  });

  it('applies deltas for the account', () => {
    const bal = currentBalanceMinor(
      1000,
      [income('1', 500, 'a')],
      'a',
      'asset',
    );
    expect(bal).toBe(1500);
  });

  it('accountMoneyKind maps card flag', () => {
    expect(accountMoneyKind(false)).toBe('asset');
    expect(accountMoneyKind(true)).toBe('credit_card');
  });

  it('accountBalanceDisplayMinor flips credit-card outstanding for UI', () => {
    // Domain +12k outstanding → display −12k (debt reads red with minus).
    expect(accountBalanceDisplayMinor(12000, true)).toBe(-12000);
    // Overpayment credit → display positive.
    expect(accountBalanceDisplayMinor(-500, true)).toBe(500);
    // Assets unchanged.
    expect(accountBalanceDisplayMinor(999, false)).toBe(999);
    expect(accountBalanceDisplayMinor(-100, false)).toBe(-100);
  });
});
