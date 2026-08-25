import {
  SMS_INBOX_PARSE_FILTERS_OFF,
  cycleSmsInboxParseFilter,
  filterSmsInboxCandidatesByParse,
  matchesSmsInboxParseFilters,
  smsInboxAmountParseBucket,
  smsInboxDateParseBucket,
  smsInboxParseFiltersAreOff,
  smsInboxTimeParseBucket,
  type SmsInboxParseFilters,
} from '../inboxParseFilter';
import type { SmsCandidate } from '../types';

function candidate(overrides: Partial<SmsCandidate> = {}): SmsCandidate {
  return {
    fingerprint: 'hash:1',
    typeGuess: 'expense',
    amountMinor: 129900,
    transactionDate: '2026-08-17',
    transactionTime: '10:15',
    dateSource: 'message',
    accountMatch: { kind: 'unique', matchedAccountIds: ['acct-hdfc'] },
    body: 'INR 1,299.00 debited',
    receivedAt: '2026-08-17T10:15:00.000Z',
    possibleDuplicate: false,
    ...overrides,
  };
}

const uniqueMessage = candidate();
const multiArrived = candidate({
  fingerprint: 'hash:2',
  accountMatch: { kind: 'multiple', matchedAccountIds: ['acct-hdfc', 'acct-sbi'] },
  dateSource: 'received',
  transactionTime: '09:00',
});
const noneNoTime = candidate({
  fingerprint: 'hash:3',
  accountMatch: { kind: 'none', matchedAccountIds: [] },
  transactionTime: null,
  amountMinor: null,
});
const uniqueNoAmount = candidate({
  fingerprint: 'hash:4',
  amountMinor: null,
});

describe('smsInboxParseFiltersAreOff', () => {
  it('is true only when every chip is off', () => {
    expect(smsInboxParseFiltersAreOff(SMS_INBOX_PARSE_FILTERS_OFF)).toBe(true);
    expect(
      smsInboxParseFiltersAreOff({
        ...SMS_INBOX_PARSE_FILTERS_OFF,
        amount: 'present',
      }),
    ).toBe(false);
  });
});

describe('cycleSmsInboxParseFilter', () => {
  it('cycles Account Single → Multi → No account → Off', () => {
    let next: SmsInboxParseFilters = SMS_INBOX_PARSE_FILTERS_OFF;
    next = cycleSmsInboxParseFilter(next, 'account');
    expect(next.account).toBe('unique');
    next = cycleSmsInboxParseFilter(next, 'account');
    expect(next.account).toBe('multiple');
    next = cycleSmsInboxParseFilter(next, 'account');
    expect(next.account).toBe('none');
    next = cycleSmsInboxParseFilter(next, 'account');
    expect(next.account).toBe('off');
  });

  it('cycles Date In message → Arrived → Off', () => {
    let next = cycleSmsInboxParseFilter(SMS_INBOX_PARSE_FILTERS_OFF, 'date');
    expect(next.date).toBe('message');
    next = cycleSmsInboxParseFilter(next, 'date');
    expect(next.date).toBe('received');
    next = cycleSmsInboxParseFilter(next, 'date');
    expect(next.date).toBe('off');
  });

  it('cycles Time In message → Arrived → No → Off', () => {
    let next = cycleSmsInboxParseFilter(SMS_INBOX_PARSE_FILTERS_OFF, 'time');
    expect(next.time).toBe('message');
    next = cycleSmsInboxParseFilter(next, 'time');
    expect(next.time).toBe('received');
    next = cycleSmsInboxParseFilter(next, 'time');
    expect(next.time).toBe('none');
    next = cycleSmsInboxParseFilter(next, 'time');
    expect(next.time).toBe('off');
  });

  it('cycles Amount In message → No → Off', () => {
    let next = cycleSmsInboxParseFilter(SMS_INBOX_PARSE_FILTERS_OFF, 'amount');
    expect(next.amount).toBe('present');
    next = cycleSmsInboxParseFilter(next, 'amount');
    expect(next.amount).toBe('missing');
    next = cycleSmsInboxParseFilter(next, 'amount');
    expect(next.amount).toBe('off');
  });

  it('cycles one chip without resetting the others', () => {
    const started = cycleSmsInboxParseFilter(
      SMS_INBOX_PARSE_FILTERS_OFF,
      'date',
    );
    const next = cycleSmsInboxParseFilter(started, 'amount');
    expect(next).toEqual({
      account: 'off',
      date: 'message',
      time: 'off',
      amount: 'present',
    });
  });
});

describe('parse buckets', () => {
  it('splits date by In message vs Arrived', () => {
    expect(smsInboxDateParseBucket('message')).toBe('message');
    expect(smsInboxDateParseBucket('received')).toBe('received');
  });

  it('splits time into In message, Arrived, and No', () => {
    expect(
      smsInboxTimeParseBucket({
        dateSource: 'message',
        transactionTime: '10:15',
      }),
    ).toBe('message');
    expect(
      smsInboxTimeParseBucket({
        dateSource: 'received',
        transactionTime: '09:00',
      }),
    ).toBe('received');
    expect(
      smsInboxTimeParseBucket({
        dateSource: 'message',
        transactionTime: null,
      }),
    ).toBe('none');
  });

  it('treats a missing arrival clock as No time', () => {
    expect(
      smsInboxTimeParseBucket({
        dateSource: 'received',
        transactionTime: null,
      }),
    ).toBe('none');
  });

  it('splits amount into present vs missing', () => {
    expect(smsInboxAmountParseBucket(129900)).toBe('present');
    expect(smsInboxAmountParseBucket(0)).toBe('present');
    expect(smsInboxAmountParseBucket(null)).toBe('missing');
  });
});

describe('matchesSmsInboxParseFilters', () => {
  it('lets every candidate through when all chips are off', () => {
    expect(
      matchesSmsInboxParseFilters(uniqueMessage, SMS_INBOX_PARSE_FILTERS_OFF),
    ).toBe(true);
    expect(
      matchesSmsInboxParseFilters(noneNoTime, SMS_INBOX_PARSE_FILTERS_OFF),
    ).toBe(true);
  });

  it('Account Single keeps unique matches only', () => {
    const filters: SmsInboxParseFilters = {
      ...SMS_INBOX_PARSE_FILTERS_OFF,
      account: 'unique',
    };
    expect(matchesSmsInboxParseFilters(uniqueMessage, filters)).toBe(true);
    expect(matchesSmsInboxParseFilters(multiArrived, filters)).toBe(false);
    expect(matchesSmsInboxParseFilters(noneNoTime, filters)).toBe(false);
  });

  it('stacks Date In message with Amount No', () => {
    const filters: SmsInboxParseFilters = {
      ...SMS_INBOX_PARSE_FILTERS_OFF,
      date: 'message',
      amount: 'missing',
    };
    expect(matchesSmsInboxParseFilters(uniqueNoAmount, filters)).toBe(true);
    expect(matchesSmsInboxParseFilters(uniqueMessage, filters)).toBe(false);
    expect(matchesSmsInboxParseFilters(multiArrived, filters)).toBe(false);
  });
});

describe('filterSmsInboxCandidatesByParse', () => {
  const rows = [uniqueMessage, multiArrived, noneNoTime, uniqueNoAmount];

  it('returns the full doorway list when filters are off', () => {
    expect(
      filterSmsInboxCandidatesByParse(rows, SMS_INBOX_PARSE_FILTERS_OFF),
    ).toEqual(rows);
  });

  it('keeps only Time No when that chip is on', () => {
    const filtered = filterSmsInboxCandidatesByParse(rows, {
      ...SMS_INBOX_PARSE_FILTERS_OFF,
      time: 'none',
    });
    expect(filtered.map((row) => row.fingerprint)).toEqual(['hash:3']);
  });
});
