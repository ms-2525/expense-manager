/**
 * Flag-off restore: no `*value` text anywhere, even with a stored 25.
 */

jest.mock('../config', () => ({
  REWARD_CONVERSION_ENABLED: false,
}));

import { cashbackPillLabel, cashbackWellLabel } from '../domain/format';

describe('cashback labels (flag off)', () => {
  it('never joins the point value', () => {
    expect(cashbackPillLabel(500, 25)).toBe('5% CB');
    expect(cashbackWellLabel(500, 25)).toBe('5%');
    expect(cashbackPillLabel(0, 25)).toBe('0% CB');
  });
});
