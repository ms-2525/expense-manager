import { cashbackCapPeriodSlices } from '../slices';

describe('cashbackCapPeriodSlices', () => {
  it('skips a slice that has no days and keeps ₹0 when days exist', () => {
    const slices = cashbackCapPeriodSlices({
      periodStartIso: '2026-08-16',
      periodEndIso: '2026-09-15',
      windowStartIso: '2026-08-01',
      windowEndIso: '2026-08-31',
      rawBeforeMinor: 0,
      rawWindowMinor: 5319,
      rawAfterMinor: 0,
      periodNetMinor: 5319,
    });
    expect(slices.map((s) => s.kind)).toEqual(['window', 'after']);
    expect(slices[0]).toMatchObject({
      kind: 'window',
      startIso: '2026-08-16',
      endIso: '2026-08-31',
      rawMinor: 5319,
      reversalMinor: 0,
      netMinor: 5319,
    });
    expect(slices[1]).toMatchObject({
      kind: 'after',
      startIso: '2026-09-01',
      endIso: '2026-09-15',
      rawMinor: 0,
      reversalMinor: 0,
      netMinor: 0,
    });
  });

  it('gives earlier dates the cap first so Current Period can be all reversal', () => {
    const slices = cashbackCapPeriodSlices({
      periodStartIso: '2026-07-16',
      periodEndIso: '2026-08-15',
      windowStartIso: '2026-08-01',
      windowEndIso: '2026-08-31',
      rawBeforeMinor: 57_130,
      rawWindowMinor: 21_835,
      rawAfterMinor: 0,
      periodNetMinor: 50_000,
    });
    expect(slices.map((s) => s.kind)).toEqual(['before', 'window']);
    expect(slices[0]).toMatchObject({
      kind: 'before',
      startIso: '2026-07-16',
      endIso: '2026-07-31',
      rawMinor: 57_130,
      reversalMinor: 7_130,
      netMinor: 50_000,
    });
    expect(slices[1]).toMatchObject({
      kind: 'window',
      startIso: '2026-08-01',
      endIso: '2026-08-15',
      rawMinor: 21_835,
      reversalMinor: 21_835,
      netMinor: 0,
    });
  });
});
