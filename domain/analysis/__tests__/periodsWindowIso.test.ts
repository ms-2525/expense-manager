import {
  buildAnalysisPeriodAtOffset,
  buildAnalysisWindow,
} from '../periods';

/** Same freeze as quarter tests — length-only windows can hide a grain bug. */
const AUG_20_2026 = new Date(2026, 7, 20, 12, 0, 0, 0);

describe('Analysis last-N windows lock ISO bounds', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(AUG_20_2026);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('month: current column is 1–31 Aug 2026', () => {
    const period = buildAnalysisPeriodAtOffset('month', 4, 0, AUG_20_2026);
    expect(period.startIso).toBe('2026-08-01');
    expect(period.endIso).toBe('2026-08-31');
  });

  it('month last-4 newest→oldest are Aug, Jul, Jun, May', () => {
    const window = buildAnalysisWindow('month', 4, 4, 0, AUG_20_2026);
    expect(window.periods.map((p) => p.startIso)).toEqual([
      '2026-08-01',
      '2026-07-01',
      '2026-06-01',
      '2026-05-01',
    ]);
    expect(window.periods[0]!.endIso).toBe('2026-08-31');
    expect(window.periods[1]!.endIso).toBe('2026-07-31');
  });

  it('week containing 20 Aug is Mon 17–Sun 23 Aug', () => {
    const period = buildAnalysisPeriodAtOffset('week', 4, 0, AUG_20_2026);
    expect(period.startIso).toBe('2026-08-17');
    expect(period.endIso).toBe('2026-08-23');
  });

  it('day offset 0 is 20 Aug; offset 1 is 19 Aug', () => {
    expect(buildAnalysisPeriodAtOffset('day', 4, 0, AUG_20_2026).startIso).toBe(
      '2026-08-20',
    );
    expect(buildAnalysisPeriodAtOffset('day', 4, 1, AUG_20_2026).startIso).toBe(
      '2026-08-19',
    );
  });

  it('year follows April FY, not calendar January', () => {
    const period = buildAnalysisPeriodAtOffset('year', 4, 0, AUG_20_2026);
    expect(period.startIso).toBe('2026-04-01');
    expect(period.endIso).toBe('2027-03-31');
  });

  it('leap February month box includes the 29th', () => {
    const leap = new Date(2024, 1, 15, 12, 0, 0, 0);
    const period = buildAnalysisPeriodAtOffset('month', 4, 0, leap);
    expect(period.startIso).toBe('2024-02-01');
    expect(period.endIso).toBe('2024-02-29');
  });
});
