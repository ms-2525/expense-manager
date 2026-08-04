import {
  cashFlowListSignedAmountMinor,
  globalListSignedAmountMinor,
  linkedNetAmountMinor,
  matchesTransactionLinkSearch,
  matchesTransactionNotesOrDisplayId,
  transactionPrimaryAmountMinor,
  type TransactionLinkSearchRow,
} from '../linkSearch';

const baseRow = (
  partial: Partial<TransactionLinkSearchRow> = {},
): TransactionLinkSearchRow => ({
  id: 'tx-1',
  displayId: 'T-000042',
  transactionDate: '2026-01-15',
  type: 'expense',
  remarks: 'Coffee shop',
  amountMinor: 3500,
  paymentModeName: 'UPI',
  payeeName: 'Cafe',
  tagNames: ['food'],
  ...partial,
});

describe('transactionPrimaryAmountMinor', () => {
  it('reads role columns by type', () => {
    expect(
      transactionPrimaryAmountMinor({
        type: 'expense',
        expenseAmountMinor: 3500,
      }),
    ).toBe(3500);
    expect(
      transactionPrimaryAmountMinor({
        type: 'expense',
        expenseAmountMinor: -500,
      }),
    ).toBe(-500);
  });
});

describe('cashFlowListSignedAmountMinor', () => {
  it('negates expense primary; keeps income and transfer', () => {
    expect(cashFlowListSignedAmountMinor('expense', 10_000)).toBe(-10_000);
    expect(cashFlowListSignedAmountMinor('expense', -5_000)).toBe(5_000);
    expect(cashFlowListSignedAmountMinor('income', 5_000)).toBe(5_000);
    expect(cashFlowListSignedAmountMinor('income', -2_000)).toBe(-2_000);
    expect(cashFlowListSignedAmountMinor('transfer', 2_500)).toBe(2_500);
  });
});

describe('globalListSignedAmountMinor', () => {
  it('signs expense negative and keeps transfer magnitude', () => {
    expect(
      globalListSignedAmountMinor({
        type: 'expense',
        expenseAmountMinor: 10_000,
      }),
    ).toBe(-10_000);
    expect(
      globalListSignedAmountMinor({
        type: 'income',
        incomeAmountMinor: 5_000,
      }),
    ).toBe(5_000);
    expect(
      globalListSignedAmountMinor({
        type: 'transfer',
        transferAmountMinor: 2_500,
      }),
    ).toBe(2_500);
  });
});

describe('linkedNetAmountMinor', () => {
  it('sums cash-flow signed amounts (spend out, refund in)', () => {
    // Spend ₹100 + refund ₹50 → still out ₹50
    expect(
      linkedNetAmountMinor(
        { type: 'expense', expenseAmountMinor: 10_000 },
        [{ type: 'expense', expenseAmountMinor: -5_000 }],
      ),
    ).toBe(-5_000);
    // Full refund → net zero
    expect(
      linkedNetAmountMinor(
        { type: 'expense', expenseAmountMinor: 10_000 },
        [{ type: 'expense', expenseAmountMinor: -10_000 }],
      ),
    ).toBe(0);
    // Same from the refund’s detail screen
    expect(
      linkedNetAmountMinor(
        { type: 'expense', expenseAmountMinor: -5_000 },
        [{ type: 'expense', expenseAmountMinor: 10_000 }],
      ),
    ).toBe(-5_000);
    expect(
      linkedNetAmountMinor(
        { type: 'transfer', transferAmountMinor: 1_000 },
        [{ type: 'income', incomeAmountMinor: 500 }],
      ),
    ).toBe(1_500);
  });
});

describe('matchesTransactionLinkSearch', () => {
  it('matches empty query to all', () => {
    expect(matchesTransactionLinkSearch(baseRow(), '')).toBe(true);
  });

  it('matches display id', () => {
    expect(matchesTransactionLinkSearch(baseRow(), 'T-000042')).toBe(true);
    expect(matchesTransactionLinkSearch(baseRow(), '000042')).toBe(true);
  });

  it('matches remarks and masters', () => {
    expect(matchesTransactionLinkSearch(baseRow(), 'coffee')).toBe(true);
    expect(matchesTransactionLinkSearch(baseRow(), 'upi')).toBe(true);
    expect(matchesTransactionLinkSearch(baseRow(), 'cafe')).toBe(true);
    expect(matchesTransactionLinkSearch(baseRow(), 'food')).toBe(true);
  });

  it('matches date substring', () => {
    expect(matchesTransactionLinkSearch(baseRow(), '2026-01')).toBe(true);
  });

  it('rejects unrelated query', () => {
    expect(matchesTransactionLinkSearch(baseRow(), 'airfare')).toBe(false);
  });
});

describe('matchesTransactionNotesOrDisplayId', () => {
  it('matches notes and T-id only (token continuous, any order)', () => {
    expect(matchesTransactionNotesOrDisplayId(baseRow(), '')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'coffee')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'cfe')).toBe(false);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'T-000042')).toBe(
      true,
    );
    expect(matchesTransactionNotesOrDisplayId(baseRow(), '42')).toBe(true);
    expect(
      matchesTransactionNotesOrDisplayId(
        baseRow({ remarks: '150times daily' }),
        'daily 150',
      ),
    ).toBe(true);
  });

  it('does not match payee / mode / tags via the search box', () => {
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'upi')).toBe(false);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'cafe')).toBe(false);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'food')).toBe(false);
  });
});
