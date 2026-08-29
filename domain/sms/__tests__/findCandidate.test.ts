import {
  buildSmsHashFingerprint,
  findSmsCandidate,
  parseSmsMessage,
} from '../index';
import { FIXTURE_ACCOUNTS, FIXTURE_KEYWORDS, FIXTURE_SMS } from '../fixtures';
import type { SmsCandidate } from '../types';

function stubCandidate(overrides: Partial<SmsCandidate> = {}): SmsCandidate {
  return {
    fingerprint: 'dev:42',
    hashAlias: 'hash:deadbeef',
    typeGuess: 'expense',
    amountMinor: 100,
    transactionDate: '2026-08-01',
    transactionTime: null,
    dateSource: 'received',
    accountMatch: { kind: 'none', matchedAccountIds: [] },
    body: 'INR 100 debited',
    receivedAt: '2026-08-01T10:00:00.000Z',
    possibleDuplicate: false,
    ...overrides,
  };
}

describe('findSmsCandidate', () => {
  it('finds the inbox card by exact fingerprint', () => {
    const inbox = stubCandidate();
    expect(findSmsCandidate([inbox], 'dev:42')?.fingerprint).toBe('dev:42');
  });

  it('finds the inbox card when the tray still has the pre-enrich hash id', () => {
    const inbox = stubCandidate();
    expect(findSmsCandidate([inbox], 'hash:deadbeef')?.fingerprint).toBe(
      'dev:42',
    );
  });

  it('finds the inbox card by SMS body when sender format differed', () => {
    const inbox = stubCandidate({ hashAlias: 'hash:from-inbox' });
    expect(
      findSmsCandidate([inbox], 'hash:from-live', {
        body: 'INR 100 debited',
      })?.fingerprint,
    ).toBe('dev:42');
  });

  it('does not guess when two inbox cards share the same body', () => {
    const first = stubCandidate({ fingerprint: 'dev:1' });
    const second = stubCandidate({
      fingerprint: 'dev:2',
      hashAlias: 'hash:other',
      receivedAt: '2026-08-01T11:00:00.000Z',
    });
    expect(
      findSmsCandidate([first, second], 'hash:from-live', {
        body: 'INR 100 debited',
      }),
    ).toBeUndefined();
  });

  it('returns undefined when that SMS is not in the list', () => {
    expect(findSmsCandidate([stubCandidate()], 'dev:99')).toBeUndefined();
  });
});

describe('parseSmsMessage hash alias', () => {
  it('stores the live hash id on a device-id candidate', () => {
    const message = {
      body: FIXTURE_SMS.hdfcDebit,
      receivedAt: '2026-08-01T10:00:00.000Z',
      deviceSmsId: 'sms-1',
      originatingAddress: '+91999',
    };
    const outcome = parseSmsMessage({
      keywords: FIXTURE_KEYWORDS,
      accounts: FIXTURE_ACCOUNTS,
      message,
    });
    expect(outcome.kind).toBe('candidate');
    if (outcome.kind !== 'candidate') return;
    expect(outcome.candidate.fingerprint).toBe('dev:sms-1');
    expect(outcome.candidate.hashAlias).toBe(buildSmsHashFingerprint(message));
    expect(
      findSmsCandidate([outcome.candidate], buildSmsHashFingerprint(message))
        ?.fingerprint,
    ).toBe('dev:sms-1');
  });
});
