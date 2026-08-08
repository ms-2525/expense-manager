import {
  ANALYSIS_PERIOD_COUNT_MAX,
  ANALYSIS_PERIOD_COUNT_MIN,
  ANALYSIS_PERIOD_OFFSET_MAX,
  DEFAULT_ANALYSIS_PERIOD_COUNT,
  clampAnalysisPeriodCount,
  clampAnalysisPeriodOffset,
} from '../periods';

describe('clampAnalysisPeriodCount', () => {
  it('defaults non-finite to DEFAULT_ANALYSIS_PERIOD_COUNT', () => {
    expect(clampAnalysisPeriodCount(Number.NaN)).toBe(
      DEFAULT_ANALYSIS_PERIOD_COUNT,
    );
    expect(clampAnalysisPeriodCount(Number.POSITIVE_INFINITY)).toBe(
      DEFAULT_ANALYSIS_PERIOD_COUNT,
    );
  });

  it('clamps to 1–12 and floors decimals', () => {
    expect(clampAnalysisPeriodCount(0)).toBe(ANALYSIS_PERIOD_COUNT_MIN);
    expect(clampAnalysisPeriodCount(-3)).toBe(ANALYSIS_PERIOD_COUNT_MIN);
    expect(clampAnalysisPeriodCount(99)).toBe(ANALYSIS_PERIOD_COUNT_MAX);
    expect(clampAnalysisPeriodCount(4.9)).toBe(4);
  });
});

describe('clampAnalysisPeriodOffset', () => {
  it('defaults non-finite to 0 and clamps range', () => {
    expect(clampAnalysisPeriodOffset(Number.NaN)).toBe(0);
    expect(clampAnalysisPeriodOffset(-1)).toBe(0);
    expect(clampAnalysisPeriodOffset(ANALYSIS_PERIOD_OFFSET_MAX + 50)).toBe(
      ANALYSIS_PERIOD_OFFSET_MAX,
    );
    expect(clampAnalysisPeriodOffset(3.7)).toBe(3);
  });
});
