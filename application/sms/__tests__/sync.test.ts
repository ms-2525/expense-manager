import {
  buildSmsHashFingerprint,
} from '@/domain/sms';
import { DEFAULT_SMS_KEYWORDS } from '@/storage/local/smsKeywordDefaults';
import type { CapturedSmsMessage } from '@/capture/smsTypes';
import { createSmsTestDb } from '@/storage/local/__tests__/smsTestDb';
import {
  ensureSmsHelperStore,
  updateSmsHelperFeatureToggles,
  upsertSmsFingerprintCancelled,
} from '@/storage/local/smsHelper';
import { parseCapturedMessages } from '../candidatePipeline';
import { processLiveSms } from '../sync';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `sms-id-${n}`;
    }),
  };
});

jest.mock('@/capture/android/enrichLiveSms', () => ({
  enrichLiveSmsFromInbox: jest.fn(),
}));

jest.mock('../parseContext', () => ({
  loadSmsParseContext: jest.fn(),
}));

const { enrichLiveSmsFromInbox } = jest.requireMock(
  '@/capture/android/enrichLiveSms',
) as { enrichLiveSmsFromInbox: jest.Mock };

const { loadSmsParseContext } = jest.requireMock('../parseContext') as {
  loadSmsParseContext: jest.Mock;
};

const USER_ID = 'user-sms-test';

const liveBody =
  'INR 1,250.00 debited from A/c XX1234 on 03-08-26. Avl Bal INR 10,000.00';

function liveMessage(): CapturedSmsMessage {
  return {
    body: liveBody,
    receivedAt: '2026-08-03T13:00:00.000Z',
    originatingAddress: '+919876543210',
  };
}

function inboxMessage(): CapturedSmsMessage {
  return {
    body: liveBody,
    receivedAt: '2026-08-03T13:00:00.000Z',
    originatingAddress: '+919876543210',
    deviceSmsId: '42',
  };
}

function emptyParseContext(
  fingerprintStates: Record<string, 'cancelled' | 'added'> = {},
) {
  return {
    keywords: DEFAULT_SMS_KEYWORDS,
    accounts: [],
    fingerprintStates,
    accountKeywordCounts: {},
    ledgerDuplicates: [],
  };
}

describe('processLiveSms fingerprint identity', () => {
  beforeEach(() => {
    enrichLiveSmsFromInbox.mockReset();
    loadSmsParseContext.mockReset();
  });

  it('skips live candidate when enrich succeeds but hash alias is cancelled', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    const raw = liveMessage();
    const hashFp = buildSmsHashFingerprint({
      body: raw.body,
      receivedAt: raw.receivedAt,
      originatingAddress: raw.originatingAddress,
    });

    enrichLiveSmsFromInbox.mockResolvedValue(inboxMessage());
    loadSmsParseContext.mockResolvedValue(
      emptyParseContext({ [hashFp]: 'cancelled' }),
    );

    const { candidate } = await processLiveSms(db, USER_ID, raw);
    expect(candidate).toBeNull();
  });

  it('keeps hash cancelled state when enrich fails and rescan still hides via alias', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    const raw = liveMessage();
    const hashFp = buildSmsHashFingerprint({
      body: raw.body,
      receivedAt: raw.receivedAt,
      originatingAddress: raw.originatingAddress,
    });
    await upsertSmsFingerprintCancelled(db, USER_ID, hashFp);

    enrichLiveSmsFromInbox.mockResolvedValue(raw);
    loadSmsParseContext.mockResolvedValue(
      emptyParseContext({ [hashFp]: 'cancelled' }),
    );

    const { candidate } = await processLiveSms(db, USER_ID, raw);
    expect(candidate).toBeNull();

    const rescanned = parseCapturedMessages(
      [inboxMessage()],
      emptyParseContext({ [hashFp]: 'cancelled' }),
    );
    expect(rescanned).toHaveLength(0);
  });

  it('does not create an inbox candidate when parsing is off', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    await updateSmsHelperFeatureToggles(db, USER_ID, {
      parsingEnabled: false,
      liveNotificationsEnabled: true,
    });

    enrichLiveSmsFromInbox.mockResolvedValue(inboxMessage());
    loadSmsParseContext.mockResolvedValue(emptyParseContext());

    const { candidate } = await processLiveSms(db, USER_ID, liveMessage());
    expect(candidate).toBeNull();
    expect(enrichLiveSmsFromInbox).not.toHaveBeenCalled();
  });

  it('keeps inbox parsing on when live notifications are off', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    await updateSmsHelperFeatureToggles(db, USER_ID, {
      parsingEnabled: true,
      liveNotificationsEnabled: false,
    });

    enrichLiveSmsFromInbox.mockResolvedValue(inboxMessage());
    loadSmsParseContext.mockResolvedValue(emptyParseContext());

    const result = await processLiveSms(db, USER_ID, liveMessage());
    expect(result.candidate).toMatchObject({ amountMinor: 125000, typeGuess: 'expense' });
    expect(result).not.toHaveProperty('shouldNotify');
  });
});
