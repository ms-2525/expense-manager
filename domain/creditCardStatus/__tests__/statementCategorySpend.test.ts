import {
  ANALYSIS_NONE_SUBCATEGORY_ID,
  ANALYSIS_NONE_SUBCATEGORY_NAME,
} from '@/domain/analysis';

import {
  STATEMENT_UNCATEGORIZED_ID,
  STATEMENT_UNCATEGORIZED_NAME,
  buildStatementChargeCategoryRows,
  statementChargesForCategory,
  statementChargesForSubcategory,
  type StatementChargeCategoryLine,
} from '../statementCategorySpend';

function charge(
  overrides: Partial<StatementChargeCategoryLine> & { deltaMinor: number },
): StatementChargeCategoryLine {
  return {
    categoryId: 'groceries',
    categoryName: 'Groceries',
    categoryIcon: '🛒',
    subcategoryId: null,
    subcategoryName: null,
    subcategoryIcon: null,
    ...overrides,
  };
}

describe('buildStatementChargeCategoryRows', () => {
  it('orders categories by largest absolute cycle-charge net', () => {
    const rows = buildStatementChargeCategoryRows([
      charge({
        categoryId: 'fuel',
        categoryName: 'Fuel',
        categoryIcon: '⛽',
        deltaMinor: -200_00,
      }),
      charge({ deltaMinor: -800_00 }),
    ]);
    expect(rows.map((r) => r.categoryName)).toEqual(['Groceries', 'Fuel']);
    expect(rows[0]?.amountMinor).toBe(-800_00);
  });

  it('nets refunds into the parent amount', () => {
    const rows = buildStatementChargeCategoryRows([
      charge({ deltaMinor: -500_00 }),
      charge({ deltaMinor: 100_00 }),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.amountMinor).toBe(-400_00);
    expect(rows[0]?.subs).toEqual([]);
  });

  it('hides a zero-net category', () => {
    expect(
      buildStatementChargeCategoryRows([
        charge({ deltaMinor: -100_00 }),
        charge({ deltaMinor: 100_00 }),
      ]),
    ).toEqual([]);
  });

  it('leaves unsubbed-only categories with an empty sub list', () => {
    const rows = buildStatementChargeCategoryRows([
      charge({ deltaMinor: -50_00 }),
    ]);
    expect(rows[0]?.subs).toEqual([]);
  });

  it('keeps named subs and a trailing No subcategory row when mixed', () => {
    const rows = buildStatementChargeCategoryRows([
      charge({
        subcategoryId: 'fruit',
        subcategoryName: 'Fruit',
        subcategoryIcon: '🍎',
        deltaMinor: -300_00,
      }),
      charge({ deltaMinor: -50_00 }),
    ]);
    expect(rows[0]?.subs.map((s) => s.subcategoryName)).toEqual([
      'Fruit',
      ANALYSIS_NONE_SUBCATEGORY_NAME,
    ]);
    expect(rows[0]?.subs[1]?.subcategoryId).toBe(ANALYSIS_NONE_SUBCATEGORY_ID);
    expect(rows[0]?.subs[1]?.amountMinor).toBe(-50_00);
  });

  it('buckets missing category as Others', () => {
    const rows = buildStatementChargeCategoryRows([
      charge({
        categoryId: null,
        categoryName: null,
        categoryIcon: null,
        deltaMinor: -10_00,
      }),
    ]);
    expect(rows[0]?.categoryId).toBe(STATEMENT_UNCATEGORIZED_ID);
    expect(rows[0]?.categoryName).toBe(STATEMENT_UNCATEGORIZED_NAME);
  });
});

describe('statementChargesForCategory / subcategory', () => {
  const lines = [
    charge({ deltaMinor: -10, subcategoryId: 'fruit', subcategoryName: 'Fruit' }),
    charge({ deltaMinor: -4 }),
    charge({
      categoryId: 'fuel',
      categoryName: 'Fuel',
      deltaMinor: -2,
    }),
  ];

  it('keeps the whole parent including unsubbed lines', () => {
    expect(statementChargesForCategory(lines, 'groceries')).toHaveLength(2);
  });

  it('filters a named sub and the none bucket separately', () => {
    expect(
      statementChargesForSubcategory(lines, 'groceries', 'fruit'),
    ).toHaveLength(1);
    expect(
      statementChargesForSubcategory(
        lines,
        'groceries',
        ANALYSIS_NONE_SUBCATEGORY_ID,
      ),
    ).toHaveLength(1);
  });
});
