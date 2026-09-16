import { cashFlowListSignedAmountMinor } from '@/domain/transactions';

import {
  cashbackAmountMinor,
  convertedCashbackAmountMinor,
  formatBpAsPercent,
  formatPercentLabel,
  formatSignedCashback,
  formSignedCashbackMinor,
  ledgerSignedCashbackMinor,
  NEUTRAL_REWARD_POINT_VALUE_PAISE,
  parseOptionalPercentToBp,
  parsePercentToBp,
  readStoredCashbackPercentBp,
  signedCashbackAmountMinor,
  storedCashbackColumns,
} from '../cashback';

describe('parsePercentToBp', () => {
  it('converts whole and fractional percents', () => {
    expect(parsePercentToBp('5')).toBe(500);
    expect(parsePercentToBp('1.5')).toBe(150);
    expect(parsePercentToBp('1.75')).toBe(175);
    expect(parsePercentToBp('5%')).toBe(500);
    expect(parsePercentToBp('')).toBe(0);
    expect(parsePercentToBp('1000')).toBe(100_000);
  });

  it('rejects invalid input', () => {
    expect(() => parsePercentToBp('abc')).toThrow(/number/);
    expect(() => parsePercentToBp('1.234')).toThrow(/number/);
    expect(() => parsePercentToBp('-1')).toThrow(/number|range/);
    expect(() => parsePercentToBp('1000.01')).toThrow(/number|range/);
  });
});

describe('parseOptionalPercentToBp', () => {
  it('blank is no rate; 0 is 0% applied', () => {
    expect(parseOptionalPercentToBp('')).toBeNull();
    expect(parseOptionalPercentToBp('  ')).toBeNull();
    expect(parseOptionalPercentToBp('0')).toBe(0);
    expect(parseOptionalPercentToBp('0%')).toBe(0);
    expect(parseOptionalPercentToBp('5')).toBe(500);
  });
});

describe('stored cashback columns', () => {
  it('writes null as unset 0 and 0% as set 0', () => {
    expect(storedCashbackColumns(null)).toEqual({
      cashbackPercentBp: 0,
      cashbackRateSet: 0,
    });
    expect(storedCashbackColumns(undefined)).toEqual({
      cashbackPercentBp: 0,
      cashbackRateSet: 0,
    });
    expect(storedCashbackColumns(0)).toEqual({
      cashbackPercentBp: 0,
      cashbackRateSet: 1,
    });
    expect(storedCashbackColumns(500)).toEqual({
      cashbackPercentBp: 500,
      cashbackRateSet: 1,
    });
  });

  it('rejects negative or over-max basis points on write', () => {
    expect(() => storedCashbackColumns(-1)).toThrow(/non-negative/);
    expect(() => storedCashbackColumns(100_001)).toThrow(/out of range/);
    expect(() => storedCashbackColumns(1.5)).toThrow(/non-negative integer/);
  });

  it('reads set/unset and falls back for missing rate_set', () => {
    expect(readStoredCashbackPercentBp(0, 0)).toBeNull();
    expect(readStoredCashbackPercentBp(0, 1)).toBe(0);
    expect(readStoredCashbackPercentBp(500, 1)).toBe(500);
    expect(readStoredCashbackPercentBp(500, 0)).toBeNull();
    expect(readStoredCashbackPercentBp(500, undefined)).toBe(500);
    expect(readStoredCashbackPercentBp(0, undefined)).toBeNull();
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

  it('rounds 0.5 paise half away from zero (same as the calculator)', () => {
    // ₹0.50 × 1% = 0.5 paise → 1
    expect(cashbackAmountMinor(50, 100)).toBe(1);
    // Refund of the same magnitude → −1 (not IEEE −0)
    expect(cashbackAmountMinor(-50, 100)).toBe(-1);
    expect(Object.is(cashbackAmountMinor(-50, 100), -0)).toBe(false);
    // ₹0.49 × 1% = 0.49 paise → 0
    expect(cashbackAmountMinor(49, 100)).toBe(0);
    expect(Object.is(cashbackAmountMinor(-49, 100), 0)).toBe(true);
  });

  it('rejects non-integer amount, negative %, and over-max %', () => {
    expect(() => cashbackAmountMinor(10.5, 500)).toThrow(/integer minor/);
    expect(() => cashbackAmountMinor(10_000, -1)).toThrow(/non-negative/);
    expect(() => cashbackAmountMinor(10_000, 100_001)).toThrow(/out of range/);
  });
});

describe('convertedCashbackAmountMinor', () => {
  it('multiplies by the reward point value with one round', () => {
    // ₹1000.00 @ 5% @ ₹0.25 = ₹12.50
    expect(convertedCashbackAmountMinor(100_000, 500, 25)).toBe(1250);
    // ₹100.00 @ 5% @ ₹0.50 = ₹2.50
    expect(convertedCashbackAmountMinor(10_000, 500, 50)).toBe(250);
    // ₹33.33 @ 1% @ ₹0.25 = ₹0.08
    expect(convertedCashbackAmountMinor(3333, 100, 25)).toBe(8);
  });

  it('100 is identity with the 2-arg helper', () => {
    expect(NEUTRAL_REWARD_POINT_VALUE_PAISE).toBe(100);
    expect(convertedCashbackAmountMinor(100_000, 175, 100)).toBe(
      cashbackAmountMinor(100_000, 175),
    );
    expect(convertedCashbackAmountMinor(10_000, 500, 100)).toBe(
      cashbackAmountMinor(10_000, 500),
    );
    expect(convertedCashbackAmountMinor(3333, 100, 100)).toBe(
      cashbackAmountMinor(3333, 100),
    );
  });

  it('returns 0 when amount or percent is 0', () => {
    expect(convertedCashbackAmountMinor(0, 500, 25)).toBe(0);
    expect(convertedCashbackAmountMinor(10_000, 0, 25)).toBe(0);
  });

  it('rejects an invalid point value', () => {
    expect(() => convertedCashbackAmountMinor(10_000, 500, 0)).toThrow(
      /positive integer/,
    );
    expect(() => convertedCashbackAmountMinor(10_000, 500, 1.5)).toThrow(
      /positive integer/,
    );
  });

  it('rounds 0.5 paise after the point-value multiply', () => {
    // 200 paise × 1% × ₹0.25 = 0.5 paise → 1
    expect(convertedCashbackAmountMinor(200, 100, 25)).toBe(1);
    expect(convertedCashbackAmountMinor(199, 100, 25)).toBe(0);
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

  it('threads the reward point value through the optional 4th arg', () => {
    expect(signedCashbackAmountMinor(100_000, 500, 'expense', 25)).toBe(1250);
    expect(signedCashbackAmountMinor(100_000, 500, 'income', 25)).toBe(-1250);
    expect(signedCashbackAmountMinor(100_000, 500, 'transfer', 25)).toBe(0);
    expect(signedCashbackAmountMinor(100_000, 500, 'expense')).toBe(5000);
  });
});

describe('formSignedCashbackMinor', () => {
  it('hides when no rate or transfer; 0% still captions ₹0', () => {
    expect(formSignedCashbackMinor(100_000, null, 'expense')).toBeNull();
    expect(formSignedCashbackMinor(100_000, 500, 'transfer')).toBeNull();
    expect(formSignedCashbackMinor(100_000, 0, 'expense')).toBe(0);
    expect(formSignedCashbackMinor(100_000, 500, 'expense')).toBe(5000);
    expect(formSignedCashbackMinor(100_000, 500, 'income')).toBe(-5000);
  });

  it('threads the reward point value for the form caption', () => {
    expect(formSignedCashbackMinor(100_000, 500, 'expense', 25)).toBe(1250);
    expect(formSignedCashbackMinor(100_000, 500, 'income', 25)).toBe(-1250);
  });
});

describe('ledgerSignedCashbackMinor', () => {
  it('hides when no rate or transfer', () => {
    expect(ledgerSignedCashbackMinor(-100_000, null, 'expense')).toBeNull();
    expect(ledgerSignedCashbackMinor(-100_000, undefined, 'expense')).toBeNull();
    expect(ledgerSignedCashbackMinor(-100_000, 500, 'transfer')).toBeNull();
  });

  it('matches form signed cashback from cash-flow list amounts', () => {
    // ₹1000 spend @ 5% → cash-flow −₹1000, earn +₹50
    expect(ledgerSignedCashbackMinor(-100_000, 500, 'expense')).toBe(5000);
    // refund → cash-flow +₹1000, reverse −₹50
    expect(ledgerSignedCashbackMinor(100_000, 500, 'expense')).toBe(-5000);
    // income +₹1000 @ 5% → −₹50
    expect(ledgerSignedCashbackMinor(100_000, 500, 'income')).toBe(-5000);
  });

  it('0% applied still shows a caption (₹0), not hidden', () => {
    expect(ledgerSignedCashbackMinor(-100_000, 0, 'expense')).toBe(0);
  });

  it('threads the reward point value for ledger captions', () => {
    expect(ledgerSignedCashbackMinor(-100_000, 500, 'expense', 25)).toBe(1250);
    expect(ledgerSignedCashbackMinor(100_000, 500, 'income', 25)).toBe(-1250);
  });
});

describe('cash-flow list sign + ledger helper matches form caption', () => {
  it('expense spend, refund, and income share one ₹', () => {
    const spendFlow = cashFlowListSignedAmountMinor('expense', 100_000);
    expect(spendFlow).toBe(-100_000);
    expect(ledgerSignedCashbackMinor(spendFlow, 500, 'expense')).toBe(
      formSignedCashbackMinor(100_000, 500, 'expense'),
    );

    const refundFlow = cashFlowListSignedAmountMinor('expense', -100_000);
    expect(refundFlow).toBe(100_000);
    expect(ledgerSignedCashbackMinor(refundFlow, 500, 'expense')).toBe(
      formSignedCashbackMinor(-100_000, 500, 'expense'),
    );

    const incomeFlow = cashFlowListSignedAmountMinor('income', 100_000);
    expect(incomeFlow).toBe(100_000);
    expect(ledgerSignedCashbackMinor(incomeFlow, 500, 'income')).toBe(
      formSignedCashbackMinor(100_000, 500, 'income'),
    );
  });
});

describe('formatSignedCashback', () => {
  it('always includes + or −', () => {
    expect(formatSignedCashback(5000, '₹', 'integer').text).toBe('+₹50.00');
    expect(formatSignedCashback(-5000, '₹', 'integer').text).toBe('-₹50.00');
    expect(formatSignedCashback(0, '₹').text).toBe('+₹0.00');
  });

  it('falls back to ₹ when the symbol is blank', () => {
    expect(formatSignedCashback(100, '').text).toBe('+₹1.00');
  });
});
