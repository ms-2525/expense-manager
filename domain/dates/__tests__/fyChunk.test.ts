import {
  formatFyChunkLabel,
  fyChunkRange,
  FY_HALF_YEAR_MONTHS,
  FY_QUARTER_MONTHS,
} from '../fyChunk';

const AUG_20_2026 = new Date(2026, 7, 20, 12, 0, 0, 0);

describe('fyChunkRange', () => {
  it('April FY Q2 containing 20 Aug is 1 Jul–30 Sep', () => {
    const chunk = fyChunkRange({
      fyStartMonth: 4,
      chunkMonths: FY_QUARTER_MONTHS,
      offsetFromNow: 0,
      now: AUG_20_2026,
    });
    expect(chunk.startIso).toBe('2026-07-01');
    expect(chunk.endIso).toBe('2026-09-30');
    expect(chunk.indexInFy).toBe(1);
    expect(chunk.fyStartYear).toBe(2026);
    expect(formatFyChunkLabel('quarter', chunk.indexInFy, chunk.fyStartYear)).toBe(
      'Q2 FY26',
    );
  });

  it('April FY previous quarter is Apr–Jun', () => {
    const chunk = fyChunkRange({
      fyStartMonth: 4,
      chunkMonths: FY_QUARTER_MONTHS,
      offsetFromNow: 1,
      now: AUG_20_2026,
    });
    expect(chunk.startIso).toBe('2026-04-01');
    expect(chunk.endIso).toBe('2026-06-30');
  });

  it('April FY H1 is Apr–Sep; previous half is Oct–Mar', () => {
    const current = fyChunkRange({
      fyStartMonth: 4,
      chunkMonths: FY_HALF_YEAR_MONTHS,
      offsetFromNow: 0,
      now: AUG_20_2026,
    });
    expect(current.startIso).toBe('2026-04-01');
    expect(current.endIso).toBe('2026-09-30');
    expect(formatFyChunkLabel('half-year', current.indexInFy, current.fyStartYear)).toBe(
      'H1 FY26',
    );

    const previous = fyChunkRange({
      fyStartMonth: 4,
      chunkMonths: FY_HALF_YEAR_MONTHS,
      offsetFromNow: 1,
      now: AUG_20_2026,
    });
    expect(previous.startIso).toBe('2025-10-01');
    expect(previous.endIso).toBe('2026-03-31');
  });

  it('July FY half-year is not calendar Jan–Jun', () => {
    const current = fyChunkRange({
      fyStartMonth: 7,
      chunkMonths: FY_HALF_YEAR_MONTHS,
      offsetFromNow: 0,
      now: AUG_20_2026,
    });
    expect(current.startIso).toBe('2026-07-01');
    expect(current.endIso).toBe('2026-12-31');
  });
});
