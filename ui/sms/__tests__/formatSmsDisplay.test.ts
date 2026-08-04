import {
  formatAttachedSmsBody,
  formatSmsCandidateDate,
  formatSmsReceivedLine,
} from '../formatSmsDisplay';

describe('formatSmsCandidateDate', () => {
  const base = {
    transactionDate: '2026-08-03',
    transactionTime: null as string | null,
    dateSource: 'message' as const,
  };

  const withTime = {
    ...base,
    transactionTime: '13:45:00' as string | null,
  };

  it('uses profile date format without weekday', () => {
    expect(formatSmsCandidateDate(base, 'DD-MM-YYYY')).toBe('03-08-2026');
    expect(formatSmsCandidateDate(base, 'DD-MMM-YYYY')).toBe('03-Aug-2026');
    expect(formatSmsCandidateDate(base, 'YYYY-MM-DD')).toBe('2026-08-03');
  });

  it('appends profile time when transactionTime is set', () => {
    expect(formatSmsCandidateDate(withTime, 'DD-MMM-YYYY', '24h')).toBe(
      '03-Aug-2026 · 13:45',
    );
    expect(formatSmsCandidateDate(withTime, 'DD-MM-YYYY', '12h')).toBe(
      '03-08-2026 · 1:45 PM',
    );
  });

  it('appends profile time when date came from received-at', () => {
    expect(
      formatSmsCandidateDate(
        { ...withTime, dateSource: 'received' },
        'DD-MMM-YYYY',
        '24h',
      ),
    ).toBe('03-Aug-2026 · 13:45');
    expect(
      formatSmsCandidateDate(
        { ...withTime, dateSource: 'received' },
        'DD-MM-YYYY',
        '12h',
      ),
    ).toBe('03-08-2026 · 1:45 PM');
  });

  it('shows message-embedded time for message date source', () => {
    expect(
      formatSmsCandidateDate(withTime, 'DD-MMM-YYYY', '24h'),
    ).toBe('03-Aug-2026 · 13:45');
  });
});

describe('formatSmsReceivedLine / formatAttachedSmsBody', () => {
  it('uses one received-line contract for card and stored notes', () => {
    const line = formatSmsReceivedLine(
      '2026-08-01T10:30:00.000Z',
      'DD-MMM-YYYY',
      '24h',
    );
    expect(line.startsWith('[SMS Rcvd:')).toBe(true);
    expect(line).toMatch(/\]$/);

    const attached = formatAttachedSmsBody(
      'Rs 500 debited from A/c **1234',
      '2026-08-01T10:30:00.000Z',
      'DD-MMM-YYYY',
      '24h',
    );
    expect(attached).toBe(`Rs 500 debited from A/c **1234\n${line}`);
  });
});
