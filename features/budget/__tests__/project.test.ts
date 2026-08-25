import { project } from '../domain/project';
import { sortCards } from '../domain/sort';
import type {
  BudgetProjectInput,
  BudgetSpendLine,
  BudgetWindow,
} from '../domain/types';

const GROCERIES = 'cat-groc';
const SALARY = 'cat-sal';
const FRUIT = 'sub-fruit';
const VEG = 'sub-veg';

const AUG: BudgetWindow = {
  grain: 'month',
  startIso: '2026-08-01',
  endIso: '2026-08-31',
};

function parent(
  overrides: Partial<BudgetProjectInput> = {},
): BudgetProjectInput {
  return {
    id: 'b-groc',
    categoryId: GROCERIES,
    subcategoryId: null,
    parentBudgetId: null,
    grain: 'month',
    amountMinor: 1_500_000,
    startIso: '2026-04-01',
    endIso: '2027-03-31',
    flow: 'expense',
    name: 'Groceries',
    ...overrides,
  };
}

function fruitSlice(
  overrides: Partial<BudgetProjectInput> = {},
): BudgetProjectInput {
  return {
    id: 'b-fruit',
    categoryId: GROCERIES,
    subcategoryId: FRUIT,
    parentBudgetId: 'b-groc',
    grain: 'month',
    amountMinor: 1_200_000,
    startIso: '2026-04-01',
    endIso: '2027-03-31',
    flow: 'expense',
    name: 'Fruit',
    ...overrides,
  };
}

function line(overrides: Partial<BudgetSpendLine> = {}): BudgetSpendLine {
  return {
    transactionDate: '2026-08-10',
    type: 'expense',
    amountMinor: 100_000,
    categoryId: GROCERIES,
    subcategoryId: null,
    categoryIsInvestment: false,
    ...overrides,
  };
}

function run(
  definitions: BudgetProjectInput[],
  lines: BudgetSpendLine[],
  window: BudgetWindow = AUG,
) {
  return project({ definitions, lines, window });
}

describe('project leftover + tones', () => {
  it('with no slices, parent spent is all category postings vs typed amount', () => {
    const groc = parent();
    const [row] = run(
      [groc],
      [
        line({ amountMinor: 200_000, subcategoryId: FRUIT }),
        line({ amountMinor: 50_000, subcategoryId: null }),
      ],
    );
    expect(row.fillAmountMinor).toBe(1_500_000);
    expect(row.spentMinor).toBe(250_000);
    expect(row.remainingMinor).toBe(1_250_000);
    expect(row.percent).toBe(Math.floor((250_000 * 100) / 1_500_000));
    expect(row.tone).toBe('under');
    expect(row.active).toBe(true);
  });

  it('Groceries 15k + Fruit 12k: leftover fill 3k; leftover spent is Veg + no-sub only', () => {
    const groc = parent();
    const fruit = fruitSlice();
    const rows = run(
      [groc, fruit],
      [
        line({ amountMinor: 400_000, subcategoryId: FRUIT }),
        line({ amountMinor: 80_000, subcategoryId: VEG }),
        line({ amountMinor: 20_000, subcategoryId: null }),
      ],
    );
    const parentRow = rows.find((r) => r.id === 'b-groc')!;
    const fruitRow = rows.find((r) => r.id === 'b-fruit')!;
    expect(parentRow.fillAmountMinor).toBe(300_000);
    expect(parentRow.totalAmountMinor).toBe(1_500_000);
    expect(parentRow.spentMinor).toBe(100_000);
    expect(fruitRow.fillAmountMinor).toBe(1_200_000);
    expect(fruitRow.spentMinor).toBe(400_000);
  });

  it('adding a Veg slice moves Veg spend out of leftover and shrinks leftover', () => {
    const groc = parent();
    const fruit = fruitSlice();
    const veg = fruitSlice({
      id: 'b-veg',
      subcategoryId: VEG,
      amountMinor: 100_000,
      name: 'Veg',
    });
    const lines = [
      line({ amountMinor: 400_000, subcategoryId: FRUIT }),
      line({ amountMinor: 80_000, subcategoryId: VEG }),
      line({ amountMinor: 20_000, subcategoryId: null }),
    ];
    const before = run([groc, fruit], lines);
    const after = run([groc, fruit, veg], lines);
    expect(before.find((r) => r.id === 'b-groc')!.fillAmountMinor).toBe(300_000);
    expect(before.find((r) => r.id === 'b-groc')!.spentMinor).toBe(100_000);
    expect(after.find((r) => r.id === 'b-groc')!.fillAmountMinor).toBe(200_000);
    expect(after.find((r) => r.id === 'b-groc')!.spentMinor).toBe(20_000);
    expect(after.find((r) => r.id === 'b-veg')!.spentMinor).toBe(80_000);
  });

  it('leftover 0 + other spend → parent over without dividing by zero', () => {
    const groc = parent();
    const fruit = fruitSlice({ amountMinor: 1_500_000 });
    const [row] = run(
      [groc, fruit],
      [line({ amountMinor: 50_000, subcategoryId: VEG })],
    ).filter((r) => r.id === 'b-groc');
    expect(row.fillAmountMinor).toBe(0);
    expect(row.spentMinor).toBe(50_000);
    expect(row.remainingMinor).toBe(-50_000);
    expect(row.tone).toBe('over');
    expect(row.percent).toBe(100);
    expect(Number.isFinite(row.percent)).toBe(true);
  });

  it('Fruit posting fills Fruit Month, not Groceries Month leftover, but does fill Groceries Year without a Fruit slice', () => {
    const monthParent = parent({ id: 'm', grain: 'month' });
    const monthFruit = fruitSlice({
      id: 'mf',
      parentBudgetId: 'm',
      grain: 'month',
    });
    const yearParent = parent({
      id: 'y',
      grain: 'year',
      startIso: '2026-04-01',
      endIso: '2027-03-31',
    });
    const fruitLine = line({
      amountMinor: 200_000,
      subcategoryId: FRUIT,
      transactionDate: '2026-08-12',
    });
    const monthWin: BudgetWindow = AUG;
    const yearWin: BudgetWindow = {
      grain: 'year',
      startIso: '2026-04-01',
      endIso: '2027-03-31',
    };
    const monthRows = run([monthParent, monthFruit], [fruitLine], monthWin);
    const yearRows = run([yearParent], [fruitLine], yearWin);
    expect(monthRows.find((r) => r.id === 'mf')!.spentMinor).toBe(200_000);
    expect(monthRows.find((r) => r.id === 'm')!.spentMinor).toBe(0);
    expect(yearRows.find((r) => r.id === 'y')!.spentMinor).toBe(200_000);
  });

  it('deleting the Fruit slice returns Fruit spend to leftover', () => {
    const groc = parent();
    const fruit = fruitSlice();
    const fruitLine = line({ amountMinor: 200_000, subcategoryId: FRUIT });
    const withSlice = run([groc, fruit], [fruitLine]);
    const without = run([groc], [fruitLine]);
    expect(withSlice.find((r) => r.id === 'b-groc')!.spentMinor).toBe(0);
    expect(without.find((r) => r.id === 'b-groc')!.spentMinor).toBe(200_000);
    expect(without.find((r) => r.id === 'b-groc')!.fillAmountMinor).toBe(
      1_500_000,
    );
  });

  it('refund reduces spent on the matching card', () => {
    const groc = parent();
    const fruit = fruitSlice();
    const rows = run(
      [groc, fruit],
      [
        line({ amountMinor: 400_000, subcategoryId: FRUIT }),
        line({ amountMinor: -100_000, subcategoryId: FRUIT }),
      ],
    );
    expect(rows.find((r) => r.id === 'b-fruit')!.spentMinor).toBe(300_000);
  });

  it('ignores transfers', () => {
    const groc = parent();
    const [row] = run(
      [groc],
      [line({ type: 'transfer', amountMinor: 500_000 })],
    );
    expect(row.spentMinor).toBe(0);
  });

  it('close tone uses spent * 10 >= fill * 9, not float division', () => {
    const groc = parent({ amountMinor: 1_000 });
    const close = run([groc], [line({ amountMinor: 900 })]);
    const under = run([groc], [line({ amountMinor: 899 })]);
    expect(close[0]!.tone).toBe('close');
    expect(under[0]!.tone).toBe('under');
    expect(900 * 10 >= 1_000 * 9).toBe(true);
    expect(899 * 10 >= 1_000 * 9).toBe(false);
  });

  it('percent is floor(spent * 100 / leftover fill); overshoot may exceed 100', () => {
    const groc = parent();
    const fruit = fruitSlice();
    const [row] = run(
      [groc, fruit],
      [line({ amountMinor: 400_000, subcategoryId: VEG })],
    ).filter((r) => r.id === 'b-groc');
    expect(row.fillAmountMinor).toBe(300_000);
    expect(row.percent).toBe(Math.floor((400_000 * 100) / 300_000));
    expect(row.percent).toBeGreaterThan(100);
    expect(row.tone).toBe('over');
  });

  it('income uses the same 90% split flipped: behind / close / cleared', () => {
    const salary = parent({
      id: 'b-sal',
      categoryId: SALARY,
      amountMinor: 8_000_000,
      flow: 'income',
      name: 'Salary',
    });
    const behind = run(
      [salary],
      [
        line({
          type: 'income',
          categoryId: SALARY,
          amountMinor: 2_000_000,
        }),
      ],
    )[0]!;
    const close = run(
      [salary],
      [
        line({
          type: 'income',
          categoryId: SALARY,
          amountMinor: 7_500_000,
        }),
      ],
    )[0]!;
    const cleared = run(
      [salary],
      [
        line({
          type: 'income',
          categoryId: SALARY,
          amountMinor: 8_000_000,
        }),
      ],
    )[0]!;
    expect(behind.tone).toBe('behind');
    expect(close.tone).toBe('close');
    expect(cleared.tone).toBe('cleared');
  });

  it('investment flow only counts investment-marked expense', () => {
    const sip = parent({
      id: 'b-sip',
      flow: 'investment',
      name: 'SIP',
    });
    const [row] = run(
      [sip],
      [
        line({ amountMinor: 100_000, categoryIsInvestment: false }),
        line({ amountMinor: 40_000, categoryIsInvestment: true }),
      ],
    );
    expect(row.spentMinor).toBe(40_000);
  });
});

describe('project time boxes', () => {
  it('repeats the same fill in every in-force box', () => {
    const groc = parent({
      startIso: '2026-04-01',
      endIso: '2027-03-31',
    });
    const jul = run(
      [groc],
      [line({ transactionDate: '2026-07-02', amountMinor: 10_000 })],
      { grain: 'month', startIso: '2026-07-01', endIso: '2026-07-31' },
    )[0]!;
    const aug = run(
      [groc],
      [line({ transactionDate: '2026-08-02', amountMinor: 10_000 })],
      AUG,
    )[0]!;
    expect(jul.fillAmountMinor).toBe(1_500_000);
    expect(aug.fillAmountMinor).toBe(1_500_000);
    expect(jul.active).toBe(true);
    expect(aug.active).toBe(true);
  });

  it('partial first/last box clips spend to start/end but keeps full fill (not prorated)', () => {
    const groc = parent({
      startIso: '2026-08-15',
      endIso: '2026-08-20',
    });
    const [row] = run(
      [groc],
      [
        line({ transactionDate: '2026-08-10', amountMinor: 50_000 }),
        line({ transactionDate: '2026-08-16', amountMinor: 80_000 }),
        line({ transactionDate: '2026-08-25', amountMinor: 90_000 }),
      ],
    );
    expect(row.active).toBe(true);
    expect(row.fillAmountMinor).toBe(1_500_000);
    expect(row.spentMinor).toBe(80_000);
    expect(row.clipStartIso).toBe('2026-08-15');
    expect(row.clipEndIso).toBe('2026-08-20');
  });

  it('open-ended card stays active in future boxes', () => {
    const groc = parent({ startIso: '2026-04-01', endIso: null });
    const [row] = run([groc], [], {
      grain: 'month',
      startIso: '2028-01-01',
      endIso: '2028-01-31',
    });
    expect(row.active).toBe(true);
    expect(row.fillAmountMinor).toBe(1_500_000);
  });

  it('outside start–end is not_active, spent 0, percent null', () => {
    const groc = parent({
      startIso: '2026-04-01',
      endIso: '2026-06-30',
    });
    const [row] = run(
      [groc],
      [line({ transactionDate: '2026-08-10', amountMinor: 50_000 })],
      AUG,
    );
    expect(row.active).toBe(false);
    expect(row.spentMinor).toBe(0);
    expect(row.percent).toBeNull();
    expect(row.tone).toBeNull();
  });
});

describe('sortCards', () => {
  it('expense highest % first; income lowest first; inactive last; name A→Z ties', () => {
    const a = parent({
      id: 'a',
      name: 'Alpha',
      categoryId: 'c-a',
      amountMinor: 1_000,
    });
    const b = parent({
      id: 'b',
      name: 'Beta',
      categoryId: 'c-b',
      amountMinor: 1_000,
    });
    const closed = parent({
      id: 'c',
      name: 'Closed',
      categoryId: 'c-c',
      amountMinor: 1_000,
      startIso: '2025-01-01',
      endIso: '2025-01-31',
    });
    const d = parent({
      id: 'd',
      name: 'Delta',
      categoryId: 'c-d',
      amountMinor: 1_000,
    });
    const rows = run(
      [a, b, closed, d],
      [
        line({ categoryId: 'c-a', amountMinor: 500 }),
        line({ categoryId: 'c-b', amountMinor: 900 }),
        line({ categoryId: 'c-d', amountMinor: 500 }),
      ],
    );
    const names = sortCards(rows).map((g) => g.parent.name);
    expect(names[0]).toBe('Beta');
    expect(names.slice(1, 3)).toEqual(['Alpha', 'Delta']);
    expect(names[3]).toBe('Closed');

    const incomeRows = run(
      [
        parent({
          id: 's1',
          categoryId: 'inc-a',
          name: 'A-behind',
          flow: 'income',
          amountMinor: 1_000,
        }),
        parent({
          id: 's2',
          categoryId: 'inc-b',
          name: 'B-cleared',
          flow: 'income',
          amountMinor: 1_000,
        }),
      ],
      [
        line({ type: 'income', categoryId: 'inc-a', amountMinor: 100 }),
        line({ type: 'income', categoryId: 'inc-b', amountMinor: 1_000 }),
      ],
    );
    expect(sortCards(incomeRows).map((g) => g.parent.name)).toEqual([
      'A-behind',
      'B-cleared',
    ]);
  });

  it('sorts children inside a parent the same way', () => {
    const groc = parent();
    const fruit = fruitSlice({ name: 'Fruit', amountMinor: 500_000 });
    const veg = fruitSlice({
      id: 'b-veg',
      subcategoryId: VEG,
      name: 'Veg',
      amountMinor: 500_000,
    });
    const rows = run(
      [groc, fruit, veg],
      [
        line({ subcategoryId: FRUIT, amountMinor: 400_000 }),
        line({ subcategoryId: VEG, amountMinor: 100_000 }),
      ],
    );
    const group = sortCards(rows)[0]!;
    expect(group.children.map((c) => c.name)).toEqual(['Fruit', 'Veg']);
  });
});
