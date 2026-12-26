import {
  assertTransactionTime,
  formatHmForDisplay,
  hour12To24,
  hour24To12,
  parseTimeToHm,
  partsToHm,
  timeInputPlaceholder,
} from '../transactionTime';

describe('parseTimeToHm', () => {
  it('returns null for empty', () => {
    expect(parseTimeToHm('')).toBeNull();
    expect(parseTimeToHm('   ')).toBeNull();
  });

  it('parses HH:mm and H:mm', () => {
    expect(parseTimeToHm('09:30')).toBe('09:30');
    expect(parseTimeToHm('9:30')).toBe('09:30');
    expect(parseTimeToHm('23:59')).toBe('23:59');
    expect(parseTimeToHm('0:05')).toBe('00:05');
  });

  it('parses HH:mm:ss by dropping seconds', () => {
    expect(parseTimeToHm('14:30:00')).toBe('14:30');
  });

  it('parses compact digits', () => {
    expect(parseTimeToHm('930')).toBe('09:30');
    expect(parseTimeToHm('0930')).toBe('09:30');
    expect(parseTimeToHm('190000')).toBe('19:00');
  });

  it('parses 12-hour with seconds', () => {
    expect(parseTimeToHm('07:00:00 PM')).toBe('19:00');
    expect(parseTimeToHm('07:00:00PM')).toBe('19:00');
    expect(parseTimeToHm('12:00:00 AM')).toBe('00:00');
  });

  it('parses compact 12-hour with AM/PM', () => {
    expect(parseTimeToHm('0700PM')).toBe('19:00');
    expect(parseTimeToHm('0700 PM')).toBe('19:00');
    expect(parseTimeToHm('0700    pm')).toBe('19:00');
    expect(parseTimeToHm('070000 PM')).toBe('19:00');
    expect(parseTimeToHm('070000PM')).toBe('19:00');
    expect(parseTimeToHm('1230AM')).toBe('00:30');
    expect(parseTimeToHm('1230 PM')).toBe('12:30');
    expect(parseTimeToHm('930am')).toBe('09:30');
  });

  it('parses 12-hour with AM/PM', () => {
    expect(parseTimeToHm('2:30 PM')).toBe('14:30');
    expect(parseTimeToHm('2:30pm')).toBe('14:30');
    expect(parseTimeToHm('12:00 AM')).toBe('00:00');
    expect(parseTimeToHm('12:00 PM')).toBe('12:00');
    expect(parseTimeToHm('12:05 am')).toBe('00:05');
    expect(parseTimeToHm('11:59 p.m.')).toBe('23:59');
    expect(parseTimeToHm('2 pm')).toBe('14:00');
    expect(parseTimeToHm('9:05 AM')).toBe('09:05');
  });

  it('rejects invalid', () => {
    expect(() => parseTimeToHm('24:00')).toThrow(/Invalid time|HH:mm/i);
    expect(() => parseTimeToHm('12:60')).toThrow(/Invalid time|HH:mm/i);
    expect(() => parseTimeToHm('noon')).toThrow(/HH:mm|AM\/PM/i);
    expect(() => parseTimeToHm('13:00 PM')).toThrow(/1–12|Invalid/i);
  });
});

describe('assertTransactionTime / parts', () => {
  it('round-trips parts', () => {
    expect(partsToHm(9, 5)).toBe('09:05');
    expect(assertTransactionTime('00:00')).toBe('00:00');
  });

  it('formatHmForDisplay handles null and formats', () => {
    expect(formatHmForDisplay(null)).toBe('');
    expect(formatHmForDisplay('15:45')).toBe('15:45');
    expect(formatHmForDisplay('15:45', '24h')).toBe('15:45');
    expect(formatHmForDisplay('15:45', '12h')).toBe('3:45 PM');
    expect(formatHmForDisplay('00:05', '12h')).toBe('12:05 AM');
    expect(formatHmForDisplay('12:00', '12h')).toBe('12:00 PM');
  });

  it('hour12 / hour24 convert', () => {
    expect(hour24To12(0)).toEqual({ hour12: 12, period: 'AM' });
    expect(hour24To12(14)).toEqual({ hour12: 2, period: 'PM' });
    expect(hour12To24(12, 'AM')).toBe(0);
    expect(hour12To24(12, 'PM')).toBe(12);
    expect(hour12To24(2, 'PM')).toBe(14);
  });

  it('placeholder by format', () => {
    expect(timeInputPlaceholder('12h')).toBe('h:mm AM');
    expect(timeInputPlaceholder('24h')).toBe('HH:mm');
  });
});
