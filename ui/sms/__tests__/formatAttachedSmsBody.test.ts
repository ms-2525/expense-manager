import { formatAttachedSmsBody } from '../formatSmsLastSyncAt';

describe('formatAttachedSmsBody', () => {
  it('appends received timestamp line after the SMS body', () => {
    const result = formatAttachedSmsBody(
      'Rs 500 debited from A/c **1234',
      '2026-08-01T10:30:00.000Z',
      'DD-MMM-YYYY',
      '24h',
    );
    expect(result.startsWith('Rs 500 debited from A/c **1234\n')).toBe(true);
    expect(result).toContain('[SMS Rcvd:');
    expect(result).toMatch(/\]$/);
  });
});
