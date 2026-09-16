import {
  assertIntegerMinor,
  displayToMinor,
  minorToDisplay,
  MoneyFormatError,
  roundHalfAwayFromZero,
  roundTripDisplay,
} from '../minorUnits';

describe('minor unit conversion', () => {
  it('converts display 10.50 to 1050 paise', () => {
    expect(displayToMinor('10.50')).toBe(1050);
  });

  it('converts 1050 paise back to 10.50', () => {
    expect(minorToDisplay(1050)).toBe('10.50');
  });

  it('round-trips common amounts', () => {
    for (const value of ['0', '0.01', '1', '10.50', '999999.99', '-3.25']) {
      expect(roundTripDisplay(value)).toBe(
        value.includes('.') ? value : minorToDisplay(displayToMinor(value)),
      );
    }
    expect(roundTripDisplay('10')).toBe('10.00');
    expect(roundTripDisplay('10.5')).toBe('10.50');
  });

  it('supports signed negative expense-style amounts', () => {
    expect(displayToMinor('-100.00')).toBe(-10000);
    expect(minorToDisplay(-10000)).toBe('-100.00');
  });

  it('rejects more than two decimal places', () => {
    expect(() => displayToMinor('10.505')).toThrow(MoneyFormatError);
  });

  it('rejects empty and non-numeric strings', () => {
    expect(() => displayToMinor('')).toThrow(MoneyFormatError);
    expect(() => displayToMinor('abc')).toThrow(MoneyFormatError);
    expect(() => displayToMinor('10.5.0')).toThrow(MoneyFormatError);
  });

  it('rejects float values as ledger storage', () => {
    expect(() => assertIntegerMinor(10.5)).toThrow(MoneyFormatError);
    expect(() => minorToDisplay(10.5)).toThrow(MoneyFormatError);
  });

  it('accepts integer zero and large safe integers', () => {
    expect(minorToDisplay(0)).toBe('0.00');
    expect(displayToMinor('0.00')).toBe(0);
    expect(assertIntegerMinor(Number.MAX_SAFE_INTEGER)).toBeUndefined();
  });

  it('trims surrounding spaces on display parse', () => {
    expect(displayToMinor('  10.50  ')).toBe(1050);
  });

  it('parses typed +0 and -0 as +0 (never IEEE -0)', () => {
    expect(Object.is(displayToMinor('0'), 0)).toBe(true);
    expect(Object.is(displayToMinor('0.00'), 0)).toBe(true);
    expect(Object.is(displayToMinor('-0'), 0)).toBe(true);
    expect(Object.is(displayToMinor('-0.00'), 0)).toBe(true);
    expect(Object.is(displayToMinor('-0.0'), 0)).toBe(true);
  });

  it('rejects values outside the safe integer range', () => {
    expect(() => assertIntegerMinor(Number.MAX_SAFE_INTEGER + 1)).toThrow(
      MoneyFormatError,
    );
  });
});

describe('roundHalfAwayFromZero', () => {
  it.each([
    [0, 0],
    [-0, 0],
    [0.4, 0],
    [-0.4, 0],
    [0.5, 1],
    [-0.5, -1],
    [1.5, 2],
    [-1.5, -2],
    [10.005 * 100, 1001],
    [-1.235 * 100, -124],
  ])('roundHalfAwayFromZero(%s) → %s', (input, expected) => {
    expect(roundHalfAwayFromZero(input)).toBe(expected);
    expect(Object.is(roundHalfAwayFromZero(input), -0)).toBe(false);
  });

  it('leaves non-finite values unchanged', () => {
    expect(Number.isNaN(roundHalfAwayFromZero(Number.NaN))).toBe(true);
    expect(roundHalfAwayFromZero(Number.POSITIVE_INFINITY)).toBe(
      Number.POSITIVE_INFINITY,
    );
  });
});
