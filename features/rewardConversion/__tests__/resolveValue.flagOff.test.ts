/**
 * Flag-off restore: even a stored 25 resolves to the neutral ₹1.00, so every
 * display/math host matches the pre-feature app without touching data.
 */

jest.mock('../config', () => ({
  REWARD_CONVERSION_ENABLED: false,
}));

import { resolveRewardPointValuePaise } from '../domain/resolveValue';

describe('resolveRewardPointValuePaise (flag off)', () => {
  it('always returns neutral 100', () => {
    expect(resolveRewardPointValuePaise(25)).toBe(100);
    expect(resolveRewardPointValuePaise(100)).toBe(100);
    expect(resolveRewardPointValuePaise(null)).toBe(100);
    expect(resolveRewardPointValuePaise(undefined)).toBe(100);
  });
});
