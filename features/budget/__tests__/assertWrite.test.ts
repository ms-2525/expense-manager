import { assertWrite, type BudgetWriteResult } from '../domain/assertWrite';
import type { BudgetDefinition } from '../domain/types';

function writeError(result: BudgetWriteResult) {
  if (result.ok) throw new Error('expected write to fail');
  return result.error;
}

const GROCERIES = 'cat-groc';

function card(overrides: Partial<BudgetDefinition> = {}): BudgetDefinition {
  return {
    id: 'b-groc',
    categoryId: GROCERIES,
    subcategoryId: null,
    parentBudgetId: null,
    grain: 'month',
    amountMinor: 1_500_000,
    startIso: '2026-04-01',
    endIso: '2027-03-31',
    ...overrides,
  };
}

function fruit(overrides: Partial<BudgetDefinition> = {}): BudgetDefinition {
  return card({
    id: 'b-fruit',
    subcategoryId: 'sub-fruit',
    parentBudgetId: 'b-groc',
    amountMinor: 1_200_000,
    ...overrides,
  });
}

describe('assertWrite', () => {
  it('rejects zero / negative / non-integer amount', () => {
    expect(assertWrite({ payload: card({ amountMinor: 0 }), existing: [] }).ok).toBe(
      false,
    );
    expect(
      writeError(assertWrite({ payload: card({ amountMinor: -1 }), existing: [] }))
        .code,
    ).toBe('amount_not_positive');
    expect(
      writeError(
        assertWrite({ payload: card({ amountMinor: 10.5 }), existing: [] }),
      ).code,
    ).toBe('amount_not_positive');
  });

  it('rejects end before start', () => {
    const result = assertWrite({
      payload: card({ startIso: '2026-08-10', endIso: '2026-08-09' }),
      existing: [],
    });
    expect(result).toEqual({
      ok: false,
      error: { code: 'end_before_start' },
    });
  });

  it('allows 30 Jun then 1 Jul; rejects same-day overlap', () => {
    const first = card({
      id: 'apr',
      startIso: '2026-04-01',
      endIso: '2026-06-30',
    });
    const adjacent = card({
      id: 'jul',
      startIso: '2026-07-01',
      endIso: null,
    });
    expect(assertWrite({ payload: adjacent, existing: [first] }).ok).toBe(true);

    const sameDay = card({
      id: 'jul',
      startIso: '2026-06-30',
      endIso: '2026-12-31',
    });
    expect(writeError(assertWrite({ payload: sameDay, existing: [first] })).code).toBe(
      'overlap_range',
    );
  });

  it('second Groceries Month while first has no end is overlap_open_ended and does not mutate', () => {
    const open = card({ id: 'open', startIso: '2026-04-01', endIso: null });
    const frozen = { ...open };
    const second = card({
      id: 'later',
      startIso: '2026-07-01',
      endIso: '2026-12-31',
    });
    const result = assertWrite({ payload: second, existing: [open] });
    expect(writeError(result).code).toBe('overlap_open_ended');
    expect(open.endIso).toBeNull();
    expect(open).toEqual(frozen);
  });

  it('overlapping closed ranges is overlap_range', () => {
    const first = card({
      id: 'a',
      startIso: '2026-04-01',
      endIso: '2026-08-31',
    });
    const second = card({
      id: 'b',
      startIso: '2026-08-01',
      endIso: '2026-12-31',
    });
    expect(
      writeError(assertWrite({ payload: second, existing: [first] })).code,
    ).toBe('overlap_range');
  });

  it('allows Groceries Month and Groceries Year together', () => {
    const month = card({ grain: 'month' });
    const year = card({ id: 'year', grain: 'year' });
    expect(assertWrite({ payload: year, existing: [month] }).ok).toBe(true);
  });

  it('Fruit 20k vs Groceries 15k is sub_sum_exceeds_parent with leftover 15k', () => {
    const groc = card();
    const result = assertWrite({
      payload: fruit({ amountMinor: 2_000_000 }),
      existing: [groc],
    });
    expect(writeError(result)).toEqual({
      code: 'sub_sum_exceeds_parent',
      leftoverMinor: 1_500_000,
      parentAmountMinor: 1_500_000,
    });
  });

  it('Fruit 2k + Veg 13k = 15k allowed; Veg 14k after Fruit 2k rejected', () => {
    const groc = card();
    const fruit2k = fruit({ amountMinor: 200_000 });
    expect(
      assertWrite({
        payload: fruit({
          id: 'b-veg',
          subcategoryId: 'sub-veg',
          amountMinor: 1_300_000,
        }),
        existing: [groc, fruit2k],
      }).ok,
    ).toBe(true);
    expect(
      writeError(
        assertWrite({
          payload: fruit({
            id: 'b-veg',
            subcategoryId: 'sub-veg',
            amountMinor: 1_400_000,
          }),
          existing: [groc, fruit2k],
        }),
      ),
    ).toEqual({
      code: 'sub_sum_exceeds_parent',
      leftoverMinor: 1_300_000,
      parentAmountMinor: 1_500_000,
    });
  });

  it('rejects lowering parent below slice sum', () => {
    const groc = card({ amountMinor: 1_500_000 });
    const fruit12 = fruit();
    const result = assertWrite({
      payload: card({ amountMinor: 1_000_000 }),
      existing: [groc, fruit12],
    });
    expect(writeError(result).code).toBe('parent_below_sub_sum');
    expect(writeError(result).sliceSumMinor).toBe(1_200_000);
  });

  it('rejects a sub without a parent', () => {
    expect(writeError(assertWrite({ payload: fruit(), existing: [] })).code).toBe(
      'sub_without_parent',
    );
  });

  it('asks to pick a sub-category when the parent exists but the sub is blank', () => {
    const groc = card();
    expect(
      writeError(
        assertWrite({
          payload: fruit({ subcategoryId: null }),
          existing: [groc],
        }),
      ).code,
    ).toBe('sub_blank');
  });

  it('rejects a sub whose grain does not copy the parent', () => {
    const groc = card();
    expect(
      writeError(
        assertWrite({
          payload: fruit({ grain: 'year' }),
          existing: [groc],
        }),
      ).code,
    ).toBe('sub_without_parent');
  });

  it('allows a tighter sub window inside the parent', () => {
    const groc = card();
    expect(
      assertWrite({
        payload: fruit({ startIso: '2026-07-01', endIso: '2026-12-31' }),
        existing: [groc],
      }).ok,
    ).toBe(true);
  });

  it('allows a sub end or a blank end when the parent has no end', () => {
    const groc = card({ endIso: null });
    expect(
      assertWrite({
        payload: fruit({ startIso: '2026-07-01', endIso: '2026-12-31' }),
        existing: [groc],
      }).ok,
    ).toBe(true);
    expect(
      assertWrite({
        payload: fruit({ startIso: '2026-07-01', endIso: null }),
        existing: [groc],
      }).ok,
    ).toBe(true);
  });

  it('rejects a sub that starts before the parent or ends after it', () => {
    const groc = card();
    expect(
      writeError(
        assertWrite({
          payload: fruit({ startIso: '2026-03-01' }),
          existing: [groc],
        }),
      ).code,
    ).toBe('sub_dates_outside_parent');
    expect(
      writeError(
        assertWrite({
          payload: fruit({ endIso: '2027-06-30' }),
          existing: [groc],
        }),
      ).code,
    ).toBe('sub_dates_outside_parent');
  });

  it('rejects an open-ended sub when the parent has an end', () => {
    const groc = card();
    expect(
      writeError(
        assertWrite({
          payload: fruit({ endIso: null }),
          existing: [groc],
        }),
      ).code,
    ).toBe('sub_dates_outside_parent');
  });

  it('rejects moving a parent so a tighter slice no longer fits', () => {
    const groc = card({
      startIso: '2026-04-01',
      endIso: '2027-03-31',
    });
    const fruitSlice = fruit({
      startIso: '2026-07-01',
      endIso: '2026-09-30',
    });
    expect(
      writeError(
        assertWrite({
          payload: card({
            startIso: '2026-10-01',
            endIso: '2027-03-31',
          }),
          existing: [groc, fruitSlice],
        }),
      ).code,
    ).toBe('sub_dates_outside_parent');
  });

  it('caps Fruit on the July parent against July amount only', () => {
    const apr = card({
      id: 'apr',
      startIso: '2026-04-01',
      endIso: '2026-06-30',
      amountMinor: 1_500_000,
    });
    const jul = card({
      id: 'jul',
      startIso: '2026-07-01',
      endIso: null,
      amountMinor: 2_000_000,
    });
    const julFruit = fruit({
      parentBudgetId: 'jul',
      startIso: '2026-07-01',
      endIso: null,
      amountMinor: 1_800_000,
    });
    expect(assertWrite({ payload: julFruit, existing: [apr, jul] }).ok).toBe(
      true,
    );
    expect(
      writeError(
        assertWrite({
          payload: fruit({
            parentBudgetId: 'jul',
            startIso: '2026-07-01',
            endIso: null,
            amountMinor: 2_100_000,
          }),
          existing: [apr, jul],
        }),
      ).leftoverMinor,
    ).toBe(2_000_000);
  });
});
