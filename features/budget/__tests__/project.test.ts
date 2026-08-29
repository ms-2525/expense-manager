import { leftoverCardId } from '../domain/match';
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
    transactionId: 't1',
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
  it('counts spend on the window start and end, not the adjacent days', () => {
    const groc = parent();
    const rows = run(
      [groc],
      [
        line({ transactionId: 'start', amountMinor: 100_000, transactionDate: '2026-08-01' }),
        line({ transactionId: 'end', amountMinor: 50_000, transactionDate: '2026-08-31' }),
        line({ transactionId: 'before', amountMinor: 9_000, transactionDate: '2026-07-31' }),
        line({ transactionId: 'after', amountMinor: 8_000, transactionDate: '2026-09-01' }),
      ],
    );
    expect(rows[0]!.spentMinor).toBe(150_000);
    expect(rows[0]!.remainingMinor).toBe(1_350_000);
  });

  it('with no slices, parent spent is all category postings vs typed amount', () => {
    const groc = parent();
    const rows = run(
      [groc],
      [
        line({ amountMinor: 200_000, subcategoryId: FRUIT }),
        line({ amountMinor: 50_000, subcategoryId: null }),
      ],
    );
    const [row] = rows;
    expect(row.fillAmountMinor).toBe(1_500_000);
    expect(row.spentMinor).toBe(250_000);
    expect(row.remainingMinor).toBe(1_250_000);
    expect(row.percent).toBe(Math.floor((250_000 * 100) / 1_500_000));
    expect(row.tone).toBe('under');
    expect(row.active).toBe(true);
    expect(rows.find((r) => r.isLeftover)).toBeUndefined();
  });

  it('Groceries 15k + Fruit 12k: parent keeps 15k; leftover inner card is Veg + no-sub only', () => {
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
    const leftover = rows.find((r) => r.id === leftoverCardId('b-groc'))!;
    const fruitRow = rows.find((r) => r.id === 'b-fruit')!;
    expect(parentRow.fillAmountMinor).toBe(1_500_000);
    expect(parentRow.spentMinor).toBe(500_000);
    expect(parentRow.isLeftover).toBe(false);
    expect(leftover.isLeftover).toBe(true);
    expect(leftover.fillAmountMinor).toBe(300_000);
    expect(leftover.spentMinor).toBe(100_000);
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
    const leftoverId = leftoverCardId('b-groc');
    expect(before.find((r) => r.id === 'b-groc')!.fillAmountMinor).toBe(
      1_500_000,
    );
    expect(before.find((r) => r.id === leftoverId)!.fillAmountMinor).toBe(
      300_000,
    );
    expect(before.find((r) => r.id === leftoverId)!.spentMinor).toBe(100_000);
    expect(after.find((r) => r.id === leftoverId)!.fillAmountMinor).toBe(
      200_000,
    );
    expect(after.find((r) => r.id === leftoverId)!.spentMinor).toBe(20_000);
    expect(after.find((r) => r.id === 'b-veg')!.spentMinor).toBe(80_000);
    expect(after.find((r) => r.id === 'b-groc')!.spentMinor).toBe(500_000);
  });

  it('fully assigned parent (leftover fill 0) omits leftover and counts only the budgeted sub, not other Shopping', () => {
    const groc = parent();
    const fruit = fruitSlice({ amountMinor: 1_500_000 });
    const rows = run(
      [groc, fruit],
      [line({ amountMinor: 50_000, subcategoryId: VEG })],
    );
    expect(rows.find((r) => r.id === leftoverCardId('b-groc'))).toBeUndefined();
    const parentRow = rows.find((r) => r.id === 'b-groc')!;
    expect(parentRow.fillAmountMinor).toBe(1_500_000);
    expect(parentRow.spentMinor).toBe(0);
    expect(parentRow.rawNetMinor).toBe(0);
    expect(parentRow.remainingMinor).toBe(1_500_000);
    expect(parentRow.percent).toBe(0);
    expect(parentRow.tone).toBe('under');
  });

  it('fully assigned parent omits leftover in a box before the start date', () => {
    const groc = parent({
      amountMinor: 500_000,
      startIso: '2026-08-01',
      endIso: null,
    });
    const fruit = fruitSlice({
      amountMinor: 500_000,
      startIso: '2026-08-01',
      endIso: null,
    });
    const jul: BudgetWindow = {
      grain: 'month',
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    };
    const rows = run([groc, fruit], [], jul);
    expect(rows.find((r) => r.id === leftoverCardId('b-groc'))).toBeUndefined();
    expect(rows.find((r) => r.id === 'b-groc')!.active).toBe(false);
    expect(rows.find((r) => r.id === 'b-fruit')!.active).toBe(false);
    expect(rows.find((r) => r.id === 'b-groc')!.fillAmountMinor).toBe(500_000);
    expect(rows.find((r) => r.id === 'b-fruit')!.fillAmountMinor).toBe(500_000);
  });

  it('inactive leftover fill stays typed leftover, not the full parent', () => {
    const groc = parent({
      amountMinor: 1_500_000,
      startIso: '2026-08-01',
      endIso: null,
    });
    const fruit = fruitSlice({
      amountMinor: 1_200_000,
      startIso: '2026-08-01',
      endIso: null,
    });
    const jul: BudgetWindow = {
      grain: 'month',
      startIso: '2026-07-01',
      endIso: '2026-07-31',
    };
    const leftover = run([groc, fruit], [], jul).find(
      (r) => r.id === leftoverCardId('b-groc'),
    )!;
    expect(leftover.active).toBe(false);
    expect(leftover.fillAmountMinor).toBe(300_000);
  });

  it('fully assigned parent Spent matches the budgeted sub when that sub has spend', () => {
    const groc = parent();
    const fruit = fruitSlice({ amountMinor: 1_500_000 });
    const rows = run(
      [groc, fruit],
      [
        line({
          amountMinor: 400_000,
          subcategoryId: FRUIT,
          transactionId: 'fruit',
        }),
        line({
          amountMinor: 50_000,
          subcategoryId: VEG,
          transactionId: 'veg',
        }),
      ],
    );
    const parentRow = rows.find((r) => r.id === 'b-groc')!;
    const fruitRow = rows.find((r) => r.id === 'b-fruit')!;
    expect(fruitRow.spentMinor).toBe(400_000);
    expect(parentRow.spentMinor).toBe(400_000);
    expect(parentRow.remainingMinor).toBe(1_100_000);
    expect(rows.find((r) => r.id === leftoverCardId('b-groc'))).toBeUndefined();
  });

  it('several slices using the whole parent amount: parent Spent is those slices only', () => {
    const fruit = fruitSlice({ amountMinor: 800_000 });
    const veg = fruitSlice({
      id: 'b-veg',
      subcategoryId: VEG,
      amountMinor: 700_000,
      name: 'Veg',
    });
    const rows = run(
      [parent(), fruit, veg],
      [
        line({
          amountMinor: 100_000,
          subcategoryId: FRUIT,
          transactionId: 'fruit',
        }),
        line({
          amountMinor: 50_000,
          subcategoryId: VEG,
          transactionId: 'veg',
        }),
        line({
          amountMinor: 20_000,
          subcategoryId: null,
          transactionId: 'bare',
        }),
      ],
    );
    expect(rows.find((r) => r.id === leftoverCardId('b-groc'))).toBeUndefined();
    expect(rows.find((r) => r.id === 'b-groc')!.spentMinor).toBe(150_000);
    expect(rows.find((r) => r.id === 'b-fruit')!.spentMinor).toBe(100_000);
    expect(rows.find((r) => r.id === 'b-veg')!.spentMinor).toBe(50_000);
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
    expect(monthRows.find((r) => r.id === leftoverCardId('m'))!.spentMinor).toBe(
      0,
    );
    expect(monthRows.find((r) => r.id === 'm')!.spentMinor).toBe(200_000);
    expect(yearRows.find((r) => r.id === 'y')!.spentMinor).toBe(200_000);
    expect(yearRows.find((r) => r.isLeftover)).toBeUndefined();
  });

  it('deleting the Fruit slice returns Fruit spend to leftover', () => {
    const groc = parent();
    const fruit = fruitSlice();
    const fruitLine = line({ amountMinor: 200_000, subcategoryId: FRUIT });
    const withSlice = run([groc, fruit], [fruitLine]);
    const without = run([groc], [fruitLine]);
    expect(withSlice.find((r) => r.id === leftoverCardId('b-groc'))!.spentMinor).toBe(
      0,
    );
    expect(withSlice.find((r) => r.id === 'b-groc')!.spentMinor).toBe(200_000);
    expect(without.find((r) => r.id === 'b-groc')!.spentMinor).toBe(200_000);
    expect(without.find((r) => r.id === 'b-groc')!.fillAmountMinor).toBe(
      1_500_000,
    );
    expect(without.find((r) => r.isLeftover)).toBeUndefined();
  });

  it('Fruit spend after a shorter Fruit slice returns to leftover', () => {
    const groc = parent({
      startIso: '2026-04-01',
      endIso: null,
    });
    const fruit = fruitSlice({
      startIso: '2026-04-01',
      endIso: '2026-06-30',
    });
    const julFruit = line({
      amountMinor: 200_000,
      subcategoryId: FRUIT,
      transactionDate: '2026-08-10',
    });
    const jul: BudgetWindow = AUG;
    const rows = run([groc, fruit], [julFruit], jul);
    expect(rows.find((r) => r.id === 'b-fruit')!.active).toBe(false);
    expect(rows.find((r) => r.id === leftoverCardId('b-groc'))!.fillAmountMinor).toBe(
      1_500_000,
    );
    expect(rows.find((r) => r.id === leftoverCardId('b-groc'))!.spentMinor).toBe(
      200_000,
    );
    expect(rows.find((r) => r.id === 'b-groc')!.fillAmountMinor).toBe(1_500_000);
    expect(rows.find((r) => r.id === 'b-groc')!.spentMinor).toBe(200_000);
  });

  it('refund reduces spent on the matching card until counted hits 0', () => {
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

  it('spend tones follow the integer % on the card: green <75, amber 75–90, red after 90', () => {
    const groc = parent({ amountMinor: 1_000 });
    const under = run([groc], [line({ amountMinor: 749 })]);
    const amberLow = run([groc], [line({ amountMinor: 750 })]);
    const amberHigh = run([groc], [line({ amountMinor: 900 })]);
    const red = run([groc], [line({ amountMinor: 910 })]);
    const atCap = run([groc], [line({ amountMinor: 1_000 })]);
    const overCap = run([groc], [line({ amountMinor: 1_010 })]);
    expect(under[0]!.percent).toBe(74);
    expect(under[0]!.tone).toBe('under');
    expect(amberLow[0]!.percent).toBe(75);
    expect(amberLow[0]!.tone).toBe('close');
    expect(amberHigh[0]!.percent).toBe(90);
    expect(amberHigh[0]!.tone).toBe('close');
    expect(red[0]!.percent).toBe(91);
    expect(red[0]!.tone).toBe('over');
    expect(atCap[0]!.percent).toBe(100);
    expect(atCap[0]!.tone).toBe('over');
    expect(atCap[0]!.remainingMinor).toBe(0);
    expect(overCap[0]!.percent).toBe(101);
    expect(overCap[0]!.tone).toBe('exceeded');
  });

  it('percent is floor(spent * 100 / leftover fill); overshoot may exceed 100', () => {
    const groc = parent();
    const fruit = fruitSlice();
    const leftover = run(
      [groc, fruit],
      [line({ amountMinor: 400_000, subcategoryId: VEG })],
    ).find((r) => r.id === leftoverCardId('b-groc'))!;
    expect(leftover.fillAmountMinor).toBe(300_000);
    expect(leftover.percent).toBe(Math.floor((400_000 * 100) / 300_000));
    expect(leftover.percent).toBeGreaterThan(100);
    expect(leftover.tone).toBe('exceeded');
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

describe('project counted envelope', () => {
  it('credits-only ₹5,000 month: Spent ₹0, remaining is the fill, raw net kept (story 55)', () => {
    const groc = parent({ amountMinor: 500_000 });
    const [row] = run([groc], [line({ amountMinor: -265_465 })]);
    expect(row.spentMinor).toBe(0);
    expect(row.rawNetMinor).toBe(-265_465);
    expect(row.remainingMinor).toBe(500_000);
    expect(row.percent).toBe(0);
    expect(row.tone).toBe('under');
  });

  it('then a ₹1,000 expense uses the envelope; Spent + Remaining = fill (story 56)', () => {
    const groc = parent({ amountMinor: 500_000 });
    const [row] = run(
      [groc],
      [
        line({
          amountMinor: -265_465,
          transactionDate: '2026-08-05',
          transactionId: 'c1',
        }),
        line({
          amountMinor: 100_000,
          transactionDate: '2026-08-20',
          transactionId: 'e1',
        }),
      ],
    );
    expect(row.spentMinor).toBe(100_000);
    expect(row.rawNetMinor).toBe(-165_465);
    expect(row.remainingMinor).toBe(400_000);
    expect(row.spentMinor + row.remainingMinor).toBe(500_000);
    expect(row.percent).toBe(20);
    expect(row.tone).toBe('under');
  });

  it('extra refund after counted hits 0 does not fund the next expense (story 57)', () => {
    const groc = parent({ amountMinor: 500_000 });
    const [row] = run(
      [groc],
      [
        line({
          amountMinor: 200_000,
          transactionDate: '2026-08-01',
          transactionId: 'e1',
        }),
        line({
          amountMinor: -300_000,
          transactionDate: '2026-08-02',
          transactionId: 'r1',
        }),
        line({
          amountMinor: 80_000,
          transactionDate: '2026-08-03',
          transactionId: 'e2',
        }),
      ],
    );
    expect(row.spentMinor).toBe(80_000);
    expect(row.rawNetMinor).toBe(-20_000);
    expect(row.remainingMinor).toBe(420_000);
  });

  it('opening credits only leave counted at 0', () => {
    const groc = parent({ amountMinor: 500_000 });
    const [row] = run(
      [groc],
      [
        line({
          amountMinor: -50_000,
          transactionDate: '2026-08-01',
          transactionId: 'c1',
        }),
        line({
          amountMinor: -10_000,
          transactionDate: '2026-08-02',
          transactionId: 'c2',
        }),
      ],
    );
    expect(row.spentMinor).toBe(0);
    expect(row.remainingMinor).toBe(500_000);
    expect(row.rawNetMinor).toBe(-60_000);
  });

  it('fully assigned leftover fill omits the leftover card even when leftover lines are credits (story 10)', () => {
    const groc = parent({ amountMinor: 1_500_000 });
    const fruit = fruitSlice({ amountMinor: 1_500_000 });
    const rows = run(
      [groc, fruit],
      [line({ amountMinor: -265_465, subcategoryId: VEG })],
    );
    expect(rows.find((r) => r.id === leftoverCardId('b-groc'))).toBeUndefined();
    const parentRow = rows.find((r) => r.id === 'b-groc')!;
    expect(parentRow.fillAmountMinor).toBe(1_500_000);
    expect(parentRow.spentMinor).toBe(0);
    expect(parentRow.rawNetMinor).toBe(0);
    expect(parentRow.remainingMinor).toBe(1_500_000);
  });

  it('income uses the same walk; reversals reduce counted until 0 (story 58)', () => {
    const salary = parent({
      id: 'b-sal',
      categoryId: SALARY,
      amountMinor: 500_000,
      flow: 'income',
      name: 'Salary',
    });
    const [row] = run(
      [salary],
      [
        line({
          type: 'income',
          categoryId: SALARY,
          amountMinor: 500_000,
          transactionDate: '2026-08-01',
          transactionId: 'i1',
        }),
        line({
          type: 'income',
          categoryId: SALARY,
          amountMinor: -800_000,
          transactionDate: '2026-08-02',
          transactionId: 'rev',
        }),
        line({
          type: 'income',
          categoryId: SALARY,
          amountMinor: 200_000,
          transactionDate: '2026-08-03',
          transactionId: 'i2',
        }),
      ],
    );
    expect(row.spentMinor).toBe(200_000);
    expect(row.rawNetMinor).toBe(-100_000);
    expect(row.remainingMinor).toBe(300_000);
  });

  it('same-day order is date then transaction id, not input order (story 13)', () => {
    const groc = parent({ amountMinor: 500_000 });
    const [row] = run(
      [groc],
      [
        line({
          transactionDate: '2026-08-10',
          transactionId: 'z',
          amountMinor: 100_000,
        }),
        line({
          transactionDate: '2026-08-10',
          transactionId: 'a',
          amountMinor: -200_000,
        }),
      ],
    );
    expect(row.spentMinor).toBe(100_000);
    expect(row.rawNetMinor).toBe(-100_000);
  });

  it('inactive cards keep spent 0 and raw net 0', () => {
    const groc = parent({
      startIso: '2026-04-01',
      endIso: '2026-06-30',
    });
    const [row] = run(
      [groc],
      [line({ transactionDate: '2026-08-10', amountMinor: -50_000 })],
    );
    expect(row.active).toBe(false);
    expect(row.spentMinor).toBe(0);
    expect(row.rawNetMinor).toBe(0);
    expect(row.percent).toBeNull();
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
    expect(group.children.map((c) => c.name)).toEqual([
      'Fruit',
      'Veg',
      'All other sub-categories',
    ]);
    expect(group.children[2]!.isLeftover).toBe(true);
  });

  it('keeps the leftover inner card last even when its % is highest', () => {
    const groc = parent();
    const fruit = fruitSlice({ name: 'Fruit', amountMinor: 500_000 });
    const rows = run(
      [groc, fruit],
      [
        line({ subcategoryId: FRUIT, amountMinor: 50_000 }),
        line({ subcategoryId: VEG, amountMinor: 400_000 }),
      ],
    );
    const group = sortCards(rows)[0]!;
    expect(group.children.map((c) => c.isLeftover)).toEqual([false, true]);
    expect(group.children[0]!.name).toBe('Fruit');
    expect(group.children[1]!.percent).toBeGreaterThan(
      group.children[0]!.percent!,
    );
  });
});

describe('project pace', () => {
  it('attaches this-grain + smaller rows on a month card when todayIso is set', () => {
    const rows = project({
      definitions: [parent({ amountMinor: 3_100_000 })],
      lines: [line({ transactionDate: '2026-08-26', amountMinor: 50_000 })],
      window: AUG,
      todayIso: '2026-08-26',
    });
    const card = rows[0]!;
    expect(card.pace.map((r) => r.grain)).toEqual(['day', 'week', 'month']);
    expect(card.pace[0]!.budgetMinor).toBe(100_000);
    expect(card.pace[0]!.spentMinor).toBe(Math.floor(50_000 / 26));
    expect(card.pace[1]!.spentMinor).toBe(Math.floor((50_000 * 7) / 26));
    expect(card.pace[2]!.spentMinor).toBe(50_000);
  });

  it('attaches a Day row on a Day card', () => {
    const day = parent({
      grain: 'day',
      amountMinor: 100_000,
      startIso: '2026-08-26',
      endIso: '2026-08-26',
    });
    const rows = project({
      definitions: [day],
      lines: [line({ transactionDate: '2026-08-26', amountMinor: 40_000 })],
      window: { grain: 'day', startIso: '2026-08-26', endIso: '2026-08-26' },
      todayIso: '2026-08-26',
    });
    expect(rows[0]!.pace.map((r) => r.grain)).toEqual(['day']);
    expect(rows[0]!.pace[0]!.spentMinor).toBe(40_000);
  });

  it('leaves pace empty when todayIso is omitted', () => {
    const rows = run([parent()], []);
    expect(rows[0]!.pace).toEqual([]);
  });
});
