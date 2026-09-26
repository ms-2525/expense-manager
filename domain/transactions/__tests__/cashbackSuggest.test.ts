import { formatPercentLabel } from '@/domain/money';

import {
  suggestCashbackPercents,
  type CashbackSuggestMatch,
  type CashbackSuggestPill,
  type CashbackSuggestSpend,
} from '../cashbackSuggest';

const MATCH: CashbackSuggestMatch = {
  accountId: 'hdfc',
  categoryId: 'dining',
  subcategoryId: null,
  payeeId: null,
};

function spend(
  overrides: Partial<CashbackSuggestSpend> = {},
): CashbackSuggestSpend {
  return {
    accountId: 'hdfc',
    categoryId: 'dining',
    subcategoryId: null,
    payeeId: null,
    percentBp: 500,
    ...overrides,
  };
}

function times(
  n: number,
  overrides: Partial<CashbackSuggestSpend> = {},
): CashbackSuggestSpend[] {
  return Array.from({ length: n }, () => spend(overrides));
}

const EMPTY = { pills: [] as CashbackSuggestPill[], autoFillPercentBp: null };

describe('suggestCashbackPercents', () => {
  it.each([
    {
      name: 'empty input → no pills, no auto-fill',
      spends: [] as CashbackSuggestSpend[],
      match: MATCH,
      ...EMPTY,
    },
    {
      name: 'no category on the match → empty even when history exists',
      spends: times(3),
      match: { ...MATCH, categoryId: null },
      ...EMPTY,
    },
    {
      name: 'empty-string category on the match → empty',
      spends: times(3),
      match: { ...MATCH, categoryId: '' },
      ...EMPTY,
    },
    {
      name: 'other account’s spends do not count',
      spends: times(4, { accountId: 'sbi', percentBp: 500 }),
      match: MATCH,
      ...EMPTY,
    },
    {
      name: 'named sub does not match empty-sub history',
      spends: times(4, { percentBp: 500 }),
      match: { ...MATCH, subcategoryId: 'swiggy' },
      ...EMPTY,
    },
    {
      name: 'empty sub does not match named-sub history',
      spends: times(4, { subcategoryId: 'swiggy', percentBp: 500 }),
      match: MATCH,
      ...EMPTY,
    },
    {
      name: 'named payee does not fall back to no-payee (not category-only)',
      spends: times(4, { percentBp: 100 }),
      match: { ...MATCH, payeeId: 'swiggy' },
      ...EMPTY,
    },
    {
      name: 'empty payee does not mix in a named-payee bucket',
      spends: times(4, { payeeId: 'swiggy', percentBp: 100 }),
      match: MATCH,
      ...EMPTY,
    },
    {
      name: 'different category does not count',
      spends: times(4, { categoryId: 'fuel', percentBp: 100 }),
      match: MATCH,
      ...EMPTY,
    },
    {
      name: 'no-rate only → no pills, no auto-fill',
      spends: times(5, { percentBp: null }),
      match: MATCH,
      ...EMPTY,
    },
    {
      name: 'stored 0% is a pill; blank is not',
      spends: [...times(3, { percentBp: 0 }), spend({ percentBp: null })],
      match: MATCH,
      pills: [{ percentBp: 0, usageSharePct: 75 }],
      autoFillPercentBp: null,
    },
    {
      name: '7× 1%, 2× 5%, 1× blank of 10 → 70 then 20, no auto-fill',
      spends: [
        ...times(7, { percentBp: 100 }),
        ...times(2, { percentBp: 500 }),
        spend({ percentBp: null }),
      ],
      match: MATCH,
      pills: [
        { percentBp: 100, usageSharePct: 70 },
        { percentBp: 500, usageSharePct: 20 },
      ],
      autoFillPercentBp: null,
    },
    {
      name: '10× 5% → one pill usage 100 and auto-fill 5%',
      spends: times(10, { percentBp: 500 }),
      match: MATCH,
      pills: [{ percentBp: 500, usageSharePct: 100 }],
      autoFillPercentBp: 500,
    },
    {
      name: '10× explicit 0% → auto-fill 0%',
      spends: times(10, { percentBp: 0 }),
      match: MATCH,
      pills: [{ percentBp: 0, usageSharePct: 100 }],
      autoFillPercentBp: 0,
    },
    {
      name: '9× 5%, 1× blank → 90, no auto-fill',
      spends: [...times(9, { percentBp: 500 }), spend({ percentBp: null })],
      match: MATCH,
      pills: [{ percentBp: 500, usageSharePct: 90 }],
      autoFillPercentBp: null,
    },
    {
      name: 'sort: same usage → higher % first',
      spends: [...times(5, { percentBp: 100 }), ...times(5, { percentBp: 500 })],
      match: MATCH,
      pills: [
        { percentBp: 500, usageSharePct: 50 },
        { percentBp: 100, usageSharePct: 50 },
      ],
      autoFillPercentBp: null,
    },
    {
      name: 'sort: higher usage first even when that % is smaller',
      spends: [...times(7, { percentBp: 100 }), ...times(3, { percentBp: 500 })],
      match: MATCH,
      pills: [
        { percentBp: 100, usageSharePct: 70 },
        { percentBp: 500, usageSharePct: 30 },
      ],
      autoFillPercentBp: null,
    },
    {
      name: 'share 1/8 = 12.5 rounds half-away-from-zero to 13',
      spends: [...times(1, { percentBp: 100 }), ...times(7, { percentBp: 500 })],
      match: MATCH,
      pills: [
        { percentBp: 500, usageSharePct: 88 },
        { percentBp: 100, usageSharePct: 13 },
      ],
      autoFillPercentBp: null,
    },
    {
      name: 'two 5% rows still one 5% pill (no point-value split)',
      spends: [spend({ percentBp: 500 }), spend({ percentBp: 500 })],
      match: MATCH,
      pills: [{ percentBp: 500, usageSharePct: 100 }],
      autoFillPercentBp: 500,
    },
    {
      name: 'named payee uses only that payee’s history',
      spends: [
        ...times(8, { payeeId: 'swiggy', percentBp: 100 }),
        ...times(2, { payeeId: 'swiggy', percentBp: 500 }),
        ...times(10, { payeeId: null, percentBp: 500 }),
      ],
      match: { ...MATCH, payeeId: 'swiggy' },
      pills: [
        { percentBp: 100, usageSharePct: 80 },
        { percentBp: 500, usageSharePct: 20 },
      ],
      autoFillPercentBp: null,
    },
    {
      name: 'named sub uses only that sub’s history',
      spends: [
        ...times(4, { subcategoryId: 'swiggy', percentBp: 100 }),
        ...times(6, { subcategoryId: null, percentBp: 500 }),
      ],
      match: { ...MATCH, subcategoryId: 'swiggy' },
      pills: [{ percentBp: 100, usageSharePct: 100 }],
      autoFillPercentBp: 100,
    },
  ])('$name', ({ spends, match, pills, autoFillPercentBp }) => {
    expect(suggestCashbackPercents(spends, match)).toEqual({
      pills,
      autoFillPercentBp,
    });
  });

  it('demo fixture copy is 1% (~70%) then 5% (~20%)', () => {
    const result = suggestCashbackPercents(
      [
        ...times(7, { percentBp: 100 }),
        ...times(2, { percentBp: 500 }),
        spend({ percentBp: null }),
      ],
      MATCH,
    );
    expect(
      result.pills.map(
        (p) => `${formatPercentLabel(p.percentBp)} (~${p.usageSharePct}%)`,
      ),
    ).toEqual(['1% (~70%)', '5% (~20%)']);
    expect(result.autoFillPercentBp).toBeNull();
  });
});
