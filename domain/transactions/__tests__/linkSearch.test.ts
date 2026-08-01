import {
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
  it('matches notes and T-id only (fuzzy subsequence)', () => {
    expect(matchesTransactionNotesOrDisplayId(baseRow(), '')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'coffee')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'cfe')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'T-000042')).toBe(
      true,
    );
    expect(matchesTransactionNotesOrDisplayId(baseRow(), '42')).toBe(true);
  });

  it('does not match payee / mode / tags via the search box', () => {
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'upi')).toBe(false);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'cafe')).toBe(false);
    expect(matchesTransactionNotesOrDisplayId(baseRow(), 'food')).toBe(false);
  });
});
