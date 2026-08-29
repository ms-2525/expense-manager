import { budgetAnalysisLinesLoadRange } from '../domain/linesLoadRange';

describe('budgetAnalysisLinesLoadRange', () => {
  it('unions grain boxes including days after today', () => {
    const range = budgetAnalysisLinesLoadRange({
      boxes: [
        { startIso: '2026-08-29', endIso: '2026-08-29' },
        { startIso: '2026-08-24', endIso: '2026-08-30' },
        { startIso: '2026-08-01', endIso: '2026-08-31' },
        { startIso: '2026-04-01', endIso: '2027-03-31' },
      ],
      budgetRows: [{ startIso: '2026-04-01', endIso: null }],
    });
    expect(range.startIso).toBe('2026-04-01');
    expect(range.endIso).toBe('2027-03-31');
  });

  it('extends to a stored card that started before the open boxes', () => {
    const range = budgetAnalysisLinesLoadRange({
      boxes: [{ startIso: '2026-08-01', endIso: '2026-08-31' }],
      budgetRows: [{ startIso: '2025-01-01', endIso: '2026-12-31' }],
    });
    expect(range.startIso).toBe('2025-01-01');
    expect(range.endIso).toBe('2026-12-31');
  });

  it('does not clip a later card end to today', () => {
    const range = budgetAnalysisLinesLoadRange({
      boxes: [{ startIso: '2026-08-01', endIso: '2026-08-20' }],
      budgetRows: [{ startIso: '2026-08-01', endIso: '2026-08-31' }],
    });
    expect(range.endIso).toBe('2026-08-31');
  });
});
