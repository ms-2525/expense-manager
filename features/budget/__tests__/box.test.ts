import {
  budgetBoxContaining,
  budgetBoxOffsetForIso,
  buildBudgetBox,
} from '../domain/box';

const AUG_20_2026 = new Date(2026, 7, 20, 12, 0, 0, 0);

describe('buildBudgetBox', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(AUG_20_2026);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('uses calendar months (not FY) for Month', () => {
    const box = buildBudgetBox('month', 4, 0);
    expect(box.startIso).toBe('2026-08-01');
    expect(box.endIso).toBe('2026-08-31');
  });

  it('uses Monday–Sunday weeks', () => {
    const box = buildBudgetBox('week', 4, 0);
    expect(box.startIso).toBe('2026-08-17');
    expect(box.endIso).toBe('2026-08-23');
  });

  it('uses Settings FY for Year', () => {
    const april = buildBudgetBox('year', 4, 0);
    expect(april.startIso).toBe('2026-04-01');
    expect(april.endIso).toBe('2027-03-31');

    const july = buildBudgetBox('year', 7, 0);
    expect(july.startIso).toBe('2026-07-01');
    expect(july.endIso).toBe('2027-06-30');
  });

  it('uses Settings FY quarters (April Q2 = Jul–Sep)', () => {
    const box = buildBudgetBox('quarter', 4, 0, AUG_20_2026);
    expect(box.startIso).toBe('2026-07-01');
    expect(box.endIso).toBe('2026-09-30');
    expect(box.label).toMatch(/^Q2 /);
  });

  it('April FY H1 is Apr–Sep; H2 is Oct–Mar; offset 0 is the half containing today', () => {
    const current = buildBudgetBox('half-year', 4, 0, AUG_20_2026);
    expect(current.startIso).toBe('2026-04-01');
    expect(current.endIso).toBe('2026-09-30');
    expect(budgetBoxOffsetForIso('half-year', 4, '2026-08-20', AUG_20_2026)).toBe(
      0,
    );

    const previous = buildBudgetBox('half-year', 4, 1, AUG_20_2026);
    expect(previous.startIso).toBe('2025-10-01');
    expect(previous.endIso).toBe('2026-03-31');
  });

  it('July FY half-year is not calendar Jan–Jun', () => {
    const current = buildBudgetBox('half-year', 7, 0, AUG_20_2026);
    expect(current.startIso).toBe('2026-07-01');
    expect(current.endIso).toBe('2026-12-31');
    expect(current.startIso).not.toBe('2026-01-01');
  });

  it('budgetBoxContaining returns the box that holds the date', () => {
    const july = budgetBoxContaining('month', 4, '2026-07-15', AUG_20_2026);
    expect(july.startIso).toBe('2026-07-01');
    expect(july.endIso).toBe('2026-07-31');
  });
});
