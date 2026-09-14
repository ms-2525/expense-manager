import { resolveRewardPointValuePaise } from '../domain/resolveValue';

describe('resolveRewardPointValuePaise (flag on)', () => {
  it('passes valid positive integer paise through', () => {
    expect(resolveRewardPointValuePaise(25)).toBe(25);
    expect(resolveRewardPointValuePaise(50)).toBe(50);
    expect(resolveRewardPointValuePaise(100)).toBe(100);
    expect(resolveRewardPointValuePaise(100_000)).toBe(100_000);
  });

  it('defaults missing / non-integer / below 1 to neutral 100', () => {
    expect(resolveRewardPointValuePaise(null)).toBe(100);
    expect(resolveRewardPointValuePaise(undefined)).toBe(100);
    expect(resolveRewardPointValuePaise(0)).toBe(100);
    expect(resolveRewardPointValuePaise(-5)).toBe(100);
    expect(resolveRewardPointValuePaise(1.5)).toBe(100);
    expect(resolveRewardPointValuePaise(Number.NaN)).toBe(100);
  });
});
