import {
  BUDGET_PACE_SPENT_HINT,
  budgetDateRangeCopy,
  budgetFillShowsDates,
  budgetRemainingCopy,
  budgetSpentNetCopy,
  leftoverOtherSubCount,
  leftoverSliceLabel,
} from '../ui/budgetFillCopy';

const money = (n: number) => `₹${n}`;

describe('budgetRemainingCopy', () => {
  it('names inactive boxes', () => {
    expect(
      budgetRemainingCopy({
        active: false,
        flow: 'expense',
        tone: null,
        remainingMinor: 100,
        spentMinor: 0,
        money,
      }),
    ).toBe('Not active in this box');
  });

  it('uses Remaining for under-target spend', () => {
    expect(
      budgetRemainingCopy({
        active: true,
        flow: 'expense',
        tone: 'under',
        remainingMinor: 3000,
        spentMinor: 12000,
        money,
      }),
    ).toBe('Remaining ₹3000');
  });

  it('uses Over by when remaining is negative', () => {
    expect(
      budgetRemainingCopy({
        active: true,
        flow: 'expense',
        tone: 'over',
        remainingMinor: -700,
        spentMinor: 3700,
        money,
      }),
    ).toBe('Over by ₹700');
  });

  it('keeps Remaining when the bar is red after 90% but still under the cap', () => {
    expect(
      budgetRemainingCopy({
        active: true,
        flow: 'expense',
        tone: 'over',
        remainingMinor: 90,
        spentMinor: 910,
        money,
      }),
    ).toBe('Remaining ₹90');
  });

  it('uses Cleared · in for income at target', () => {
    expect(
      budgetRemainingCopy({
        active: true,
        flow: 'income',
        tone: 'cleared',
        remainingMinor: 0,
        spentMinor: 80000,
        money,
      }),
    ).toBe('Cleared · ₹80000 in');
  });

  it('uses Behind by for income under target', () => {
    expect(
      budgetRemainingCopy({
        active: true,
        flow: 'income',
        tone: 'behind',
        remainingMinor: 30000,
        spentMinor: 50000,
        money,
      }),
    ).toBe('Behind by ₹30000');
  });
});

describe('budgetSpentNetCopy', () => {
  it('shows the signed net in brackets when it is negative and not Spent', () => {
    expect(
      budgetSpentNetCopy({
        rawNetMinor: -265_465,
        spentMinor: 0,
        money,
      }),
    ).toBe('(₹-265465)');
  });

  it('shows the signed net in brackets when it is positive and not Spent', () => {
    expect(
      budgetSpentNetCopy({
        rawNetMinor: 2_881_116,
        spentMinor: 3_041_816,
        money,
      }),
    ).toBe('(₹2881116)');
  });

  it('omits brackets when signed net already equals Spent', () => {
    expect(
      budgetSpentNetCopy({
        rawNetMinor: 12000,
        spentMinor: 12000,
        money,
      }),
    ).toBeNull();
  });

  it('omits brackets when signed net is negative but already equals Spent', () => {
    expect(
      budgetSpentNetCopy({
        rawNetMinor: -500,
        spentMinor: -500,
        money,
      }),
    ).toBeNull();
  });

  it('omits brackets when signed net is zero and equals Spent', () => {
    expect(
      budgetSpentNetCopy({
        rawNetMinor: 0,
        spentMinor: 0,
        money,
      }),
    ).toBeNull();
  });
});

describe('BUDGET_PACE_SPENT_HINT', () => {
  it('explains counted Spent and elapsed averages', () => {
    expect(BUDGET_PACE_SPENT_HINT).toMatch(/counted spend/i);
    expect(BUDGET_PACE_SPENT_HINT).toMatch(/₹0/);
    expect(BUDGET_PACE_SPENT_HINT).toMatch(/elapsed/i);
  });
});

describe('leftoverSliceLabel', () => {
  it('names leftover with the unbudgeted sub-category count', () => {
    expect(leftoverSliceLabel(3)).toBe('All other sub-categories (3)');
    expect(leftoverSliceLabel(0)).toBe('All other sub-categories (0)');
  });
});

describe('leftoverOtherSubCount', () => {
  it('counts subs on that category that do not have a slice', () => {
    const subs = [
      { id: 'fruit', categoryId: 'groc' },
      { id: 'veg', categoryId: 'groc' },
      { id: 'dairy', categoryId: 'groc' },
      { id: 'other', categoryId: 'bills' },
    ];
    expect(leftoverOtherSubCount('groc', new Set(['fruit']), subs)).toBe(2);
    expect(leftoverOtherSubCount('groc', new Set(['fruit', 'veg', 'dairy']), subs)).toBe(
      0,
    );
  });
});

describe('budgetDateRangeCopy', () => {
  it('labels start and end on one line with a pipe', () => {
    expect(budgetDateRangeCopy('20 Aug 2026', '31 Mar 2027')).toBe(
      'Start: 20 Aug 2026    |    End: 31 Mar 2027',
    );
  });

  it('keeps No end on the End side when the card has no end date', () => {
    expect(budgetDateRangeCopy('20 Aug 2026', null)).toBe(
      'Start: 20 Aug 2026    |    End: No end',
    );
  });
});

describe('budgetFillShowsDates', () => {
  it('shows the window on the parent group', () => {
    expect(budgetFillShowsDates(null)).toBe(true);
    expect(budgetFillShowsDates(undefined)).toBe(true);
  });

  it('hides nested dates when they still match the parent', () => {
    const range = { startIso: '2026-04-01', endIso: '2027-03-31' as string | null };
    expect(budgetFillShowsDates('parent-1', range, range)).toBe(false);
  });

  it('shows nested dates when the slice is a tighter boundary', () => {
    expect(
      budgetFillShowsDates(
        'parent-1',
        { startIso: '2026-07-01', endIso: '2026-12-31' },
        { startIso: '2026-04-01', endIso: null },
      ),
    ).toBe(true);
  });
});
