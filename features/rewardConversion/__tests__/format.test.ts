/**
 * Pill + closed-well strings. `*` joins percent and point value only when the
 * resolved value is not ₹1.00; 0% stays bare; the point number never has ₹.
 */

import { cashbackPillLabel, cashbackWellLabel } from '../domain/format';

describe('cashbackPillLabel', () => {
  it('joins percent and point value when not ₹1.00', () => {
    expect(cashbackPillLabel(500, 25)).toBe('5%*0.25 CB');
    expect(cashbackPillLabel(500, 50)).toBe('5%*0.50 CB');
    expect(cashbackPillLabel(500, 150)).toBe('5%*1.50 CB');
    expect(cashbackPillLabel(175, 25)).toBe('1.75%*0.25 CB');
    expect(cashbackPillLabel(500, 1)).toBe('5%*0.01 CB');
  });

  it('stays plain at ₹1.00 / missing / invalid', () => {
    expect(cashbackPillLabel(500, 100)).toBe('5% CB');
    expect(cashbackPillLabel(500, null)).toBe('5% CB');
    expect(cashbackPillLabel(500, undefined)).toBe('5% CB');
    expect(cashbackPillLabel(500, 0)).toBe('5% CB');
  });

  it('keeps 0% bare even on a points card', () => {
    expect(cashbackPillLabel(0, 25)).toBe('0% CB');
    expect(cashbackPillLabel(0, 100)).toBe('0% CB');
  });
});

describe('cashbackWellLabel', () => {
  it('joins percent and point value when not ₹1.00', () => {
    expect(cashbackWellLabel(500, 25)).toBe('5%*0.25');
    expect(cashbackWellLabel(750, 25)).toBe('7.5%*0.25');
  });

  it('stays plain at ₹1.00 / missing', () => {
    expect(cashbackWellLabel(500, 100)).toBe('5%');
    expect(cashbackWellLabel(500, null)).toBe('5%');
  });

  it('keeps 0% bare', () => {
    expect(cashbackWellLabel(0, 25)).toBe('0%');
  });
});
