import type { AnalysisLine } from '@/domain/analysis';
import { ledgerSignedCashbackMinor } from '@/domain/money';

import { analysisLineToLedgerCard } from '../analysisLineToLedgerCard';

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-08-01',
    type: 'expense',
    amountMinor: 2500,
    accountId: 'a1',
    accountName: 'HDFC',
    accountIcon: '🏦',
    accountType: 'Bank',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: '🍽',
    categoryIsInvestment: false,
    subcategoryId: 's1',
    subcategoryName: 'Lunch',
    subcategoryIcon: null,
    paymentModeId: 'm1',
    paymentModeName: 'UPI',
    payeeId: 'p1',
    payeeName: 'Cafe',
    tagIds: ['tag-1'],
    tagNames: ['Personal'],
    remarks: 'note',
    isLinked: false,
    isReconciled: true,
    cashbackPercentBp: 500,
    rewardPointValuePaise: 100,
    status: 'sms',
    hasAttachment: true,
    ...overrides,
  };
}

describe('analysisLineToLedgerCard', () => {
  it('signs expenses negative and keeps category masters', () => {
    const card = analysisLineToLedgerCard(line());
    expect(card.amountMinor).toBe(-2500);
    expect(card.type).toBe('expense');
    expect(card.categoryName).toBe('Food');
    expect(card.categoryIsInvestment).toBe(false);
    expect(card.accountLabel).toBe('HDFC');
    expect(card.inflowAccountName).toBeNull();
    expect(card.accountArchived).toBe(false);
    expect(card.accountToArchived).toBe(false);
  });

  it('passes archived flags for the grey account pill', () => {
    const card = analysisLineToLedgerCard(
      line({ accountArchived: true }),
    );
    expect(card.accountArchived).toBe(true);
    expect(card.accountToArchived).toBe(false);

    const transfer = analysisLineToLedgerCard(
      line({
        type: 'transfer',
        accountArchived: true,
        counterAccountId: 'a2',
        counterAccountName: 'Cash',
        counterAccountArchived: true,
      }),
    );
    expect(transfer.accountArchived).toBe(true);
    expect(transfer.accountToArchived).toBe(true);
  });

  it('passes categoryIsInvestment for investment kind tag on cards', () => {
    const card = analysisLineToLedgerCard(
      line({ categoryIsInvestment: true, categoryName: 'SIP' }),
    );
    expect(card.type).toBe('expense');
    expect(card.categoryIsInvestment).toBe(true);
    expect(card.categoryName).toBe('SIP');
  });

  it('passes reconciled, cashback, status, tags, attachment, and account icons', () => {
    const card = analysisLineToLedgerCard(line());
    expect(card.isReconciled).toBe(true);
    expect(card.cashbackPercentBp).toBe(500);
    expect(card.status).toBe('sms');
    expect(card.tagNames).toEqual(['Personal']);
    expect(card.hasAttachment).toBe(true);
    expect(card.accountIcon).toBe('🏦');
    expect(card.accountType).toBe('Bank');
    // Form ₹25.00 @ 5% → cash-flow −₹25, list caption +₹1.25
    expect(
      ledgerSignedCashbackMinor(
        card.amountMinor,
        card.cashbackPercentBp,
        card.type,
      ),
    ).toBe(125);
  });

  it('signs income positive', () => {
    const card = analysisLineToLedgerCard(
      line({ type: 'income', amountMinor: 10000, categoryName: 'Salary' }),
    );
    expect(card.amountMinor).toBe(10000);
  });

  it('account filter: transfer out is negative for outflow account', () => {
    const card = analysisLineToLedgerCard(
      line({
        type: 'transfer',
        amountMinor: 5000,
        accountId: 'bank',
        accountName: 'HDFC',
        counterAccountId: 'cash',
        counterAccountName: 'Cash',
      }),
      'bank',
    );
    expect(card.amountMinor).toBe(-5000);
  });

  it('account filter: transfer in is positive for inflow account', () => {
    const card = analysisLineToLedgerCard(
      line({
        type: 'transfer',
        amountMinor: 5000,
        accountId: 'bank',
        accountName: 'HDFC',
        counterAccountId: 'cash',
        counterAccountName: 'Cash',
      }),
      'cash',
    );
    expect(card.amountMinor).toBe(5000);
  });

  it('maps transfers as path from → to without categories', () => {
    const card = analysisLineToLedgerCard(
      line({
        type: 'transfer',
        amountMinor: 5000,
        accountName: 'HDFC',
        accountIcon: '🏦',
        accountType: 'Bank',
        counterAccountId: 'a2',
        counterAccountName: 'Cash',
        counterAccountIcon: '💵',
        counterAccountType: 'Cash',
        categoryId: null,
        categoryName: null,
        subcategoryId: null,
        subcategoryName: null,
        cashbackPercentBp: 0,
      }),
    );
    expect(card.amountMinor).toBe(5000);
    expect(card.categoryName).toBeNull();
    expect(card.accountLabel).toBe('HDFC → Cash');
    expect(card.outflowAccountName).toBe('HDFC');
    expect(card.inflowAccountName).toBe('Cash');
    expect(card.accountToIcon).toBe('💵');
    expect(card.accountToType).toBe('Cash');
  });
});
