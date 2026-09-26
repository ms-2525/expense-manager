import { extractAmountMinor } from '../extractAmount';
import { FIXTURE_KEYWORDS, FIXTURE_SMS } from '../fixtures';

describe('extractAmountMinor extras', () => {
  it('uses default currency markers when keyword list empty', () => {
    expect(extractAmountMinor('INR 1,250.50 debited', [])).toBe(125050);
    expect(extractAmountMinor('Rs. 99.00 spent', [])).toBe(9900);
  });

  it('falls back to largest amount when marker exists but not adjacent', () => {
    // First INR must sit more than ±24 chars from every amount, or this is
    // still the first-helper window (the old "processed. INR" body was 17
    // chars — fallback could be deleted and this still passed).
    const body = `Thank you. Amount 42.00 processed${' and confirmed'.repeat(3)}. INR ref.`;
    expect(extractAmountMinor(body, ['INR'])).toBe(4200);
  });

  it('returns null without currency marker even when the body has numbers', () => {
    expect(extractAmountMinor('Your balance is fine', ['INR', '₹'])).toBeNull();
    expect(
      extractAmountMinor('OTP 482910 valid for 10 min. Do not share.', [
        'INR',
        '₹',
      ]),
    ).toBeNull();
  });

  it('keeps a 4-digit amount that is not comma-grouped', () => {
    expect(
      extractAmountMinor(
        'Debited Rs 1651.75 from a/c X4152 on 22Sep26 10:22 via UPI to MAKEMYTRIP',
        ['Rs', 'INR'],
      ),
    ).toBe(165175);
    expect(
      extractAmountMinor(
        'Thank you for using MMT-PAY. INR 3000.00 has been debited. Updated Balance: INR 1500.00',
        ['INR'],
      ),
    ).toBe(300000);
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

  it('prefers the longer chip at the same start so Rs. wins over Rs', () => {
    expect(
      extractAmountMinor('Rs. 250.00 spent at store', ['Rs', 'Rs.']),
    ).toBe(25000);
  });

  it('reads the default rupees helper and the smallest 1-paise amount', () => {
    expect(extractAmountMinor('rupees 99.50 credited', [])).toBe(9950);
    expect(extractAmountMinor('INR 0.01 debited', ['INR'])).toBe(1);
  });

  it('parses Indian lakh grouping next to the first helper', () => {
    expect(extractAmountMinor('INR 1,25,000.00 debited', ['INR'])).toBe(
      12_500_000,
    );
  });
});
