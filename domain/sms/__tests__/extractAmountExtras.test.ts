import { extractAmountMinor } from '../extractAmount';

describe('extractAmountMinor extras', () => {
  it('uses default currency markers when keyword list empty', () => {
    expect(extractAmountMinor('INR 1,250.50 debited', [])).toBe(125050);
    expect(extractAmountMinor('Rs. 99.00 spent', [])).toBe(9900);
  });

  it('falls back to largest amount when marker exists but not adjacent', () => {
    // Marker present; amount may be outside tight window → fallback largest
    const body = 'Thank you. Amount 42.00 processed. INR reference only at end.';
    const minor = extractAmountMinor(body, ['INR']);
    expect(minor).toBe(4200);
  });

  it('returns null without currency marker and without reliable amount window', () => {
    expect(extractAmountMinor('Your balance is fine', ['INR', '₹'])).toBeNull();
  });

  it('ignores zero / non-positive tokens', () => {
    expect(extractAmountMinor('INR 0.00 debited', ['INR'])).toBeNull();
  });
});
