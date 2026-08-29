import { DEFAULT_SMS_KEYWORDS } from '../smsKeywordDefaults';
import { createSmsTestDb } from './smsTestDb';
import {
  addSmsAccountKeyword,
  clearCancelledSmsFingerprints,
  clearSmsFingerprintAdded,
  clearSmsFingerprintsForTransaction,
  ensureSmsHelperStore,
  getSmsFingerprint,
  getSmsHelperSettings,
  getSmsSyncState,
  listSmsAccountKeywords,
  listSmsFingerprints,
  migrateSmsFingerprintState,
  removeSmsAccountKeyword,
  updateSmsHelperSettings,
  updateSmsHelperFeatureToggles,
  updateSmsSyncWatermark,
  upsertSmsFingerprintAdded,
  upsertSmsFingerprintAddedInWrite,
  upsertSmsFingerprintCancelled,
} from '../smsHelper';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `sms-id-${n}`;
    }),
  };
});

const USER_ID = 'user-sms-test';
const ACCOUNT_ID = 'acct-hdfc';

describe('smsHelper store (S01)', () => {
  it('seeds sync watermark null and default keyword groups', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const sync = await getSmsSyncState(db, USER_ID);
    expect(sync).not.toBeNull();
    expect(sync!.lastSmsSyncAt).toBeNull();

    const settings = await getSmsHelperSettings(db, USER_ID);
    expect(settings).not.toBeNull();
    expect(settings!.expense).toEqual(DEFAULT_SMS_KEYWORDS.expense);
    expect(settings!.income).toEqual(DEFAULT_SMS_KEYWORDS.income);
    expect(settings!.skip).toEqual(DEFAULT_SMS_KEYWORDS.skip);
    expect(settings!.currency).toEqual(DEFAULT_SMS_KEYWORDS.currency);
    expect(settings!.excludeAccountNumbers).toEqual([]);
    expect(settings!.parsingEnabled).toBe(false);
    expect(settings!.liveNotificationsEnabled).toBe(false);
  });

  it('updates sync watermark', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const stamp = '2026-08-01T10:00:00.000Z';
    await updateSmsSyncWatermark(db, USER_ID, stamp);

    const sync = await getSmsSyncState(db, USER_ID);
    expect(sync!.lastSmsSyncAt).toBe(stamp);
  });

  it('reads and updates global keyword settings', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const updated = await updateSmsHelperSettings(db, USER_ID, {
      ...DEFAULT_SMS_KEYWORDS,
      expense: ['debited', 'custom-expense'],
    });
    expect(updated.expense).toEqual(['debited', 'custom-expense']);

    const loaded = await getSmsHelperSettings(db, USER_ID);
    expect(loaded!.expense).toEqual(['debited', 'custom-expense']);
  });

  it('manages per-account keyword chips', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const kw1 = await addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'HDFC');
    const kw2 = await addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'XX4821');

    const forAccount = await listSmsAccountKeywords(db, USER_ID, ACCOUNT_ID);
    expect(forAccount).toHaveLength(2);
    expect(forAccount.map((k) => k.keyword)).toEqual(['HDFC', 'XX4821']);

    await removeSmsAccountKeyword(db, USER_ID, kw1.id);
    const remaining = await listSmsAccountKeywords(db, USER_ID, ACCOUNT_ID);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(kw2.id);
  });

  it('rejects duplicate account keywords (case-insensitive)', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    await addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'HDFC');

    await expect(
      addSmsAccountKeyword(db, USER_ID, ACCOUNT_ID, 'hdfc'),
    ).rejects.toThrow();
  });

  it('upserts cancelled and added fingerprint states', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const fp = 'device-sms-12345';
    const cancelled = await upsertSmsFingerprintCancelled(db, USER_ID, fp);
    expect(cancelled.state).toBe('cancelled');
    expect(cancelled.transactionId).toBeNull();

    const loaded = await getSmsFingerprint(db, USER_ID, fp);
    expect(loaded!.state).toBe('cancelled');

    const txnId = 'txn-abc';
    const added = await upsertSmsFingerprintAdded(db, USER_ID, fp, txnId);
    expect(added.state).toBe('added');
    expect(added.transactionId).toBe(txnId);
  });

  it('marks added in-write without taking the queue again', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    const row = await upsertSmsFingerprintAddedInWrite(
      db,
      USER_ID,
      'fp-in-write',
      'txn-in',
    );
    expect(row.state).toBe('added');
    expect(row.transactionId).toBe('txn-in');
    const loaded = await getSmsFingerprint(db, USER_ID, 'fp-in-write');
    expect(loaded?.transactionId).toBe('txn-in');
  });

  it('clears added fingerprint on detach', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const fp = 'fp-detach';
    await upsertSmsFingerprintAdded(db, USER_ID, fp, 'txn-1');
    await clearSmsFingerprintAdded(db, USER_ID, fp);

    const row = await getSmsFingerprint(db, USER_ID, fp);
    expect(row).toBeNull();
  });

  it('clears added fingerprint by transaction id (hard delete)', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    await upsertSmsFingerprintAdded(db, USER_ID, 'fp-keep', 'txn-other');
    await upsertSmsFingerprintAdded(db, USER_ID, 'fp-del', 'txn-gone');
    await clearSmsFingerprintsForTransaction(db, USER_ID, 'txn-gone');

    expect(await getSmsFingerprint(db, USER_ID, 'fp-del')).toBeNull();
    expect(await getSmsFingerprint(db, USER_ID, 'fp-keep')).not.toBeNull();
  });

  it('clears only cancelled fingerprints for full rescan', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    await upsertSmsFingerprintCancelled(db, USER_ID, 'fp-cancel-1');
    await upsertSmsFingerprintCancelled(db, USER_ID, 'fp-cancel-2');
    await upsertSmsFingerprintAdded(db, USER_ID, 'fp-added', 'txn-keep');

    const cleared = await clearCancelledSmsFingerprints(db, USER_ID);
    expect(cleared).toBe(2);

    const remaining = await listSmsFingerprints(db, USER_ID);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].fingerprint).toBe('fp-added');
    expect(remaining[0].state).toBe('added');
  });

  it('migrates fingerprint state from hash alias to dev id', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    await upsertSmsFingerprintCancelled(db, USER_ID, 'hash:abc');
    await migrateSmsFingerprintState(db, USER_ID, 'hash:abc', 'dev:42');

    expect(await getSmsFingerprint(db, USER_ID, 'hash:abc')).toBeNull();
    const dev = await getSmsFingerprint(db, USER_ID, 'dev:42');
    expect(dev?.state).toBe('cancelled');

    await upsertSmsFingerprintAdded(db, USER_ID, 'hash:other', 'txn-1');
    await upsertSmsFingerprintAdded(db, USER_ID, 'dev:99', 'txn-2');
    await migrateSmsFingerprintState(db, USER_ID, 'hash:other', 'dev:99');

    expect(await getSmsFingerprint(db, USER_ID, 'hash:other')).toBeNull();
    const kept = await getSmsFingerprint(db, USER_ID, 'dev:99');
    expect(kept?.transactionId).toBe('txn-2');

    // added on hash must not be dropped when dev is only cancelled
    await upsertSmsFingerprintCancelled(db, USER_ID, 'dev:7');
    await upsertSmsFingerprintAdded(db, USER_ID, 'hash:live', 'txn-live');
    await migrateSmsFingerprintState(db, USER_ID, 'hash:live', 'dev:7');
    expect(await getSmsFingerprint(db, USER_ID, 'hash:live')).toBeNull();
    const merged = await getSmsFingerprint(db, USER_ID, 'dev:7');
    expect(merged?.state).toBe('added');
    expect(merged?.transactionId).toBe('txn-live');
  });

  it('persists feature toggles with defaults off', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);

    const seeded = await getSmsHelperSettings(db, USER_ID);
    expect(seeded!.parsingEnabled).toBe(false);
    expect(seeded!.liveNotificationsEnabled).toBe(false);

    const updated = await updateSmsHelperFeatureToggles(db, USER_ID, {
      parsingEnabled: true,
      liveNotificationsEnabled: true,
    });
    expect(updated.parsingEnabled).toBe(true);
    expect(updated.liveNotificationsEnabled).toBe(true);

    const loaded = await getSmsHelperSettings(db, USER_ID);
    expect(loaded!.parsingEnabled).toBe(true);
    expect(loaded!.liveNotificationsEnabled).toBe(true);
  });

  it('ensureSmsHelperStore is idempotent', async () => {
    const db = createSmsTestDb();
    await ensureSmsHelperStore(db, USER_ID);
    await updateSmsHelperSettings(db, USER_ID, {
      ...DEFAULT_SMS_KEYWORDS,
      skip: ['only-custom'],
    });

    await ensureSmsHelperStore(db, USER_ID);
    const settings = await getSmsHelperSettings(db, USER_ID);
    expect(settings!.skip).toEqual(['only-custom']);
  });
});
