import { currentBalanceMinor } from '../currentBalance';
import { MoneyFormatError } from '../minorUnits';

describe('currentBalanceMinor (ticket 03)', () => {
  it('returns opening when there are no transactions', () => {
    expect(currentBalanceMinor(1200000, 0)).toBe(1200000);
    expect(currentBalanceMinor(-500, 0)).toBe(-500);
  });

  it('rejects non-integer opening', () => {
    expect(() => currentBalanceMinor(10.5, 0)).toThrow(MoneyFormatError);
  });

  it('rejects negative transaction count', () => {
    expect(() => currentBalanceMinor(100, -1)).toThrow(/non-negative/);
  });

  it('does not invent running balance when transactions exist', () => {
    expect(() => currentBalanceMinor(100, 1)).toThrow(/ticket 05/);
  });
});
