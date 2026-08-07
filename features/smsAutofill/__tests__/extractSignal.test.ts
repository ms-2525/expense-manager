import {
  extractSmsAutofillSignal,
  normalizeUpiLocalPart,
  stripStoredSmsFooter,
} from '../domain';

describe('extractSmsAutofillSignal', () => {
  it('normalizes UPI local-part so PSP suffixes share one key', () => {
    expect(normalizeUpiLocalPart('swiggy@ybl')).toBe('swiggy');
    expect(normalizeUpiLocalPart('SWIGGY@okicici')).toBe('swiggy');

    const a = extractSmsAutofillSignal(
      'Rs.250 debited to swiggy@ybl via UPI. Avl Bal Rs.5000.',
    );
    const b = extractSmsAutofillSignal(
      'Rs.300 debited to swiggy@okicici via UPI. Avl Bal Rs.4000.',
    );
    expect(a.kind).toBe('upi');
    expect(b.kind).toBe('upi');
    expect(a.key).toBe(b.key);
    expect(a.key).toBe('k:upi:swiggy');
  });

  it('extracts paid-to merchant phrase', () => {
    const signal = extractSmsAutofillSignal(
      'INR 420 paid to SWIGGY BANGALORE on 07-08-26. Avl Bal INR 12000.',
    );
    expect(signal.kind).toBe('phrase');
    expect(signal.displayLabel?.toLowerCase()).toContain('swiggy');
  });

  it('extracts UPI/P2M bank narration merchant', () => {
    const signal = extractSmsAutofillSignal(
      'INR 150.00 debited from A/c XX12. UPI/P2M/ZOMATO/REF123. Avl Bal INR 9.',
    );
    expect(signal.kind === 'phrase' || signal.kind === 'upi').toBe(true);
    expect(signal.key.toLowerCase()).toMatch(/zomato/);
  });

  it('returns none for generic bank debit with no merchant', () => {
    const signal = extractSmsAutofillSignal(
      'INR 500 debited from A/c XX1234 on 07-08-26. Avl Bal INR 12000.',
    );
    expect(signal.kind).toBe('none');
  });

  it('strips stored SMS footer before extracting', () => {
    const body =
      'INR 200 spent at NETFLIX on card XX11. Avl Bal INR 9.\n[SMS Rcvd: 07 Aug 2026 · 09:00]';
    expect(stripStoredSmsFooter(body)).not.toContain('SMS Rcvd');
    const signal = extractSmsAutofillSignal(body);
    expect(signal.kind).toBe('phrase');
    expect(signal.displayLabel?.toLowerCase()).toContain('netflix');
  });

  it('does not use weak residual tokens when disabled (default)', () => {
    // Body with only a leftover brand-ish token after strip — no paid-to / UPI.
    // With ALLOW_WEAK_TOKEN=false this must stay none (precision).
    const signal = extractSmsAutofillSignal(
      'INR 99 debited from A/c XX99 for MYBRANDXYZ. Avl Bal INR 1.',
    );
    // Either none (weak off) or phrase if "for X" matched — "for" is not a phrase pattern.
    // Residual would be token; default config disables it.
    expect(signal.kind === 'none' || signal.kind === 'phrase').toBe(true);
    if (signal.kind === 'token') {
      throw new Error('weak token path should be off by default');
    }
  });
});
