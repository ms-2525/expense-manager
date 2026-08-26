import {
  billTrackerCycleLogTitle,
  fullyPaidHeaderParts,
} from '../ui/cycleLogCopy';

describe('billTrackerCycleLogTitle', () => {
  it('uses the statement period range like a ledger card cycle', () => {
    expect(
      billTrackerCycleLogTitle('2026-07-26', '2026-08-25', 'DD-MMM-YYYY'),
    ).toBe('26-Jul-2026 to 25-Aug-2026');
  });

  it('falls back to the close date when the start is missing', () => {
    expect(billTrackerCycleLogTitle(null, '2026-08-25', 'DD-MMM-YYYY')).toBe(
      '25-Aug-2026',
    );
  });
});

describe('fullyPaidHeaderParts', () => {
  it('adds the tick date only when the toggle is on', () => {
    expect(
      fullyPaidHeaderParts(true, '2026-08-26', 'DD-MMM-YYYY'),
    ).toEqual({
      label: 'Fully paid',
      date: '26-Aug-2026 · Wed',
    });
    expect(
      fullyPaidHeaderParts(false, '2026-08-26', 'DD-MMM-YYYY'),
    ).toEqual({ label: 'Fully paid', date: null });
    expect(fullyPaidHeaderParts(true, null, 'DD-MMM-YYYY')).toEqual({
      label: 'Fully paid',
      date: null,
    });
  });
});
