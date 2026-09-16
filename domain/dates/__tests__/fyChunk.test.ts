import {
  formatFyChunkLabel,
  formatFyChunkRangeLabel,
  fyChunkIndex,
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

  it('offset that crosses FY start still uses the previous FY window', () => {
    const q1 = fyChunkRange({
      fyStartMonth: 4,
      chunkMonths: FY_QUARTER_MONTHS,
      offsetFromNow: 1,
      now: new Date(2026, 4, 10, 12, 0, 0, 0),
    });
    expect(q1.startIso).toBe('2026-01-01');
    expect(q1.endIso).toBe('2026-03-31');
    expect(q1.fyStartYear).toBe(2025);
  });

  it('negative offset is the next chunk (future), not the previous', () => {
    const next = fyChunkRange({
      fyStartMonth: 4,
      chunkMonths: FY_QUARTER_MONTHS,
      offsetFromNow: -1,
      now: AUG_20_2026,
    });
    expect(next.startIso).toBe('2026-10-01');
    expect(next.endIso).toBe('2026-12-31');
    expect(formatFyChunkLabel('quarter', next.indexInFy, next.fyStartYear)).toBe(
      'Q3 FY26',
    );
  });

  it('non-finite offset is treated as the current chunk', () => {
    const nanOffset = fyChunkRange({
      fyStartMonth: 4,
      chunkMonths: FY_QUARTER_MONTHS,
      offsetFromNow: Number.NaN,
      now: AUG_20_2026,
    });
    expect(nanOffset.startIso).toBe('2026-07-01');
    expect(nanOffset.endIso).toBe('2026-09-30');
  });

  it('January FY start: August is Q3 (Jul–Sep), not calendar Q3', () => {
    const chunk = fyChunkRange({
      fyStartMonth: 1,
      chunkMonths: FY_QUARTER_MONTHS,
      offsetFromNow: 0,
      now: AUG_20_2026,
    });
    expect(chunk.startIso).toBe('2026-07-01');
    expect(chunk.endIso).toBe('2026-09-30');
    expect(chunk.indexInFy).toBe(2);
    expect(formatFyChunkLabel('quarter', chunk.indexInFy, chunk.fyStartYear)).toBe(
      'Q3 FY26',
    );
  });

  it('out-of-range FY start month clamps to January (same as FY start 1)', () => {
    const chunk = fyChunkRange({
      fyStartMonth: 0,
      chunkMonths: FY_QUARTER_MONTHS,
      offsetFromNow: 0,
      now: AUG_20_2026,
    });
    expect(chunk.startIso).toBe('2026-07-01');
    expect(chunk.endIso).toBe('2026-09-30');
    expect(chunk.indexInFy).toBe(2);
  });
});

describe('formatFyChunkRangeLabel', () => {
  it('formats the inclusive ISO span in MMM yy', () => {
    expect(formatFyChunkRangeLabel('2026-07-01', '2026-09-30')).toBe(
      'Jul 26 to Sep 26',
    );
  });
});

describe('fyChunkIndex', () => {
  it('April FY: Aug sits in the same quarter index as Jul', () => {
    const jul = fyChunkIndex({ year: 2026, month: 7 }, 4, FY_QUARTER_MONTHS);
    const aug = fyChunkIndex({ year: 2026, month: 8 }, 4, FY_QUARTER_MONTHS);
    const jun = fyChunkIndex({ year: 2026, month: 6 }, 4, FY_QUARTER_MONTHS);
    expect(aug).toBe(jul);
    expect(aug - jun).toBe(1);
  });

  it('April FY: March is the previous FY Q4, not calendar Q1', () => {
    const mar = fyChunkIndex({ year: 2026, month: 3 }, 4, FY_QUARTER_MONTHS);
    const apr = fyChunkIndex({ year: 2026, month: 4 }, 4, FY_QUARTER_MONTHS);
    expect(apr - mar).toBe(1);
  });

  it('half-year index: Aug and Apr share H1; Oct is the next chunk', () => {
    const apr = fyChunkIndex({ year: 2026, month: 4 }, 4, FY_HALF_YEAR_MONTHS);
    const aug = fyChunkIndex({ year: 2026, month: 8 }, 4, FY_HALF_YEAR_MONTHS);
    const oct = fyChunkIndex({ year: 2026, month: 10 }, 4, FY_HALF_YEAR_MONTHS);
    expect(aug).toBe(apr);
    expect(oct - apr).toBe(1);
  });
});
