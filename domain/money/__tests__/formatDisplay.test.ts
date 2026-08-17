import {
  formatCompactMoneyMinor,
  formatMinorAmountDense,
  formatMinorAmountPlainDense,
  formatMoneyMinor,
  formatRunningBalanceCaption,
  formatSignedMoneyMinor,
} from '../formatDisplay';
import { MoneyFormatError } from '../minorUnits';


describe('formatMoneyMinor', () => {
  it('formats positive minor units with symbol (indian default)', () => {
    expect(formatMoneyMinor(1050, '₹', 'indian')).toEqual({
      text: '₹10.50',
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
    expect(result.text.toLowerCase()).not.toContain('owed');
  });

  it('formats zero', () => {
    expect(formatMoneyMinor(0, '₹', 'western')).toEqual({
      text: '₹0.00',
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

describe('formatRunningBalanceCaption', () => {
  it('wraps formatMoneyMinor in parentheses', () => {
    expect(formatRunningBalanceCaption(1050, '₹', 'indian')).toBe('(₹10.50)');
    expect(formatRunningBalanceCaption(-50000, '₹', 'western')).toBe(
      '(-₹500.00)',
    );
  });
});

describe('formatSignedMoneyMinor', () => {
  it('prefixes positive deltas with +', () => {
    expect(formatSignedMoneyMinor(50000, '₹', 'western').text).toBe('+₹500.00');
  });

  it('prefixes negative deltas with −', () => {
    expect(formatSignedMoneyMinor(-50000, '₹', 'western').text).toBe('-₹500.00');
  });

  it('zero stays neutral without sign', () => {
    expect(formatSignedMoneyMinor(0, '₹', 'western')).toEqual({
      text: '₹0.00',
      minor: 0,
    });
  });
});

describe('formatCompactMoneyMinor', () => {
  it('abbreviates thousands, lakhs, and crores from minor units', () => {
    expect(formatCompactMoneyMinor(150_000, '₹')).toBe('₹1.5k'); // ₹1,500
    expect(formatCompactMoneyMinor(1_00_000 * 100, '₹')).toBe('₹1L');
    expect(formatCompactMoneyMinor(1_00_00_000 * 100, '₹')).toBe('₹1Cr');
  });

  it('formats small amounts without k suffix', () => {
    expect(formatCompactMoneyMinor(2450, '₹')).toBe('₹24.50');
    expect(formatCompactMoneyMinor(0, '₹')).toBe('₹0');
  });
});

describe('formatMinorAmountDense', () => {
  it('keeps full digits and drops trailing .00 only (no k/L/Cr)', () => {
    expect(formatMinorAmountDense(100_000, 'indian')).toBe('1,000'); // ₹1,000
    expect(formatMinorAmountDense(100_050, 'indian')).toBe('1,000.50');
    expect(formatMinorAmountDense(150_000, 'indian')).toBe('1,500');
    expect(formatMinorAmountDense(85_00_000, 'indian')).toBe('85,000');
  });
});

describe('formatMinorAmountPlainDense', () => {
  it('drops grouping commas and trailing .00', () => {
    expect(formatMinorAmountPlainDense(1_16_41_400)).toBe('116414');
    expect(formatMinorAmountPlainDense(1_12_80_258)).toBe('112802.58');
    expect(formatMinorAmountPlainDense(70_24_000)).toBe('70240');
  });
});
