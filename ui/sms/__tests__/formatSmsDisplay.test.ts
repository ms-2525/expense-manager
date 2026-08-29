import {
  formatAttachedSmsBody,
  formatSmsCandidateDate,
  formatSmsReceivedLine,
  smsCandidateDateTimeLabels,
  smsInboxCardTimeLine,
  SMS_INBOX_TIME_NOT_FOUND,
} from '../formatSmsDisplay';

describe('smsCandidateDateTimeLabels', () => {
  const base = {
    transactionDate: '2026-08-03',
    transactionTime: null as string | null,
    dateSource: 'message' as const,
  };

  const withTime = {
    ...base,
    transactionTime: '13:45:00' as string | null,
  };

  it('returns date only when the SMS date has no clock time', () => {
    expect(smsCandidateDateTimeLabels(base, 'DD-MMM-YYYY')).toEqual({
      date: '03-Aug-2026',
      time: null,
    });
  });

  it('returns date and time on separate fields when time is parsed', () => {
    expect(
      smsCandidateDateTimeLabels(withTime, 'DD-MMM-YYYY', '24h'),
    ).toEqual({ date: '03-Aug-2026', time: '13:45' });
    expect(
      smsCandidateDateTimeLabels(withTime, 'DD-MM-YYYY', '12h'),
    ).toEqual({ date: '03-08-2026', time: '1:45 PM' });
  });
});

describe('smsInboxCardTimeLine', () => {
  it('uses the parsed SMS time when the message has a clock', () => {
    expect(
      smsInboxCardTimeLine('1:45 PM', 'message'),
    ).toEqual({ text: '1:45 PM', missing: false });
  });

  it('says no time found when the date is from the SMS but no clock was parsed', () => {
    expect(smsInboxCardTimeLine(null, 'message')).toEqual({
      text: SMS_INBOX_TIME_NOT_FOUND,
      missing: true,
    });
    expect(SMS_INBOX_TIME_NOT_FOUND).toBe('No time found');
  });

  it('does not invent a time line when the date itself is the arrival day and there is no clock', () => {
    expect(smsInboxCardTimeLine(null, 'received')).toBeNull();
  });
});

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

  it('joins date · time for compact summaries when time is set', () => {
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
