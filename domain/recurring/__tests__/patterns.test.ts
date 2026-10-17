import {
  clampMonthDay,
  dateFnsDayToPrd,
  firstOccurrenceOnOrAfter,
  isOccurrenceDate,
  isRecurringPattern,
  lastOccurrenceOnOrBefore,
  nextOccurrenceAfter,
  prdDayToDateFns,
  prdWeekdayFromIso,
  prdWeekdayLabel,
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
    expect(clampMonthDay(2024, 2, 29)).toBe(29);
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

  it('Sunday ISO is PRD 6 and round-trips through date-fns Sunday=0', () => {
    expect(prdWeekdayFromIso('2026-03-22')).toBe(6);
    expect(dateFnsDayToPrd(0)).toBe(6);
    expect(prdDayToDateFns(6)).toBe(0);
    expect(prdDayToDateFns(0)).toBe(1);
  });
});

describe('isRecurringPattern / prdWeekdayLabel / mask edges', () => {
  it('accepts only the five stored patterns', () => {
    expect(isRecurringPattern('daily')).toBe(true);
    expect(isRecurringPattern('weekly_multi')).toBe(true);
    expect(isRecurringPattern('monthly')).toBe(false);
    expect(isRecurringPattern('')).toBe(false);
  });

  it('labels 0–6 and uses ? outside that range', () => {
    expect(prdWeekdayLabel(0)).toBe('Mon');
    expect(prdWeekdayLabel(6)).toBe('Sun');
    expect(prdWeekdayLabel(-1)).toBe('?');
    expect(prdWeekdayLabel(7)).toBe('?');
  });

  it('ignores out-of-range mask bits and a negative mask', () => {
    expect(weekdayMaskHas(-1, 0)).toBe(false);
    expect(weekdayMaskHas(1, -1)).toBe(false);
    expect(weekdayMaskHas(1, 7)).toBe(false);
    expect(setWeekdayMaskBit(0, 9, true)).toBe(0);
    expect(weekdaysFromMask(0)).toEqual([]);
  });
});

describe('incomplete config returns null', () => {
  it('weekly_once without a weekday, weekly_multi with empty mask, monthly/annual missing day', () => {
    expect(
      firstOccurrenceOnOrAfter('2026-03-16', { pattern: 'weekly_once' }),
    ).toBeNull();
    expect(
      firstOccurrenceOnOrAfter('2026-03-16', {
        pattern: 'weekly_multi',
        weeklyDaysMask: 0,
      }),
    ).toBeNull();
    expect(
      firstOccurrenceOnOrAfter('2026-03-16', { pattern: 'monthly_once' }),
    ).toBeNull();
    expect(
      firstOccurrenceOnOrAfter('2026-03-16', {
        pattern: 'annually_once',
        annualMonth: 3,
      }),
    ).toBeNull();
  });
});

describe('lastOccurrenceOnOrBefore weekly / annual', () => {
  it('weekly_once Sunday on a Monday looks back to the previous Sunday', () => {
    expect(
      lastOccurrenceOnOrBefore('2026-03-16', {
        pattern: 'weekly_once',
        weeklyWeekday: 6,
      }),
    ).toBe('2026-03-15');
  });

  it('weekly_multi empty mask is incomplete', () => {
    expect(
      lastOccurrenceOnOrBefore('2026-03-16', {
        pattern: 'weekly_multi',
        weeklyDaysMask: 0,
      }),
    ).toBeNull();
  });

  it('annually Feb 29 before a non-leap year lands on last year’s clamped 28', () => {
    expect(
      lastOccurrenceOnOrBefore('2026-02-01', {
        pattern: 'annually_once',
        annualMonth: 2,
        annualDay: 29,
      }),
    ).toBe('2025-02-28');
  });

  it('annually on the day itself stays on that year', () => {
    expect(
      lastOccurrenceOnOrBefore('2026-03-15', {
        pattern: 'annually_once',
        annualMonth: 3,
        annualDay: 15,
      }),
    ).toBe('2026-03-15');
  });
});

describe('isOccurrenceDate', () => {
  it('monthly day-31 is valid on Feb 28 and not on Feb 27', () => {
    const cfg = { pattern: 'monthly_once' as const, monthDay: 31 };
    expect(isOccurrenceDate('2026-02-28', cfg)).toBe(true);
    expect(isOccurrenceDate('2026-02-27', cfg)).toBe(false);
    expect(isOccurrenceDate('2026-03-31', cfg)).toBe(true);
  });

  it('weekly_once Monday is true only on Mondays', () => {
    const cfg = { pattern: 'weekly_once' as const, weeklyWeekday: 0 };
    expect(isOccurrenceDate('2026-03-16', cfg)).toBe(true);
    expect(isOccurrenceDate('2026-03-17', cfg)).toBe(false);
  });
});
