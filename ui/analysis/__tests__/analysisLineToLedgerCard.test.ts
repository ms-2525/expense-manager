import type { AnalysisLine } from '@/domain/analysis';

import { analysisLineToLedgerCard } from '../analysisLineToLedgerCard';

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-08-01',
    type: 'expense',
    amountMinor: 2500,
    accountId: 'a1',
    accountName: 'HDFC',
    counterAccountId: null,
    counterAccountName: null,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: '🍽',
    subcategoryId: 's1',
    subcategoryName: 'Lunch',
    subcategoryIcon: null,
    paymentModeId: 'm1',
    paymentModeName: 'UPI',
    payeeId: 'p1',
    payeeName: 'Cafe',
    tagIds: [],
    tagNames: [],
    remarks: 'note',
    isLinked: false,
    ...overrides,
  };
}

describe('analysisLineToLedgerCard', () => {
  it('signs expenses negative and keeps category masters', () => {
    const card = analysisLineToLedgerCard(line());
    expect(card.amountMinor).toBe(-2500);
    expect(card.line.deltaMinor).toBe(-2500);
    expect(card.line.type).toBe('expense');
    expect(card.line.categoryName).toBe('Food');
    expect(card.accountLabel).toBe('HDFC');
    expect(card.accountToLabel).toBeNull();
  });

  it('signs income positive', () => {
    const card = analysisLineToLedgerCard(
      line({ type: 'income', amountMinor: 10000, categoryName: 'Salary' }),
    );
    expect(card.amountMinor).toBe(10000);
    expect(card.line.deltaMinor).toBe(10000);
  });

  it('maps transfers as path from → to without categories', () => {
    const card = analysisLineToLedgerCard(
      line({
        type: 'transfer',
        amountMinor: 5000,
        accountName: 'HDFC',
        counterAccountId: 'a2',
        counterAccountName: 'Cash',
        categoryId: null,
        categoryName: null,
        subcategoryId: null,
        subcategoryName: null,
      }),
    );
    expect(card.amountMinor).toBe(5000);
    expect(card.line.deltaMinor).toBe(-5000);
    expect(card.line.categoryName).toBeNull();
    expect(card.accountLabel).toBe('HDFC');
    expect(card.accountToLabel).toBe('Cash');
    expect(card.line.counterpartyAccountName).toBe('Cash');
  });
});
