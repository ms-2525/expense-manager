import { buildAnalysisPeriodAtOffset, buildAnalysisWindow } from '../periods';

/** Same freeze as Budget box tests — April FY Q2 must be Jul–Sep. */
const AUG_20_2026 = new Date(2026, 7, 20, 12, 0, 0, 0);

describe('Analysis quarter windows follow Settings FY', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(AUG_20_2026);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('April FY: current quarter is 1 Jul–30 Sep (not Aug–Oct)', () => {
    const period = buildAnalysisPeriodAtOffset('quarter', 4, 0);
    expect(period.startIso).toBe('2026-07-01');
    expect(period.endIso).toBe('2026-09-30');
    expect(period.label).toBe('Q2 FY26');
  });

  it('April FY: previous quarter is 1 Apr–30 Jun', () => {
    const period = buildAnalysisPeriodAtOffset('quarter', 4, 1);
    expect(period.startIso).toBe('2026-04-01');
    expect(period.endIso).toBe('2026-06-30');
    expect(period.label).toMatch(/^Q1 /);
  });

  it('July FY: August sits in Q1 Jul–Sep, not a calendar quarter', () => {
    const period = buildAnalysisPeriodAtOffset('quarter', 7, 0);
    expect(period.startIso).toBe('2026-07-01');
    expect(period.endIso).toBe('2026-09-30');
    expect(period.label).toMatch(/^Q1 /);
  });

  it('hub last-N newest column matches the current quarter box', () => {
    const window = buildAnalysisWindow('quarter', 4, 4, 0);
    expect(window.periods[0]!.startIso).toBe('2026-07-01');
    expect(window.periods[0]!.endIso).toBe('2026-09-30');
    expect(window.periods[1]!.startIso).toBe('2026-04-01');
  });
});
