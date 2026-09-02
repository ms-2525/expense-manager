import {
  lastOccurrenceOnOrBefore,
  lastScheduledOccurrence,
  recurringScheduleHasEnded,
  type RecurringScheduleConfig,
} from '@/domain/recurring';

const monthly22: RecurringScheduleConfig = {
  pattern: 'monthly_once',
  monthDay: 22,
};

describe('lastOccurrenceOnOrBefore', () => {
  it('monthly 22 with end 25 lands on that month’s 22', () => {
    expect(lastOccurrenceOnOrBefore('2026-09-25', monthly22)).toBe(
      '2026-09-22',
    );
  });

  it('monthly 22 with end 20 lands on the previous month’s 22', () => {
    expect(lastOccurrenceOnOrBefore('2026-09-20', monthly22)).toBe(
      '2026-08-22',
    );
  });

  it('monthly 22 with end on the 22nd lands on that 22nd', () => {
    expect(lastOccurrenceOnOrBefore('2026-09-22', monthly22)).toBe(
      '2026-09-22',
    );
  });

  it('daily last is the end date itself', () => {
    expect(
      lastOccurrenceOnOrBefore('2026-09-10', { pattern: 'daily' }),
    ).toBe('2026-09-10');
  });

  it('monthly day 31 before Feb 28 lands on January 31', () => {
    expect(
      lastOccurrenceOnOrBefore('2026-02-27', {
        pattern: 'monthly_once',
        monthDay: 31,
      }),
    ).toBe('2026-01-31');
  });

  it('monthly day 31 on Feb 28 lands on the clamped Feb 28', () => {
    expect(
      lastOccurrenceOnOrBefore('2026-02-28', {
        pattern: 'monthly_once',
        monthDay: 31,
      }),
    ).toBe('2026-02-28');
  });
});

describe('lastScheduledOccurrence', () => {
  it('returns null when there is no end date', () => {
    expect(
      lastScheduledOccurrence({
        startDate: '2026-01-22',
        endDate: null,
        config: monthly22,
      }),
    ).toBeNull();
  });

  it('clamps to start — monthly 22 ending the 20th with start in that month has no date', () => {
    expect(
      lastScheduledOccurrence({
        startDate: '2026-09-01',
        endDate: '2026-09-20',
        config: monthly22,
      }),
    ).toBeNull();
  });

  it('keeps August 22 when start is before that date and end is 20 Sep', () => {
    expect(
      lastScheduledOccurrence({
        startDate: '2026-01-22',
        endDate: '2026-09-20',
        config: monthly22,
      }),
    ).toBe('2026-08-22');
  });
});

describe('recurringScheduleHasEnded', () => {
  const running = {
    startDate: '2026-01-22',
    config: monthly22,
  };

  it('is not ended without an end date', () => {
    expect(
      recurringScheduleHasEnded({
        ...running,
        endDate: null,
        todayIso: '2026-12-01',
      }),
    ).toBe(false);
  });

  it('end 25 Sep: still active on and before the last 22nd', () => {
    expect(
      recurringScheduleHasEnded({
        ...running,
        endDate: '2026-09-25',
        todayIso: '2026-09-02',
      }),
    ).toBe(false);
    expect(
      recurringScheduleHasEnded({
        ...running,
        endDate: '2026-09-25',
        todayIso: '2026-09-22',
      }),
    ).toBe(false);
  });

  it('end 25 Sep: ended the day after the last 22nd (not after the 25th)', () => {
    expect(
      recurringScheduleHasEnded({
        ...running,
        endDate: '2026-09-25',
        todayIso: '2026-09-23',
      }),
    ).toBe(true);
  });

  it('end 20 Sep: ended after August 22 even though 20 Sep has not arrived', () => {
    expect(
      recurringScheduleHasEnded({
        ...running,
        endDate: '2026-09-20',
        todayIso: '2026-08-22',
      }),
    ).toBe(false);
    expect(
      recurringScheduleHasEnded({
        ...running,
        endDate: '2026-09-20',
        todayIso: '2026-08-23',
      }),
    ).toBe(true);
    expect(
      recurringScheduleHasEnded({
        ...running,
        endDate: '2026-09-20',
        todayIso: '2026-09-02',
      }),
    ).toBe(true);
  });

  it('ended when the pattern never lands on or before the end date', () => {
    expect(
      recurringScheduleHasEnded({
        startDate: '2026-09-01',
        endDate: '2026-09-20',
        config: monthly22,
        todayIso: '2026-09-02',
      }),
    ).toBe(true);
  });
});
