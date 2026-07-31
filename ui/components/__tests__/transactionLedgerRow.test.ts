import {
  ledgerCategoryTitle,
  ledgerKindLabel,
  ledgerPills,
} from '../transactionLedgerRow';
import type { AccountLedgerLine } from '@/storage/local';

function line(
  partial: Partial<AccountLedgerLine> & Pick<AccountLedgerLine, 'type'>,
): AccountLedgerLine {
  return {
    id: 't1',
    userId: 'u1',
    displayId: 'T-000001',
    type: partial.type,
    transactionDate: '2026-07-22',
    transactionTime: null,
    sortKey: 0,
    createdAt: '',
    status: 'manual',
    incomeAmountMinor: 0,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: null,
    categoryId: null,
    subcategoryId: null,
    paymentModeId: null,
    payeeId: null,
    remarks: null,
    cashbackPercentBp: 0,
    tagIds: [],
    balanceAfterMinor: 0,
    deltaMinor: partial.deltaMinor ?? 0,
    categoryName: null,
    subcategoryName: null,
    categoryIcon: null,
    subcategoryIcon: null,
    paymentModeName: null,
    payeeName: null,
    tagNames: [],
    counterpartyAccountName: null,
    ...partial,
  };
}

describe('ledgerKindLabel', () => {
  it('maps transaction types', () => {
    expect(ledgerKindLabel('expense')).toBe('Expense');
    expect(ledgerKindLabel('income')).toBe('Income');
    expect(ledgerKindLabel('transfer')).toBe('Transfer');
  });
});

describe('ledgerCategoryTitle', () => {
  it('joins category and subcategory', () => {
    expect(
      ledgerCategoryTitle(
        line({
          type: 'expense',
          categoryName: 'Food',
          subcategoryName: 'Groceries',
        }),
      ),
    ).toBe('Food : Groceries');
  });

  it('transfer inflow names counterparty as From', () => {
    expect(
      ledgerCategoryTitle(
        line({
          type: 'transfer',
          deltaMinor: 5000,
          counterpartyAccountName: 'HDFC Savings',
        }),
      ),
    ).toBe('From HDFC Savings');
  });

  it('transfer outflow names counterparty as To', () => {
    expect(
      ledgerCategoryTitle(
        line({
          type: 'transfer',
          deltaMinor: -5000,
          counterpartyAccountName: 'HDFC Savings',
        }),
      ),
    ).toBe('To HDFC Savings');
  });
});

describe('ledgerPills', () => {
  it('includes payee, mode, and cashback when set', () => {
    const pills = ledgerPills(
      line({
        type: 'expense',
        payeeName: 'Swiggy',
        paymentModeName: 'UPI',
        cashbackPercentBp: 500,
      }),
    );
    expect(pills.map((p) => p.label)).toEqual(['Swiggy', 'UPI', '5% CB']);
  });

  it('omits cashback when bp is zero', () => {
    expect(ledgerPills(line({ type: 'expense' }))).toEqual([]);
  });
});
