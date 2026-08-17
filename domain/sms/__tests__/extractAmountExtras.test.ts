import { extractAmountMinor } from '../extractAmount';
import { FIXTURE_KEYWORDS, FIXTURE_SMS } from '../fixtures';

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

  it('prefers the amount closest to a currency marker over an earlier account number', () => {
    expect(
      extractAmountMinor(FIXTURE_SMS.saraswatCredit, FIXTURE_KEYWORDS.currency),
    ).toBe(4200000);
  });

  it('still reads an amount that sits immediately before the marker', () => {
    expect(extractAmountMinor('Paid 1,250.00 INR from savings', ['INR'])).toBe(
      125000,
    );
  });

  it('on equal distance prefers the amount after the marker, not the account number before it', () => {
    expect(
      extractAmountMinor('A/c 0111074 INR 42,000.00 credited', ['INR']),
    ).toBe(4200000);
  });

  it('uses only the first helper so a later balance INR cannot win', () => {
    expect(
      extractAmountMinor(
        'INR 1,250.00 debited. Avl Bal INR 10,000.00',
        ['INR'],
      ),
    ).toBe(125000);
  });

  it('keeps the first-helper amount even when a later INR sits tighter', () => {
    expect(
      extractAmountMinor('INR  42000 and INR 67272', ['INR']),
    ).toBe(4200000);
  });
});
