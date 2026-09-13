/**
 * Ticket 07 — account/tracker file purge, wipe prefs, SMS writes through the queue.
 */

import { getAccountDeleteImpact } from '../accounts';
import { listAttachmentStorageKeysForAccountTransactions } from '../attachments';
import { detachSmsFromTransaction } from '../transactionCrud';
import { runDbWrite } from '../dbWrite';
import { wipeAllLocalUserData } from '../wipeLocalData';
import type { AppDatabase } from '../dbWrite';

function firstArg(fn: jest.Mock): unknown {
  const call = fn.mock.calls[0] as unknown[] | undefined;
  return call?.[0];
}

function callArgs(fn: jest.Mock): unknown[] {
  return (fn.mock.calls[0] as unknown[] | undefined) ?? [];
}

jest.mock('../dbWrite', () => {
  const actual = jest.requireActual('../dbWrite') as typeof import('../dbWrite');
  return {
    ...actual,
    runDbWrite: jest.fn((task: () => Promise<unknown>) => task()),
    withDbTransaction: jest.fn(
      async (_db: unknown, task: () => Promise<void>) => task(),
    ),
  };
});

jest.mock('../accountTypes', () => ({
  ensureSystemAccountTypes: jest.fn(async () => undefined),
}));
jest.mock('../ensureMasters', () => ({
  ensureStarterMasters: jest.fn(async () => undefined),
}));
jest.mock('../smsHelper', () => ({
  ensureSmsHelperStore: jest.fn(async () => undefined),
  clearSmsFingerprintAdded: jest.fn(async () => undefined),
}));
jest.mock('../paintInvalidation', () => ({
  clearAllPaints: jest.fn(),
}));
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: '/tmp/',
  deleteAsync: jest.fn(async () => undefined),
  getInfoAsync: jest.fn(async () => ({ exists: false, isDirectory: false })),
  readDirectoryAsync: jest.fn(async () => []),
}));

describe('listAttachmentStorageKeysForAccountTransactions', () => {
  it('lists receipt keys for transactions that touch the account', async () => {
    const getAllAsync = jest.fn(async () => [
      { storage_key: 'attachments/txn-a' },
      { storage_key: 'attachments/txn-b' },
    ]);
    const db = { getAllAsync } as unknown as AppDatabase;
    const keys = await listAttachmentStorageKeysForAccountTransactions(
      db,
      'user-1',
      'acc-1',
    );
    expect(keys).toEqual(['attachments/txn-a', 'attachments/txn-b']);
    const sql = String(firstArg(getAllAsync));
    expect(sql).toMatch(/transaction_attachments/);
    expect(sql).toMatch(/outflow_account_id/);
    expect(sql).toMatch(/inflow_account_id/);
    expect(callArgs(getAllAsync).slice(1)).toEqual([
      'user-1',
      'acc-1',
      'acc-1',
    ]);
  });
});

describe('getAccountDeleteImpact', () => {
  it('counts only this user\'s transactions', async () => {
    const getFirstAsync = jest.fn(async () => ({ total: 3, transfers: 1 }));
    const db = { getFirstAsync } as unknown as AppDatabase;
    const impact = await getAccountDeleteImpact(db, 'user-1', 'acc-1');
    expect(impact).toEqual({ transactionCount: 3, transferCount: 1 });
    const sql = String(firstArg(getFirstAsync));
    expect(sql).toMatch(/user_id/);
    expect(callArgs(getFirstAsync).slice(1)).toEqual([
      'user-1',
      'acc-1',
      'acc-1',
    ]);
  });
});

describe('wipeAllLocalUserData', () => {
  it('resets group-by-type and card-reminder prefs and does not delete a table twice', async () => {
    const sqls: string[] = [];
    const db = {
      execAsync: jest.fn(async () => undefined),
      runAsync: jest.fn(async (sql: string) => {
        sqls.push(sql);
        return { changes: 1 };
      }),
    } as unknown as AppDatabase;

    await wipeAllLocalUserData(db, 'user-1');

    const profileSql = sqls.find((s) => s.includes('UPDATE user_profile'));
    expect(profileSql).toMatch(/group_accounts_by_type = 0/);
    expect(profileSql).toMatch(/card_payment_reminder_enabled = 0/);
    expect(profileSql).toMatch(/card_payment_reminder_time = '09:00'/);

    const deletedTables = sqls
      .map((s) => s.match(/DELETE FROM (\w+)/)?.[1])
      .filter((name): name is string => Boolean(name));
    expect(deletedTables.filter((t) => t === 'sms_mappings')).toHaveLength(1);
    expect(deletedTables.filter((t) => t === 'payee_aliases')).toHaveLength(1);
  });
});

describe('detachSmsFromTransaction', () => {
  it('runs the detach write through runDbWrite', async () => {
    const runAsync = jest.fn(async () => ({ changes: 1 }));
    const db = { runAsync } as unknown as AppDatabase;
    await detachSmsFromTransaction(db, 'user-1', 'txn-1', 'fp-1');
    expect(runDbWrite).toHaveBeenCalled();
    const sql = String(firstArg(runAsync));
    expect(sql).toMatch(/status = 'manual'/);
    expect(sql).toMatch(/sms_body = NULL/);
  });
});
