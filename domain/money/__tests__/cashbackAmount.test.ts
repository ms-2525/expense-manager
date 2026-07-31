import {
  cashbackAmountMinor,
  formatBpAsPercent,
  formatPercentLabel,
  formatSignedCashback,
  parsePercentToBp,
  signedCashbackAmountMinor,
} from '../cashback';

describe('parsePercentToBp', () => {
  it('converts whole and fractional percents', () => {
    expect(parsePercentToBp('5')).toBe(500);
    expect(parsePercentToBp('1.5')).toBe(150);
    expect(parsePercentToBp('1.75')).toBe(175);
    expect(parsePercentToBp('5%')).toBe(500);
    expect(parsePercentToBp('')).toBe(0);
  });

  it('rejects invalid input', () => {
    expect(() => parsePercentToBp('abc')).toThrow(/number/);
    expect(() => parsePercentToBp('1.234')).toThrow(/number/);
    expect(() => parsePercentToBp('-1')).toThrow(/number|range/);
  });
});

describe('formatBpAsPercent', () => {
  it('formats without trailing zeros', () => {
    expect(formatBpAsPercent(500)).toBe('5');
    expect(formatBpAsPercent(150)).toBe('1.5');
    expect(formatBpAsPercent(175)).toBe('1.75');
    expect(formatBpAsPercent(0)).toBe('0');
  });
});

describe('formatPercentLabel', () => {
  it('adds percent sign', () => {
    expect(formatPercentLabel(175)).toBe('1.75%');
  });
});

describe('cashbackAmountMinor', () => {
  it('computes amount × percent', () => {
    // ₹1000.00 × 1.75% = ₹17.50
    expect(cashbackAmountMinor(100_000, 175)).toBe(1750);
    // ₹100.00 × 5% = ₹5.00
    expect(cashbackAmountMinor(10_000, 500)).toBe(500);
    // ₹33.33 × 1% = ₹0.33
    expect(cashbackAmountMinor(3333, 100)).toBe(33);
  });

  it('returns 0 when amount or percent is 0', () => {
    expect(cashbackAmountMinor(0, 500)).toBe(0);
    expect(cashbackAmountMinor(10_000, 0)).toBe(0);
  });
});

describe('signedCashbackAmountMinor', () => {
  it('expense keeps amount sign; income flips', () => {
    // ₹1000 @ 5%
    expect(signedCashbackAmountMinor(100_000, 500, 'expense')).toBe(5000);
    expect(signedCashbackAmountMinor(100_000, 500, 'income')).toBe(-5000);
    // Negative expense (refund) → negative cashback
    expect(signedCashbackAmountMinor(-100_000, 500, 'expense')).toBe(-5000);
    // Negative income → positive cashback after flip
    expect(signedCashbackAmountMinor(-100_000, 500, 'income')).toBe(5000);
  });

  it('transfer is always 0', () => {
    expect(signedCashbackAmountMinor(100_000, 500, 'transfer')).toBe(0);
  });
});

describe('formatSignedCashback', () => {
  it('always includes + or −', () => {
    expect(formatSignedCashback(5000, '₹', 'integer').text).toBe('+₹50.00');
    expect(formatSignedCashback(-5000, '₹', 'integer').text).toBe('-₹50.00');
  });
});
