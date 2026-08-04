import {
  advanceSyncWatermark,
  buildSmsFingerprint,
  bodyContainsKeyword,
  classifySmsType,
  extractAmountMinor,
  extractTransactionDate,
  isInCatchUpWindow,
  isPossibleDuplicate,
  matchAccounts,
  matchesAccountInboxScope,
  parseSmsMessage,
  selectFullRescanMessages,
  shouldHideByFingerprint,
} from '../index';
import {
  FIXTURE_ACCOUNTS,
  FIXTURE_KEYWORDS,
  FIXTURE_SMS,
} from '../fixtures';

describe('keyword gate', () => {
  it('expense wins when both expense and income keywords match', () => {
    expect(
      classifySmsType(FIXTURE_SMS.dualKeyword, ['debited'], ['credited']),
    ).toEqual({ kind: 'expense' });
  });

  it('returns none when no type keywords match', () => {
    expect(classifySmsType('Hello world', ['debited'], ['credited'])).toEqual({
      kind: 'none',
    });
  });

  it('does not match keywords inside other words', () => {
    expect(bodyContainsKeyword('discredited to account', 'credited')).toBe(false);
    expect(bodyContainsKeyword('Your address updated', 'dr')).toBe(false);
  });

  it('matches multi-word expense phrase made a payment', () => {
    expect(
      classifySmsType('You made a payment of INR 100', ['made a payment'], []),
    ).toEqual({ kind: 'expense' });
  });
});

describe('fingerprint', () => {
  it('uses device SMS id when present', () => {
    expect(
      buildSmsFingerprint({
        deviceSmsId: 'android-99',
        body: 'any',
        receivedAt: '2026-08-01T10:00:00.000Z',
      }),
    ).toBe('dev:android-99');
  });

  it('hashes sender + body when device id missing', () => {
    const a = buildSmsFingerprint({
      body: 'INR 100 debited',
      receivedAt: '2026-08-01T10:00:00.000Z',
      originatingAddress: '+91XXXX',
    });
    const b = buildSmsFingerprint({
      body: 'INR 100 debited',
      receivedAt: '2026-08-02T12:00:00.000Z',
      originatingAddress: '+91XXXX',
    });
    const c = buildSmsFingerprint({
      body: 'INR 200 debited',
      receivedAt: '2026-08-01T10:00:00.000Z',
      originatingAddress: '+91XXXX',
    });
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a.startsWith('hash:')).toBe(true);
  });
});

describe('amount extraction', () => {
  it('parses Indian comma amounts near currency markers', () => {
    expect(
      extractAmountMinor(FIXTURE_SMS.hdfcDebit, FIXTURE_KEYWORDS.currency),
    ).toBe(129900);
  });

  it('returns null when amount not detected', () => {
    expect(
      extractAmountMinor(
        FIXTURE_SMS.hdfcDebitNoAmount,
        FIXTURE_KEYWORDS.currency,
      ),
    ).toBeNull();
  });
});

describe('date extraction', () => {
  it('prefers date in SMS text', () => {
    const result = extractTransactionDate(
      FIXTURE_SMS.hdfcDebit,
      '2026-07-30T08:00:00.000Z',
    );
    expect(result.transactionDate).toBe('2026-07-31');
    expect(result.transactionTime).toBeNull();
    expect(result.dateSource).toBe('message');
  });

  it('falls back to receivedAt local date and time', () => {
    const receivedAt = '2026-08-01T14:30:00.000Z';
    const result = extractTransactionDate(
      'INR 100 debited. No date here.',
      receivedAt,
    );
    const received = new Date(receivedAt);
    const expectedTime = `${String(received.getHours()).padStart(2, '0')}:${String(
      received.getMinutes(),
    ).padStart(2, '0')}`;
    expect(result.transactionDate).toBe('2026-08-01');
    expect(result.transactionTime).toBe(expectedTime);
    expect(result.dateSource).toBe('received');
  });
});

describe('account match', () => {
  it('finds unique account via chips', () => {
    const match = matchAccounts(FIXTURE_SMS.hdfcDebit, FIXTURE_ACCOUNTS);
    expect(match).toEqual({ kind: 'unique', matchedAccountIds: ['acct-hdfc'] });
  });

  it('returns none when no chips hit', () => {
    const match = matchAccounts(FIXTURE_SMS.unmappedExpense, FIXTURE_ACCOUNTS);
    expect(match).toEqual({ kind: 'none', matchedAccountIds: [] });
  });
});

describe('parseSmsMessage pipeline', () => {
  const baseInput = {
    keywords: FIXTURE_KEYWORDS,
    accounts: FIXTURE_ACCOUNTS,
  };

  it('parses expense candidate with amount, date, and account', () => {
    const outcome = parseSmsMessage({
      ...baseInput,
      message: {
        body: FIXTURE_SMS.hdfcDebit,
        receivedAt: '2026-08-01T10:00:00.000Z',
        deviceSmsId: 'sms-1',
      },
    });
    expect(outcome.kind).toBe('candidate');
    if (outcome.kind !== 'candidate') return;
    expect(outcome.candidate.typeGuess).toBe('expense');
    expect(outcome.candidate.amountMinor).toBe(129900);
    expect(outcome.candidate.transactionDate).toBe('2026-07-31');
    expect(outcome.candidate.accountMatch.kind).toBe('unique');
    expect(outcome.candidate.fingerprint).toBe('dev:sms-1');
  });

  it('still returns candidate when amount missing', () => {
    const outcome = parseSmsMessage({
      ...baseInput,
      message: {
        body: FIXTURE_SMS.hdfcDebitNoAmount,
        receivedAt: '2026-08-01T10:00:00.000Z',
      },
    });
    expect(outcome.kind).toBe('candidate');
    if (outcome.kind !== 'candidate') return;
    expect(outcome.candidate.amountMinor).toBeNull();
  });

  it('skips OTP messages', () => {
    const outcome = parseSmsMessage({
      ...baseInput,
      message: {
        body: FIXTURE_SMS.otpSkip,
        receivedAt: '2026-08-01T10:00:00.000Z',
      },
    });
    expect(outcome).toEqual({
      kind: 'skip',
      reason: 'skip_keyword',
      fingerprint: expect.any(String),
    });
  });

  it('skips excluded account numbers', () => {
    const outcome = parseSmsMessage({
      ...baseInput,
      message: {
        body: FIXTURE_SMS.excludeNumber,
        receivedAt: '2026-08-01T10:00:00.000Z',
      },
    });
    expect(outcome.kind).toBe('skip');
    if (outcome.kind !== 'skip') return;
    expect(outcome.reason).toBe('exclude_account_number');
  });

  it('skips cancelled and added fingerprints', () => {
    const msg = {
      body: FIXTURE_SMS.hdfcDebit,
      receivedAt: '2026-08-01T10:00:00.000Z',
      deviceSmsId: 'fp-test',
    };
    const cancelled = parseSmsMessage({
      ...baseInput,
      message: msg,
      fingerprintStates: { 'dev:fp-test': 'cancelled' },
    });
    expect(cancelled.kind).toBe('skip');
    if (cancelled.kind !== 'skip') return;
    expect(cancelled.reason).toBe('fingerprint_cancelled');

    const added = parseSmsMessage({
      ...baseInput,
      message: msg,
      fingerprintStates: { 'dev:fp-test': 'added' },
    });
    expect(added.kind).toBe('skip');
    if (added.kind !== 'skip') return;
    expect(added.reason).toBe('fingerprint_added');
  });

  it('skips inbox dev id when only hash alias is cancelled (live enrich race)', () => {
    const msg = {
      body: FIXTURE_SMS.hdfcDebit,
      receivedAt: '2026-08-01T10:00:00.000Z',
      deviceSmsId: 'fp-test',
      originatingAddress: '+91999',
    };
    const hashOnly = {
      body: msg.body,
      receivedAt: msg.receivedAt,
      originatingAddress: msg.originatingAddress,
    };
    const hashFp = buildSmsFingerprint(hashOnly);
    const outcome = parseSmsMessage({
      ...baseInput,
      message: msg,
      fingerprintStates: { [hashFp]: 'cancelled' },
    });
    expect(outcome.kind).toBe('skip');
    if (outcome.kind !== 'skip') return;
    expect(outcome.reason).toBe('fingerprint_cancelled');
    expect(outcome.fingerprint).toBe('dev:fp-test');
  });

  it('flags possible duplicate with date + amount + account', () => {
    const outcome = parseSmsMessage({
      ...baseInput,
      message: {
        body: FIXTURE_SMS.hdfcDebit,
        receivedAt: '2026-08-01T10:00:00.000Z',
      },
      ledgerDuplicates: [
        {
          transactionDate: '2026-07-31',
          amountMinor: 129900,
          type: 'expense',
          accountId: 'acct-hdfc',
          accountIds: ['acct-hdfc'],
        },
      ],
    });
    expect(outcome.kind).toBe('candidate');
    if (outcome.kind !== 'candidate') return;
    expect(outcome.candidate.possibleDuplicate).toBe(true);
  });

  it('does not flag duplicate when account unknown', () => {
    const outcome = parseSmsMessage({
      ...baseInput,
      message: {
        body: FIXTURE_SMS.unmappedExpense,
        receivedAt: '2026-08-01T10:00:00.000Z',
      },
      ledgerDuplicates: [
        {
          transactionDate: '2026-07-30',
          amountMinor: 45000,
          type: 'expense',
          accountId: 'acct-other',
          accountIds: ['acct-other'],
        },
      ],
    });
    expect(outcome.kind).toBe('candidate');
    if (outcome.kind !== 'candidate') return;
    expect(outcome.candidate.possibleDuplicate).toBe(false);
  });
});

describe('inbox scope §6.6', () => {
  it('account with chips shows only matching SMS', () => {
    const match = { kind: 'unique' as const, matchedAccountIds: ['acct-hdfc'] };
    expect(matchesAccountInboxScope(match, 'acct-hdfc', 3)).toBe(true);
    expect(matchesAccountInboxScope(match, 'acct-sbi', 2)).toBe(false);
  });

  it('account with zero chips shows unmapped only', () => {
    const mapped = { kind: 'unique' as const, matchedAccountIds: ['acct-hdfc'] };
    const unmapped = { kind: 'none' as const, matchedAccountIds: [] as string[] };
    expect(matchesAccountInboxScope(mapped, 'acct-cash', 0)).toBe(false);
    expect(matchesAccountInboxScope(unmapped, 'acct-cash', 0)).toBe(true);
  });
});

describe('sync window helpers', () => {
  it('catch-up includes overlap window', () => {
    const lastSync = '2026-08-01T10:00:00.000Z';
    expect(isInCatchUpWindow('2026-08-01T09:50:00.000Z', lastSync)).toBe(true);
    expect(isInCatchUpWindow('2026-08-01T09:44:00.000Z', lastSync)).toBe(false);
    expect(isInCatchUpWindow('2026-08-01T11:00:00.000Z', null)).toBe(true);
  });

  it('full rescan selects newest 100 within 90 days', () => {
    const now = new Date('2026-08-01T12:00:00.000Z');
    const messages = Array.from({ length: 120 }, (_, i) => ({
      id: i,
      receivedAt: new Date(
        now.getTime() - i * 60 * 60 * 1000,
      ).toISOString(),
    }));
    const selected = selectFullRescanMessages(messages, now);
    expect(selected).toHaveLength(100);
    expect(selected[0].id).toBe(0);
    expect(selected[99].id).toBe(99);
  });

  it('hides cancelled and added fingerprints', () => {
    expect(
      shouldHideByFingerprint('fp-1', { 'fp-1': 'cancelled' }),
    ).toBe(true);
    expect(shouldHideByFingerprint('fp-2', { 'fp-2': 'added' })).toBe(true);
    expect(shouldHideByFingerprint('fp-3', {})).toBe(false);
  });

  it('advances watermark to max current and receivedAt', () => {
    expect(
      advanceSyncWatermark('2026-08-01T10:00:00.000Z', '2026-08-01T11:00:00.000Z'),
    ).toBe('2026-08-01T11:00:00.000Z');
    expect(
      advanceSyncWatermark('2026-08-01T12:00:00.000Z', '2026-08-01T11:00:00.000Z'),
    ).toBe('2026-08-01T12:00:00.000Z');
    expect(advanceSyncWatermark(null, '2026-08-01T10:00:00.000Z')).toBe(
      '2026-08-01T10:00:00.000Z',
    );
  });
});

describe('duplicate helper', () => {
  it('uses inbox account when opened from account doorway', () => {
    expect(
      isPossibleDuplicate(
        {
          transactionDate: '2026-07-31',
          amountMinor: 129900,
          typeGuess: 'expense',
          accountMatch: { kind: 'none', matchedAccountIds: [] },
          inboxAccountId: 'acct-hdfc',
        },
        [
          {
            transactionDate: '2026-07-31',
            amountMinor: 129900,
            type: 'expense',
            accountId: 'acct-hdfc',
            accountIds: ['acct-hdfc'],
          },
        ],
        [],
      ),
    ).toBe(true);
  });

  it('matches income on inflow account when unique chip is that account', () => {
    expect(
      isPossibleDuplicate(
        {
          transactionDate: '2026-07-31',
          amountMinor: 500000,
          typeGuess: 'income',
          accountMatch: {
            kind: 'unique',
            matchedAccountIds: ['acct-hdfc'],
          },
        },
        [
          {
            transactionDate: '2026-07-31',
            amountMinor: 500000,
            type: 'income',
            // Primary id historically outflow-first; income only has inflow.
            accountId: 'acct-hdfc',
            accountIds: ['acct-hdfc'],
          },
        ],
        [],
      ),
    ).toBe(true);
  });

  it('matches transfer when candidate account is the inflow leg', () => {
    expect(
      isPossibleDuplicate(
        {
          transactionDate: '2026-07-31',
          amountMinor: 10000,
          typeGuess: 'expense',
          accountMatch: {
            kind: 'unique',
            matchedAccountIds: ['acct-cash'],
          },
        },
        [
          {
            transactionDate: '2026-07-31',
            amountMinor: 10000,
            type: 'transfer',
            accountId: 'acct-hdfc',
            accountIds: ['acct-hdfc', 'acct-cash'],
          },
        ],
        [],
      ),
    ).toBe(true);
  });

  it('does not flag when unique account differs from ledger accounts', () => {
    expect(
      isPossibleDuplicate(
        {
          transactionDate: '2026-07-31',
          amountMinor: 129900,
          typeGuess: 'expense',
          accountMatch: {
            kind: 'unique',
            matchedAccountIds: ['acct-hdfc'],
          },
        },
        [
          {
            transactionDate: '2026-07-31',
            amountMinor: 129900,
            type: 'expense',
            accountId: 'acct-other',
            accountIds: ['acct-other'],
          },
        ],
        [],
      ),
    ).toBe(false);
  });
});
