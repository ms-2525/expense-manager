/**
 * Cross-feature identities that individual unit files can stay green while
 * still breaking: money + dates + search + archive + budget remaining.
 */

import { filterAnalysisLinesHiddenArchived } from '@/domain/analysis/lines';
import { currentBalanceMinor } from '@/domain/money/currentBalance';
import {
  summarizeBalancePolarityAsOfPeriodEnd,
  summarizePeriodFlowInWindow,
} from '@/domain/money/homePeriodSummary';
import type { HomePeriodStatLine } from '@/domain/money/homePeriodTypes';
import type { LedgerDeltaInput } from '@/domain/money/runningBalance';
import {
  emptyTransactionSearchFilters,
  matchesTransactionSearch,
  type TransactionSearchCandidate,
} from '@/domain/transactions/transactionSearch';
import { project } from '@/features/budget/domain/project';
import type { BudgetProjectInput, BudgetSpendLine } from '@/features/budget/domain/types';

const BANK = 'bank';

function delta(
  partial: Partial<LedgerDeltaInput> & Pick<LedgerDeltaInput, 'id' | 'type'>,
): LedgerDeltaInput {
  return {
    transactionDate: '2026-08-10',
    transactionTime: null,
    sortKey: 1,
    createdAt: '2026-08-10T10:00:00.000Z',
    incomeAmountMinor: 0,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: null,
    ...partial,
  };
}

function flowLine(
  partial: Partial<HomePeriodStatLine> &
    Pick<HomePeriodStatLine, 'accountId' | 'type' | 'deltaMinor' | 'transactionDate'>,
): HomePeriodStatLine {
  return partial;
}

describe('ledger money journeys', () => {
  it('income then expense then edit then delete restores opening', () => {
    const opening = 10_000;
    const income = delta({
      id: 'inc',
      type: 'income',
      incomeAmountMinor: 2_000,
      inflowAccountId: BANK,
    });
    const spend = delta({
      id: 'exp',
      type: 'expense',
      expenseAmountMinor: 300,
      outflowAccountId: BANK,
      transactionDate: '2026-08-11',
    });

    expect(currentBalanceMinor(opening, [income, spend], BANK)).toBe(11_700);

    const editedSpend = { ...spend, expenseAmountMinor: 400 };
    expect(currentBalanceMinor(opening, [income, editedSpend], BANK)).toBe(
      11_600,
    );

    expect(currentBalanceMinor(opening, [income], BANK)).toBe(12_000);
    expect(currentBalanceMinor(opening, [], BANK)).toBe(opening);
  });

  it('sum of signed deltas equals balance change (no double count)', () => {
    const opening = 50_000;
    const rows = [
      delta({
        id: 'i',
        type: 'income',
        incomeAmountMinor: 10_000,
        inflowAccountId: BANK,
      }),
      delta({
        id: 'e',
        type: 'expense',
        expenseAmountMinor: 3_000,
        outflowAccountId: BANK,
      }),
      delta({
        id: 'r',
        type: 'expense',
        expenseAmountMinor: -500,
        outflowAccountId: BANK,
        transactionDate: '2026-08-12',
      }),
      delta({
        id: 't',
        type: 'transfer',
        transferAmountMinor: 1_000,
        outflowAccountId: BANK,
        inflowAccountId: 'other',
        transactionDate: '2026-08-13',
      }),
    ];
    const end = currentBalanceMinor(opening, rows, BANK);
    expect(end).toBe(opening + 10_000 - 3_000 + 500 - 1_000);
    expect(end).toBe(56_500);
  });
});

describe('home + archive + search journeys', () => {
  const july = {
    bounded: true as const,
    startIso: '2026-07-01',
    endIso: '2026-07-31',
  };

  it('archive hide drops archived pot from analysis without changing live flow', () => {
    const live = flowLine({
      accountId: 'live',
      type: 'expense',
      deltaMinor: -200,
      transactionDate: '2026-07-10',
    });
    const archived = flowLine({
      accountId: 'old',
      type: 'expense',
      deltaMinor: -800,
      transactionDate: '2026-07-10',
    });
    const allFlow = summarizePeriodFlowInWindow([live, archived], july);
    expect(allFlow.expenseMinor).toBe(-1000);

    const analysisLines = [
      {
        transactionId: 'live',
        transactionDate: '2026-07-10',
        type: 'expense' as const,
        amountMinor: 200,
        accountId: 'live',
        accountName: 'HDFC',
        accountIcon: null,
        accountType: 'Bank',
        accountArchived: false,
        counterAccountId: null,
        counterAccountName: null,
        counterAccountIcon: null,
        counterAccountType: null,
        counterAccountArchived: false,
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
        cashbackPercentBp: null,
        rewardPointValuePaise: 100,
        status: 'manual' as const,
        hasAttachment: false,
      },
      {
        transactionId: 'old',
        transactionDate: '2026-07-10',
        type: 'expense' as const,
        amountMinor: 800,
        accountId: 'old',
        accountName: 'Old bank',
        accountIcon: null,
        accountType: 'Bank',
        accountArchived: true,
        counterAccountId: null,
        counterAccountName: null,
        counterAccountIcon: null,
        counterAccountType: null,
        counterAccountArchived: false,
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
        cashbackPercentBp: null,
        rewardPointValuePaise: 100,
        status: 'manual' as const,
        hasAttachment: false,
      },
    ];
    const hidden = filterAnalysisLinesHiddenArchived(analysisLines, true);
    expect(hidden.map((l) => l.transactionId)).toEqual(['live']);
  });

  it('as-of polarity includes pre-window txs that flow totals omit', () => {
    const accounts = [{ id: BANK, openingBalanceMinor: 10_000 }];
    const lines = [
      flowLine({
        accountId: BANK,
        type: 'income',
        deltaMinor: 4_000,
        transactionDate: '2026-06-15',
      }),
      flowLine({
        accountId: BANK,
        type: 'expense',
        deltaMinor: -1_000,
        transactionDate: '2026-07-15',
      }),
    ];
    expect(summarizePeriodFlowInWindow(lines, july).expenseMinor).toBe(-1_000);
    expect(summarizePeriodFlowInWindow(lines, july).incomeMinor).toBe(0);
    expect(
      summarizeBalancePolarityAsOfPeriodEnd(accounts, lines, july).netMinor,
    ).toBe(13_000);
  });

  it('every search hit satisfies the combined predicate', () => {
    const rows: TransactionSearchCandidate[] = [
      {
        id: 'keep',
        displayId: 'T-000001',
        transactionDate: '2026-07-15',
        type: 'expense',
        remarks: 'Coffee shop',
        amountMinor: -3500,
        outflowAccountId: BANK,
        inflowAccountId: null,
        categoryId: 'cat-food',
        subcategoryId: null,
        payeeId: null,
        paymentModeId: null,
        linkedTransactionId: null,
        isReconciled: false,
        status: 'manual',
        tagIds: [],
      },
      {
        id: 'wrong-type',
        displayId: 'T-000002',
        transactionDate: '2026-07-15',
        type: 'income',
        remarks: 'Coffee stipend',
        amountMinor: 5000,
        outflowAccountId: null,
        inflowAccountId: BANK,
        categoryId: 'cat-sal',
        subcategoryId: null,
        payeeId: null,
        paymentModeId: null,
        linkedTransactionId: null,
        isReconciled: false,
        status: 'manual',
        tagIds: [],
      },
      {
        id: 'outside',
        displayId: 'T-000003',
        transactionDate: '2026-08-01',
        type: 'expense',
        remarks: 'Coffee shop',
        amountMinor: -1000,
        outflowAccountId: BANK,
        inflowAccountId: null,
        categoryId: 'cat-food',
        subcategoryId: null,
        payeeId: null,
        paymentModeId: null,
        linkedTransactionId: null,
        isReconciled: false,
        status: 'manual',
        tagIds: [],
      },
    ];
    const filters = {
      ...emptyTransactionSearchFilters(),
      types: ['expense' as const],
      startDateIso: '2026-07-01',
      endDateIso: '2026-07-31',
    };
    const hits = rows.filter((row) =>
      matchesTransactionSearch(row, 'coffee', filters),
    );
    expect(hits.map((r) => r.id)).toEqual(['keep']);
    for (const hit of hits) {
      expect(hit.type).toBe('expense');
      expect(hit.transactionDate >= '2026-07-01').toBe(true);
      expect(hit.transactionDate <= '2026-07-31').toBe(true);
    }
  });
});

describe('budget remaining after spend journeys', () => {
  it('editing then deleting a posting walks remaining back to fill', () => {
    const card: BudgetProjectInput = {
      id: 'b-groc',
      categoryId: 'cat-groc',
      subcategoryId: null,
      parentBudgetId: null,
      grain: 'month',
      amountMinor: 1_000_000,
      startIso: '2026-08-01',
      endIso: '2026-08-31',
      flow: 'expense',
      name: 'Groceries',
    };
    const window = {
      grain: 'month' as const,
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    };
    const spend = (amountMinor: number, id: string): BudgetSpendLine => ({
      transactionId: id,
      transactionDate: '2026-08-10',
      type: 'expense',
      amountMinor,
      categoryId: 'cat-groc',
      subcategoryId: null,
      categoryIsInvestment: false,
    });

    const afterCreate = project({
      definitions: [card],
      lines: [spend(250_000, 't1')],
      window,
    })[0]!;
    expect(afterCreate.spentMinor).toBe(250_000);
    expect(afterCreate.remainingMinor).toBe(750_000);
    expect(afterCreate.percent).toBe(25);

    const afterEdit = project({
      definitions: [card],
      lines: [spend(400_000, 't1')],
      window,
    })[0]!;
    expect(afterEdit.spentMinor).toBe(400_000);
    expect(afterEdit.remainingMinor).toBe(600_000);

    const afterDelete = project({
      definitions: [card],
      lines: [],
      window,
    })[0]!;
    expect(afterDelete.spentMinor).toBe(0);
    expect(afterDelete.remainingMinor).toBe(1_000_000);
    expect(afterDelete.percent).toBe(0);
  });
});
