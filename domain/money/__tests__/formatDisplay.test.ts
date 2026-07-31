import { formatMoneyMinor, formatSignedMoneyMinor } from '../formatDisplay';
import { MoneyFormatError } from '../minorUnits';

describe('formatMoneyMinor', () => {
  it('formats positive minor units with symbol (indian default)', () => {
    expect(formatMoneyMinor(1050, '₹', 'indian')).toEqual({
      text: '₹10.50',
      colorRole: 'positive',
      minor: 1050,
    });
  });

  it('formats with western grouping when requested', () => {
    expect(formatMoneyMinor(123456789, '₹', 'western').text).toBe(
      '₹1,234,567.89',
    );
  });

  it('formats negative minor units without “owed” label', () => {
    const result = formatMoneyMinor(-50000, '₹', 'western');
    expect(result.text).toBe('-₹500.00');
    expect(result.colorRole).toBe('negative');
    expect(result.text.toLowerCase()).not.toContain('owed');
  });

  it('treats zero as neutral color role', () => {
    expect(formatMoneyMinor(0, '₹', 'western')).toEqual({
      text: '₹0.00',
      colorRole: 'zero',
      minor: 0,
    });
  });

  it('no-separator mode keeps two decimals without commas', () => {
    expect(formatMoneyMinor(1050, '₹', 'integer').text).toBe('₹10.50');
    expect(formatMoneyMinor(123456789, '₹', 'integer').text).toBe(
      '₹1234567.89',
    );
  });


  it('defaults empty symbol to ₹', () => {
    expect(formatMoneyMinor(100, '', 'western').text).toBe('₹1.00');
  });

  it('rejects non-integer minor units', () => {
    expect(() => formatMoneyMinor(10.5, '₹')).toThrow(MoneyFormatError);
  });
});

describe('formatSignedMoneyMinor', () => {
  it('prefixes positive deltas with +', () => {
    expect(formatSignedMoneyMinor(50000, '₹', 'western').text).toBe('+₹500.00');
    expect(formatSignedMoneyMinor(50000, '₹', 'western').colorRole).toBe(
      'positive',
    );
  });

  it('prefixes negative deltas with −', () => {
    expect(formatSignedMoneyMinor(-50000, '₹', 'western').text).toBe('-₹500.00');
    expect(formatSignedMoneyMinor(-50000, '₹', 'western').colorRole).toBe(
      'negative',
    );
  });

  it('zero stays neutral without sign', () => {
    expect(formatSignedMoneyMinor(0, '₹', 'western')).toEqual({
      text: '₹0.00',
      colorRole: 'zero',
      minor: 0,
    });
  });
});
