import {
  clampMonthDay,
  firstOccurrenceOnOrAfter,
  nextOccurrenceAfter,
  prdWeekdayFromIso,
  setWeekdayMaskBit,
  weekdayMaskHas,
  weekdaysFromMask,
} from '@/domain/recurring';

describe('clampMonthDay', () => {
  it('keeps day 31 in January', () => {
    expect(clampMonthDay(2026, 1, 31)).toBe(31);
  });

  it('clamps day 31 to last day of February (non-leap)', () => {
    expect(clampMonthDay(2026, 2, 31)).toBe(28);
  });

  it('clamps day 31 to 29 in leap February', () => {
    expect(clampMonthDay(2024, 2, 31)).toBe(29);
  });

  it('clamps day 31 to 30 in April', () => {
    expect(clampMonthDay(2026, 4, 31)).toBe(30);
  });
});

describe('daily', () => {
  it('first on or after is the same day', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-03-15', { pattern: 'daily' }),
    ).toBe('2026-03-15');
  });

  it('next after is the next calendar day', () => {
    expect(nextOccurrenceAfter('2026-03-15', { pattern: 'daily' })).toBe(
      '2026-03-16',
    );
  });
});

describe('weekly_once', () => {
  // 2026-03-16 is Monday (PRD weekday 0)
  it('lands on the chosen weekday on or after from', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-03-16', {
        pattern: 'weekly_once',
        weeklyWeekday: 0,
      }),
    ).toBe('2026-03-16');
    expect(
      firstOccurrenceOnOrAfter('2026-03-17', {
        pattern: 'weekly_once',
        weeklyWeekday: 0,
      }),
    ).toBe('2026-03-23');
  });

  it('next after Monday is next Monday', () => {
    expect(
      nextOccurrenceAfter('2026-03-16', {
        pattern: 'weekly_once',
        weeklyWeekday: 0,
      }),
    ).toBe('2026-03-23');
  });
});

describe('weekly_multi', () => {
  // Mon + Wed = bit0 + bit2 = 1 + 4 = 5
  const monWed = setWeekdayMaskBit(setWeekdayMaskBit(0, 0, true), 2, true);

  it('mask helpers round-trip', () => {
    expect(weekdayMaskHas(monWed, 0)).toBe(true);
    expect(weekdayMaskHas(monWed, 2)).toBe(true);
    expect(weekdayMaskHas(monWed, 1)).toBe(false);
    expect(weekdaysFromMask(monWed)).toEqual([0, 2]);
  });

  it('picks next matching weekday', () => {
    // Tue 2026-03-17 → next Wed 2026-03-18
    expect(
      firstOccurrenceOnOrAfter('2026-03-17', {
        pattern: 'weekly_multi',
        weeklyDaysMask: monWed,
      }),
    ).toBe('2026-03-18');
  });

  it('next after Wednesday is Monday', () => {
    expect(
      nextOccurrenceAfter('2026-03-18', {
        pattern: 'weekly_multi',
        weeklyDaysMask: monWed,
      }),
    ).toBe('2026-03-23');
  });
});

describe('monthly_once', () => {
  it('day 31 in short months lands on last day', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-02-01', {
        pattern: 'monthly_once',
        monthDay: 31,
      }),
    ).toBe('2026-02-28');
  });

  it('next after Jan 31 day-31 is Feb 28', () => {
    expect(
      nextOccurrenceAfter('2026-01-31', {
        pattern: 'monthly_once',
        monthDay: 31,
      }),
    ).toBe('2026-02-28');
  });

  it('next after Feb 28 day-31 is Mar 31', () => {
    expect(
      nextOccurrenceAfter('2026-02-28', {
        pattern: 'monthly_once',
        monthDay: 31,
      }),
    ).toBe('2026-03-31');
  });

  it('day 15 stays on 15', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-03-01', {
        pattern: 'monthly_once',
        monthDay: 15,
      }),
    ).toBe('2026-03-15');
  });
});

describe('annually_once', () => {
  it('finds this year when still ahead', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-01-01', {
        pattern: 'annually_once',
        annualMonth: 3,
        annualDay: 15,
      }),
    ).toBe('2026-03-15');
  });

  it('rolls to next year when past', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-03-16', {
        pattern: 'annually_once',
        annualMonth: 3,
        annualDay: 15,
      }),
    ).toBe('2027-03-15');
  });

  it('clamps Feb 29 to Feb 28 in non-leap', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-01-01', {
        pattern: 'annually_once',
        annualMonth: 2,
        annualDay: 29,
      }),
    ).toBe('2026-02-28');
  });
});

describe('prdWeekdayFromIso', () => {
  it('maps 2026-03-16 to Monday (0)', () => {
    expect(prdWeekdayFromIso('2026-03-16')).toBe(0);
  });
});
