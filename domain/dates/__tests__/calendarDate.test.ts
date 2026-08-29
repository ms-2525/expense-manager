import {
  assertIsoDate,
  calendarDaysFromToday,
  DateFormatError,
  formatIsoForDisplay,
  formatIsoRangeForDisplay,
  formatLastTxnIsoForDisplay,
  formatRelativeDayFromTodayLabel,
  formatYearMonthLabel,
  relativeDayUnitWord,
  inclusiveRangeForYearMonth,
  isoToLocalDate,
  localDateToIso,
  parseDisplayDateToIso,
  parseIsoDate,
  relativeDayFromToday,
  roundTripIsoThroughDisplay,
  weekdayShortFromIso,
} from '../calendarDate';

describe('calendar date storage (ISO only)', () => {
  it('parses and keeps 5 January 2026 as 2026-01-05', () => {
    expect(parseIsoDate('2026-01-05')).toEqual({
      year: 2026,
      month: 1,
      day: 5,
    });
    expect(assertIsoDate('2026-01-05')).toBe('2026-01-05');
  });

  it('rejects invalid calendar days (e.g. 31 Feb)', () => {
    expect(() => parseIsoDate('2026-02-31')).toThrow(DateFormatError);
  });

  it('accepts leap 29 Feb 2024 and rejects 29 Feb 2025', () => {
    expect(parseIsoDate('2024-02-29')).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(() => parseIsoDate('2025-02-29')).toThrow(DateFormatError);
  });

  it('rejects years outside 1900–2100', () => {
    expect(() => parseIsoDate('1899-12-31')).toThrow(DateFormatError);
    expect(() => parseIsoDate('2101-01-01')).toThrow(DateFormatError);
    expect(assertIsoDate('1900-01-01')).toBe('1900-01-01');
    expect(assertIsoDate('2100-12-31')).toBe('2100-12-31');
  });

  it('rejects non-ISO storage shapes', () => {
    expect(() => parseIsoDate('05-01-2026')).toThrow(DateFormatError);
    expect(() => parseIsoDate('01/05/2026')).toThrow(DateFormatError);
  });
});

describe('inclusiveRangeForYearMonth', () => {
  it('returns first and last civil day of the month', () => {
    expect(inclusiveRangeForYearMonth('2026-03')).toEqual({
      startIso: '2026-03-01',
      endIso: '2026-03-31',
    });
    expect(inclusiveRangeForYearMonth('2024-02')).toEqual({
      startIso: '2024-02-01',
      endIso: '2024-02-29',
    });
    expect(inclusiveRangeForYearMonth('2025-02')).toEqual({
      startIso: '2025-02-01',
      endIso: '2025-02-28',
    });
  });

  it('rejects bad keys', () => {
    expect(inclusiveRangeForYearMonth('2026-13')).toBeNull();
    expect(inclusiveRangeForYearMonth('26-03')).toBeNull();
    expect(inclusiveRangeForYearMonth('2026-3')).toBeNull();
    expect(inclusiveRangeForYearMonth('')).toBeNull();
  });
});

describe('display format does not flip day/month', () => {
  const isoJan5 = '2026-01-05';

  it('DD-MM-YYYY: 05-01-2026 → January 5, not May 1', () => {
    expect(parseDisplayDateToIso('05-01-2026', 'DD-MM-YYYY')).toBe(isoJan5);
    expect(parseDisplayDateToIso('05-01-2026', 'DD-MM-YYYY')).not.toBe(
      '2026-05-01',
    );
  });

  it('DD-MMM-YYYY: 05-Jan-2026 → January 5', () => {
    expect(parseDisplayDateToIso('05-Jan-2026', 'DD-MMM-YYYY')).toBe(isoJan5);
    expect(parseDisplayDateToIso('05-jan-2026', 'DD-MMM-YYYY')).toBe(isoJan5);
    expect(parseDisplayDateToIso('05-Jan-2026', 'DD-MMM-YYYY')).not.toBe(
      '2026-05-01',
    );
  });

  it('MM-DD-YYYY: 01-05-2026 → January 5', () => {
    expect(parseDisplayDateToIso('01-05-2026', 'MM-DD-YYYY')).toBe(isoJan5);
  });

  it('YYYY-MM-DD: 2026-01-05 stays January 5', () => {
    expect(parseDisplayDateToIso('2026-01-05', 'YYYY-MM-DD')).toBe(isoJan5);
  });

  it('same typed digits mean different days under different formats', () => {
    // Ambiguous string 05-01-2026:
    expect(parseDisplayDateToIso('05-01-2026', 'DD-MM-YYYY')).toBe('2026-01-05');
    expect(parseDisplayDateToIso('05-01-2026', 'MM-DD-YYYY')).toBe('2026-05-01');
  });

  it('round-trips storage through every display format without drift', () => {
    for (const format of [
      'DD-MM-YYYY',
      'DD-MMM-YYYY',
      'YYYY-MM-DD',
      'MM-DD-YYYY',
    ] as const) {
      expect(roundTripIsoThroughDisplay(isoJan5, format)).toBe(isoJan5);
      expect(roundTripIsoThroughDisplay('2026-05-01', format)).toBe('2026-05-01');
      expect(roundTripIsoThroughDisplay('2024-02-29', format)).toBe('2024-02-29');
    }
  });

  it('formats with weekday (Mon, Tue, …)', () => {
    // 2026-01-05 is a Monday (UTC civil).
    expect(weekdayShortFromIso(isoJan5)).toBe('Mon');
    expect(formatIsoForDisplay(isoJan5, 'DD-MM-YYYY')).toBe('05-01-2026 · Mon');
    expect(formatIsoForDisplay(isoJan5, 'DD-MMM-YYYY')).toBe('05-Jan-2026 · Mon');
    expect(formatIsoForDisplay(isoJan5, 'YYYY-MM-DD')).toBe('2026-01-05 · Mon');
    expect(formatIsoForDisplay(isoJan5, 'MM-DD-YYYY')).toBe('01-05-2026 · Mon');
  });

  it('formats last-txn with weekday (Home policy)', () => {
    expect(formatLastTxnIsoForDisplay(isoJan5, 'DD-MMM-YYYY')).toBe(
      '05-Jan-2026 · Mon',
    );
  });

  it('formats ranges without weekday (ledger Recent / search chips)', () => {
    expect(
      formatIsoRangeForDisplay('2026-08-01', '2026-08-07', 'DD-MM-YYYY'),
    ).toBe('01-08-2026 to 07-08-2026');
    expect(
      formatIsoRangeForDisplay('2026-08-01', '2026-08-01', 'DD-MM-YYYY'),
    ).toBe('01-08-2026');
    expect(formatIsoRangeForDisplay('2026-08-01', null, 'DD-MM-YYYY')).toBe(
      'From 01-08-2026',
    );
    expect(formatIsoRangeForDisplay(null, '2026-08-07', 'DD-MM-YYYY')).toBe(
      'Until 07-08-2026',
    );
  });

  it('parses display that already includes weekday suffix', () => {
    expect(parseDisplayDateToIso('05-01-2026 · Mon', 'DD-MM-YYYY')).toBe(
      isoJan5,
    );
  });

  it('native picker Date ↔ ISO never flips 5 Jan to 1 May', () => {
    const asDate = isoToLocalDate(isoJan5);
    expect(asDate.getFullYear()).toBe(2026);
    expect(asDate.getMonth()).toBe(0); // January
    expect(asDate.getDate()).toBe(5);
    expect(localDateToIso(asDate)).toBe(isoJan5);
    expect(localDateToIso(asDate)).not.toBe('2026-05-01');
  });
});

describe('isoToLocalDate / localDateToIso timezone and DST (F9)', () => {
  const dstCivilDays = [
    '2026-03-08', // US spring-forward
    '2026-03-29', // EU spring-forward
    '2026-11-01', // US fall-back
    '2026-10-25', // EU fall-back
    '2026-01-05',
  ];

  it('isoToLocalDate is local noon on the civil day (not UTC midnight)', () => {
    for (const iso of dstCivilDays) {
      const d = isoToLocalDate(iso);
      expect(d.getHours()).toBe(12);
      expect(d.getMinutes()).toBe(0);
      expect(d.getSeconds()).toBe(0);
      expect(localDateToIso(d)).toBe(iso);
    }
  });

  it('localDateToIso of local noon stays on the civil day; UTC-midnight Date uses local Y/M/D', () => {
    const iso = '2026-03-08';
    const noon = isoToLocalDate(iso);
    const utcMidnight = new Date(Date.UTC(2026, 2, 8, 0, 0, 0, 0));

    expect(localDateToIso(noon)).toBe(iso);

    const utcLocalIso = localDateToIso(utcMidnight);
    const utcIsSameCivilDay =
      utcMidnight.getFullYear() === noon.getFullYear() &&
      utcMidnight.getMonth() === noon.getMonth() &&
      utcMidnight.getDate() === noon.getDate();
    if (utcIsSameCivilDay) {
      expect(utcLocalIso).toBe(iso);
    } else {
      // West of UTC: 8 Mar 00:00Z is the previous local civil day.
      expect(utcLocalIso).not.toBe(iso);
      expect(utcLocalIso).toBe(
        `${utcMidnight.getFullYear()}-${String(utcMidnight.getMonth() + 1).padStart(2, '0')}-${String(utcMidnight.getDate()).padStart(2, '0')}`,
      );
    }
    expect(utcMidnight.toISOString()).toBe('2026-03-08T00:00:00.000Z');
    expect(utcMidnight.getUTCHours()).toBe(0);
    expect(noon.getHours()).toBe(12);
  });
});

describe('relative days from today', () => {
  const today = '2026-07-31';

  it('counts signed calendar days (future / past / same day)', () => {
    expect(calendarDaysFromToday('2026-07-31', today)).toBe(0);
    expect(calendarDaysFromToday('2026-08-01', today)).toBe(1);
    expect(calendarDaysFromToday('2026-08-03', today)).toBe(3);
    expect(calendarDaysFromToday('2026-07-30', today)).toBe(-1);
    expect(calendarDaysFromToday('2026-07-01', today)).toBe(-30);
  });

  it('labels today / past / future with positive day counts', () => {
    expect(relativeDayFromToday('2026-07-31', today)).toEqual({ type: 'today' });
    expect(relativeDayFromToday('2026-07-30', today)).toEqual({
      type: 'past',
      days: 1,
    });
    expect(relativeDayFromToday('2026-07-01', today)).toEqual({
      type: 'past',
      days: 30,
    });
    expect(relativeDayFromToday('2026-08-01', today)).toEqual({
      type: 'future',
      days: 1,
    });
    expect(relativeDayFromToday('2026-08-10', today)).toEqual({
      type: 'future',
      days: 10,
    });
  });

  it('formatRelativeDayFromTodayLabel matches RelativeDayHint copy', () => {
    expect(formatRelativeDayFromTodayLabel('2026-07-31', today)).toBe('today');
    expect(formatRelativeDayFromTodayLabel('2026-07-30', today)).toBe(
      '1 day ago',
    );
    expect(formatRelativeDayFromTodayLabel('2026-07-01', today)).toBe(
      '30 days ago',
    );
    expect(formatRelativeDayFromTodayLabel('2026-08-01', today)).toBe(
      'in 1 day',
    );
    expect(formatRelativeDayFromTodayLabel('2026-08-10', today)).toBe(
      'in 10 days',
    );
    expect(relativeDayUnitWord(1)).toBe('day');
    expect(relativeDayUnitWord(2)).toBe('days');
  });
});

describe('formatYearMonthLabel', () => {
  it('formats yyyy-MM as English month year', () => {
    expect(formatYearMonthLabel('2026-08')).toBe('August 2026');
  });

  it('returns the input when the key is not a civil month', () => {
    expect(formatYearMonthLabel('not-a-month')).toBe('not-a-month');
    expect(formatYearMonthLabel('')).toBe('');
  });
});
