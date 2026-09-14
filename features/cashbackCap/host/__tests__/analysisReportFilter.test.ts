import type { AnalysisLine } from '@/domain/analysis/lines';

import { filterLinesForCashbackCapReport } from '../analysisReport';

function line(overrides: Partial<AnalysisLine> = {}): AnalysisLine {
  return {
    transactionId: 'tx1',
    transactionDate: '2026-03-10',
    type: 'expense',
    amountMinor: 10_000,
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

describe('filterLinesForCashbackCapReport', () => {
  it('drops transfers, other accounts, archived pots, and non-matching flow', () => {
    const rows = filterLinesForCashbackCapReport(
      [
        line({ transactionId: 'keep' }),
        line({ transactionId: 'xfer', type: 'transfer' }),
        line({ transactionId: 'other', accountId: 'card2' }),
        line({
          transactionId: 'archived',
          accountArchived: true,
        }),
        line({
          transactionId: 'income',
          type: 'income',
          accountId: 'card1',
        }),
      ],
      {
        accountFilterId: 'card1',
        hideArchivedAccounts: true,
        flow: 'expense',
      },
    );
    expect(rows.map((r) => r.transactionId)).toEqual(['keep']);
  });
});
