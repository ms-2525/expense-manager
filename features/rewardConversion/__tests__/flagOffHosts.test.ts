/**
 * Flag-off restore at the hosts that turn a snapshot into ₹: a stored ₹0.25
 * must multiply as the neutral ₹1.00, whether the value arrives as an
 * AnalysisLine, a status tx, or a statement ledger line.
 */

jest.mock('../config', () => ({
  REWARD_CONVERSION_ENABLED: false,
}));

import type { AnalysisLine } from '@/domain/analysis/lines';
import {
  cashbackCapLineFromAnalysisLine,
  cashbackCapLineFromStatusTx,
} from '@/features/cashbackCap/host/lines';
import { mapTxToStatusInput } from '@/storage/local/creditCardStatus';
import { accountLedgerLineToAnalysisLine } from '@/ui/cards/accountLedgerLineToAnalysisLine';

function analysisLine(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-03-10',
    type: 'expense',
    amountMinor: 100_000,
    accountId: 'card1',
    accountName: 'Card',
    accountIcon: null,
    accountType: 'Card',
    accountArchived: false,
    counterAccountId: null,
    counterAccountName: null,
    counterAccountIcon: null,
    counterAccountType: null,
    counterAccountArchived: false,
    categoryId: 'cat',
    categoryName: 'Cat',
    categoryIcon: null,
    categoryIsInvestment: false,
    subcategoryId: null,
    subcategoryName: null,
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
    cashbackPercentBp: 500,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    ...overrides,
  };
}

function statusTx() {
  return {
    id: 't1',
    transactionDate: '2026-03-10',
    type: 'expense' as const,
    expenseAmountMinor: 100_000,
    incomeAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: 'card1',
    inflowAccountId: null,
    cashbackPercentBp: 500,
    rewardPointValuePaise: 25,
  };
}

const card = {
  id: 'card1',
  name: 'HDFC',
  icon: '💳',
  type: 'Credit card',
  isArchived: false,
};

describe('cashback-₹ hosts with the flag off', () => {
  it('caps: analysis line and status tx multiply at ₹1.00, not the stored 25', () => {
    const fromLine = cashbackCapLineFromAnalysisLine(
      analysisLine({ rewardPointValuePaise: 25 }),
    );
    expect(fromLine?.cashbackMinor).toBe(5000);

    const fromTx = cashbackCapLineFromStatusTx(statusTx(), 'card1');
    expect(fromTx?.cashbackMinor).toBe(5000);
  });

  it('card status mapper neutralizes the transaction snapshot', () => {
    const mapped = mapTxToStatusInput(statusTx());
    expect(mapped.rewardPointValuePaise).toBe(100);
  });

  it('statement ledger mapper neutralizes the snapshot', () => {
    const line = accountLedgerLineToAnalysisLine(
      {
        id: 'tx-e',
        transactionDate: '2026-08-10',
        type: 'expense',
        incomeAmountMinor: 0,
        expenseAmountMinor: 100_000,
        transferAmountMinor: 0,
        outflowAccountId: 'card1',
        inflowAccountId: null,
        categoryId: 'c1',
        categoryName: 'Food',
        categoryIcon: null,
        categoryIsInvestment: false,
        subcategoryId: null,
        subcategoryName: null,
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
        cashbackPercentBp: 500,
        rewardPointValuePaise: 25,
        status: 'manual',
        hasAttachment: false,
        counterpartyAccountName: null,
        counterpartyAccountIcon: null,
        counterpartyAccountType: null,
        counterpartyAccountArchived: false,
      },
      card,
    );
    expect(line.rewardPointValuePaise).toBe(100);
  });
});
