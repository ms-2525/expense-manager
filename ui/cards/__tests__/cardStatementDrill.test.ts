import type { AccountLedgerLine } from '@/storage/local';

import {
  buildCardStatementDrillList,
  cardStatementDrillHref,
  parseCardStatementDrillParams,
  type CardStatementDrillSpec,
} from '../cardStatementDrill';
import type { StatementAnalysisAccount } from '../accountLedgerLineToAnalysisLine';

function paramsOf(href: ReturnType<typeof cardStatementDrillHref>) {
  return (href as unknown as { params: Record<string, string> }).params;
}

const account: StatementAnalysisAccount = {
  id: 'card1',
  name: 'HDFC Card',
  icon: null,
  type: 'Credit Card',
  isArchived: false,
};

function ledgerLine(
  id: string,
  overrides: Partial<AccountLedgerLine> = {},
): AccountLedgerLine {
  return {
    id,
    transactionDate: '2026-08-10',
    type: 'expense',
    incomeAmountMinor: 0,
    expenseAmountMinor: 1000,
    transferAmountMinor: 0,
    outflowAccountId: 'card1',
    inflowAccountId: null,
    categoryId: 'c1',
    categoryName: 'Food',
    categoryIcon: null,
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
    cashbackPercentBp: null,
    rewardPointValuePaise: 100,
    status: 'manual',
    hasAttachment: false,
    counterpartyAccountName: null,
    counterpartyAccountIcon: null,
    counterpartyAccountType: null,
    counterpartyAccountArchived: false,
    ...overrides,
  } as AccountLedgerLine;
}

describe('cardStatementDrillRoute', () => {
  it('round-trips all four kinds reached from the statement page', () => {
    const specs: CardStatementDrillSpec[] = [
      { kind: 'all', title: 'All transactions', titleIcon: null },
      { kind: 'paid', title: 'Paid', titleIcon: null },
      {
        kind: 'category',
        categoryId: 'c1',
        title: 'Food',
        titleIcon: '🍔',
      },
      {
        kind: 'sub',
        categoryId: 'c1',
        subcategoryId: 's1',
        title: 'Lunch',
        titleIcon: null,
      },
    ];
    for (const spec of specs) {
      const parsed = parseCardStatementDrillParams(
        paramsOf(cardStatementDrillHref('card1', '2026-08-31', spec)),
      );
      expect(parsed).toEqual({
        accountId: 'card1',
        closeIso: '2026-08-31',
        kind: spec.kind,
        categoryId: spec.categoryId ?? null,
        subcategoryId: spec.subcategoryId ?? null,
        title: spec.title,
        titleIcon: spec.titleIcon,
      });
    }
  });

  it('returns null for malformed params', () => {
    expect(parseCardStatementDrillParams({})).toBeNull();
    expect(
      parseCardStatementDrillParams({
        accountId: 'card1',
        closeIso: '2026-08-31',
        kind: 'nope',
      }),
    ).toBeNull();
    expect(
      parseCardStatementDrillParams({
        accountId: 'card1',
        closeIso: '2026-08-31',
        kind: 'category',
      }),
    ).toBeNull();
    expect(
      parseCardStatementDrillParams({
        accountId: 'card1',
        closeIso: '2026-08-31',
        kind: 'sub',
        categoryId: 'c1',
      }),
    ).toBeNull();
  });

  it('builds Paid then Cycle charges groups for Show all, and filters by category/sub', () => {
    const charges = [ledgerLine('t1'), ledgerLine('t2', { categoryId: 'c2', subcategoryId: 's9', subcategoryName: 'Dinner' })];
    const paid = [ledgerLine('p1', { expenseAmountMinor: 500 })];

    const all = buildCardStatementDrillList({
      kind: 'all',
      categoryId: null,
      subcategoryId: null,
      charges,
      paid,
      account,
    });
    expect(all.transactions.map((t) => t.transactionId)).toEqual([
      'p1',
      't1',
      't2',
    ]);
    expect(all.lineGroups?.map((g) => g.key)).toEqual(['paid', 'charges']);
    expect(all.lineGroups?.[0]?.transactions.map((t) => t.transactionId)).toEqual([
      'p1',
    ]);
    expect(all.lineGroups?.[1]?.transactions.map((t) => t.transactionId)).toEqual([
      't1',
      't2',
    ]);

    const category = buildCardStatementDrillList({
      kind: 'category',
      categoryId: 'c1',
      subcategoryId: null,
      charges,
      paid,
      account,
    });
    expect(category.transactions.map((t) => t.transactionId)).toEqual(['t1']);
    expect(category.lineGroups).toBeUndefined();

    const sub = buildCardStatementDrillList({
      kind: 'sub',
      categoryId: 'c1',
      subcategoryId: 's1',
      charges,
      paid,
      account,
    });
    expect(sub.transactions.map((t) => t.transactionId)).toEqual(['t1']);

    const paidOnly = buildCardStatementDrillList({
      kind: 'paid',
      categoryId: null,
      subcategoryId: null,
      charges,
      paid,
      account,
    });
    expect(paidOnly.transactions.map((t) => t.transactionId)).toEqual(['p1']);
  });
});
