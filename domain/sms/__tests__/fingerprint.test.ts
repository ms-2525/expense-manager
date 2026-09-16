import {
  buildSmsFingerprint,
  buildSmsHashFingerprint,
  djb2Hex,
  fingerprintStateForMessage,
  mergeMigratedFingerprintState,
  smsFingerprintHashAlias,
  smsLiveTrayBodyHash,
} from '../fingerprint';

const baseMessage = {
  body: 'INR 1,250.00 debited from A/c XX1234',
  receivedAt: '2026-08-03T13:00:00.000Z',
  originatingAddress: '+919876543210',
};

describe('buildSmsFingerprint', () => {
  it('uses dev prefix when deviceSmsId is present', () => {
    expect(
      buildSmsFingerprint({ ...baseMessage, deviceSmsId: '42' }),
    ).toBe('dev:42');
  });

  it('falls back to hash of address|body when device id missing', () => {
    const fp = buildSmsFingerprint(baseMessage);
    expect(fp).toBe(buildSmsHashFingerprint(baseMessage));
    expect(fp.startsWith('hash:')).toBe(true);
  });
});

describe('djb2Hex', () => {
  it('is stable and 8 hex chars', () => {
    expect(djb2Hex('INR 100 debited')).toMatch(/^[0-9a-f]{8}$/);
    expect(djb2Hex('INR 100 debited')).toBe(djb2Hex('INR 100 debited'));
    expect(djb2Hex('INR 100 debited')).not.toBe(djb2Hex('INR 200 debited'));
  });
});

describe('smsLiveTrayBodyHash', () => {
  it('trims the SMS body', () => {
    expect(smsLiveTrayBodyHash('  hello  ')).toBe(djb2Hex('hello'));
  });
});

describe('buildSmsHashFingerprint', () => {
  it('is stable for same address and body regardless of receivedAt', () => {
    const a = buildSmsHashFingerprint(baseMessage);
    const b = buildSmsHashFingerprint({
      ...baseMessage,
      receivedAt: '2026-08-04T00:00:00.000Z',
    });
    expect(a).toBe(b);
  });

  it('differs when body or address changes', () => {
    const base = buildSmsHashFingerprint(baseMessage);
    const otherBody = buildSmsHashFingerprint({
      ...baseMessage,
      body: 'Different SMS',
    });
    const otherAddress = buildSmsHashFingerprint({
      ...baseMessage,
      originatingAddress: '+911111111111',
    });
    expect(otherBody).not.toBe(base);
    expect(otherAddress).not.toBe(base);
  });
});

describe('smsFingerprintHashAlias', () => {
  it('returns hash fingerprint when device id is present', () => {
    const withDev = { ...baseMessage, deviceSmsId: '99' };
    expect(smsFingerprintHashAlias(withDev)).toBe(
      buildSmsHashFingerprint(withDev),
    );
    expect(smsFingerprintHashAlias(withDev)).not.toBe(
      buildSmsFingerprint(withDev),
    );
  });

  it('returns null when device id is missing', () => {
    expect(smsFingerprintHashAlias(baseMessage)).toBeNull();
  });
});

describe('fingerprintStateForMessage', () => {
  const inboxMessage = { ...baseMessage, deviceSmsId: '42' };
  const hashFp = buildSmsHashFingerprint(inboxMessage);
  const devFp = buildSmsFingerprint(inboxMessage);

  it('reads state on primary dev fingerprint', () => {
    expect(
      fingerprintStateForMessage(inboxMessage, { [devFp]: 'cancelled' }),
    ).toBe('cancelled');
  });

  it('falls back to hash alias when dev key missing', () => {
    expect(
      fingerprintStateForMessage(inboxMessage, { [hashFp]: 'cancelled' }),
    ).toBe('cancelled');
  });

  it('prefers dev state when both alias keys exist', () => {
    expect(
      fingerprintStateForMessage(inboxMessage, {
        [devFp]: 'added',
        [hashFp]: 'cancelled',
      }),
    ).toBe('added');
  });

  it('returns undefined when no state exists', () => {
    expect(fingerprintStateForMessage(inboxMessage, {})).toBeUndefined();
  });

  it('hash-only message does not consult dev alias', () => {
    expect(
      fingerprintStateForMessage(baseMessage, { [devFp]: 'cancelled' }),
    ).toBeUndefined();
  });
});

describe('mergeMigratedFingerprintState', () => {
  it('copies from when destination is empty', () => {
    expect(
      mergeMigratedFingerprintState(
        { state: 'cancelled', transactionId: null },
        null,
      ),
    ).toEqual({ state: 'cancelled', transactionId: null });
  });

  it('prefers added over cancelled and keeps destination txn id', () => {
    expect(
      mergeMigratedFingerprintState(
        { state: 'added', transactionId: 'txn-from' },
        { state: 'cancelled', transactionId: null },
      ),
    ).toEqual({ state: 'added', transactionId: 'txn-from' });

    expect(
      mergeMigratedFingerprintState(
        { state: 'cancelled', transactionId: null },
        { state: 'added', transactionId: 'txn-to' },
      ),
    ).toEqual({ state: 'added', transactionId: 'txn-to' });
  });

  it('when both added, prefers destination transaction id', () => {
    expect(
      mergeMigratedFingerprintState(
        { state: 'added', transactionId: 'txn-from' },
        { state: 'added', transactionId: 'txn-to' },
      ),
    ).toEqual({ state: 'added', transactionId: 'txn-to' });
  });
});
