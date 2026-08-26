import {
  budgetRangeContainedIn,
  budgetRangeContainsIso,
  clipBudgetRangeToParent,
  planChildDatesOnParentEdit,
} from '../domain/range';

describe('budgetRangeContainedIn', () => {
  const parent = { startIso: '2026-04-01', endIso: '2027-03-31' as string | null };

  it('allows a tighter inner window', () => {
    expect(
      budgetRangeContainedIn(
        { startIso: '2026-07-01', endIso: '2026-12-31' },
        parent,
      ),
    ).toBe(true);
  });

  it('rejects an inner start before the parent', () => {
    expect(
      budgetRangeContainedIn(
        { startIso: '2026-03-01', endIso: '2026-12-31' },
        parent,
      ),
    ).toBe(false);
  });

  it('rejects an open inner when the parent ends', () => {
    expect(
      budgetRangeContainedIn({ startIso: '2026-04-01', endIso: null }, parent),
    ).toBe(false);
  });

  it('allows an open inner only when the parent is also open', () => {
    expect(
      budgetRangeContainedIn(
        { startIso: '2026-07-01', endIso: null },
        { startIso: '2026-04-01', endIso: null },
      ),
    ).toBe(true);
  });
});

describe('budgetRangeContainsIso', () => {
  it('includes the end day and rejects the day after', () => {
    expect(budgetRangeContainsIso('2026-06-30', '2026-04-01', '2026-06-30')).toBe(
      true,
    );
    expect(budgetRangeContainsIso('2026-07-01', '2026-04-01', '2026-06-30')).toBe(
      false,
    );
  });
});

describe('clipBudgetRangeToParent', () => {
  it('clamps an overflowing inner end to the parent end', () => {
    expect(
      clipBudgetRangeToParent(
        { startIso: '2026-07-01', endIso: '2027-06-30' },
        { startIso: '2026-04-01', endIso: '2027-03-31' },
      ),
    ).toEqual({ startIso: '2026-07-01', endIso: '2027-03-31' });
  });

  it('returns null when the windows do not overlap', () => {
    expect(
      clipBudgetRangeToParent(
        { startIso: '2026-07-01', endIso: '2026-09-30' },
        { startIso: '2026-10-01', endIso: '2027-03-31' },
      ),
    ).toBeNull();
  });
});

describe('planChildDatesOnParentEdit', () => {
  it('copies the new parent window when the slice still matched the old one', () => {
    expect(
      planChildDatesOnParentEdit({
        previousParent: { startIso: '2026-04-01', endIso: '2027-03-31' },
        nextParent: { startIso: '2026-04-01', endIso: '2026-12-31' },
        child: { startIso: '2026-04-01', endIso: '2027-03-31' },
      }),
    ).toEqual({ startIso: '2026-04-01', endIso: '2026-12-31' });
  });

  it('keeps a tighter slice when the parent grows', () => {
    expect(
      planChildDatesOnParentEdit({
        previousParent: { startIso: '2026-04-01', endIso: '2027-03-31' },
        nextParent: { startIso: '2026-04-01', endIso: '2028-03-31' },
        child: { startIso: '2026-07-01', endIso: '2026-09-30' },
      }),
    ).toEqual({ startIso: '2026-07-01', endIso: '2026-09-30' });
  });
});
