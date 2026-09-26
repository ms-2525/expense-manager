import { cashbackRatesPopupWindow } from '../cashbackRatesPopupWindow';

describe('cashbackRatesPopupWindow', () => {
  it('spans all history from 1970 through the given end date (not 360-day custom)', () => {
    const window = cashbackRatesPopupWindow('2026-09-20');
    expect(window.periods).toHaveLength(1);
    expect(window.periods[0]!.startIso).toBe('1970-01-01');
    expect(window.periods[0]!.endIso).toBe('2026-09-20');
    expect(window.customRange).toEqual({
      startIso: '1970-01-01',
      endIso: '2026-09-20',
    });
  });
});
