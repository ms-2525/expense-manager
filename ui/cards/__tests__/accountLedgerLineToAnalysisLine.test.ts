import { accountLedgerLineToAnalysisLine } from '../accountLedgerLineToAnalysisLine';

const card = {
  id: 'card-1',
  name: 'HDFC',
  icon: '💳',
  type: 'Credit card',
  isArchived: false,
};

function expenseLine() {
  return {
    id: 'tx-e',
    transactionDate: '2026-08-10',
    type: 'expense' as const,
    incomeAmountMinor: 0,
    expenseAmountMinor: 2500,
    transferAmountMinor: 0,
    outflowAccountId: 'card-1',
    inflowAccountId: null,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: '🍽',
    categoryIsInvestment: false,
    subcategoryId: 's1',
    subcategoryName: 'Lunch',
    subcategoryIcon: null,
    paymentModeId: null,
    paymentModeName: null,
    payeeId: null,
    payeeName: null,
    tagIds: [],
    tagNames: [],
    remarks: null,
    isLinked: false,
    isReconciled: false,
    cashbackPercentBp: 0,
    rewardPointValuePaise: 100,
    status: 'manual' as const,
    hasAttachment: false,
    counterpartyAccountName: null,
    counterpartyAccountIcon: null,
    counterpartyAccountType: null,
    counterpartyAccountArchived: false,
  };
}

describe('accountLedgerLineToAnalysisLine', () => {
  it('keeps expense form amount and this card as the primary account', () => {
    const line = accountLedgerLineToAnalysisLine(expenseLine(), card);
    expect(line.amountMinor).toBe(2500);
    expect(line.accountId).toBe('card-1');
    expect(line.accountName).toBe('HDFC');
    expect(line.categoryName).toBe('Food');
  });

  it('carries the stored point snapshot onto the analysis line', () => {
    const line = accountLedgerLineToAnalysisLine(
      { ...expenseLine(), rewardPointValuePaise: 25 },
      card,
    );
    expect(line.rewardPointValuePaise).toBe(25);
  });

  it('maps a payment transfer with the card as the inflow counterparty', () => {
    const line = accountLedgerLineToAnalysisLine(
      {
        ...expenseLine(),
        id: 'tx-p',
        type: 'transfer',
        expenseAmountMinor: 0,
        transferAmountMinor: 10_000,
        outflowAccountId: 'bank-1',
        inflowAccountId: 'card-1',
        categoryId: null,
        categoryName: null,
        counterpartyAccountName: 'Salary a/c',
        counterpartyAccountIcon: '🏦',
        counterpartyAccountType: 'Bank',
        counterpartyAccountArchived: false,
      },
      card,
    );
    expect(line.accountId).toBe('bank-1');
    expect(line.accountName).toBe('Salary a/c');
    expect(line.counterAccountId).toBe('card-1');
    expect(line.counterAccountName).toBe('HDFC');
    expect(line.categoryId).toBeNull();
  });
});
