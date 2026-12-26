/**
 * Restore round-trip on an in-memory table store that actually
 * BEGIN / COMMIT / ROLLBACK. Jest does not run native SQLite FKs
 * (AI_LEDGER); this stand-in is the safety belt for rollback.
 */

import { SCHEMA_VERSION, type AppDatabase } from '@/storage/local';
import { runDbWrite, withDbTransaction } from '@/storage/local/dbWrite';

import { commitRestore } from '../commitRestore';
import { RESTORE_ORPHAN_MESSAGE } from '../restoreIntegrity';
import type { FullBackupFileV1 } from '../types';

jest.mock('@/storage/mode/dataMode', () => ({
  setDataMode: jest.fn(async () => undefined),
}));

jest.mock('@/storage/local', () => {
  const actual = jest.requireActual('@/storage/local/schema') as {
    SCHEMA_VERSION: number;
  };
  const dbWrite = jest.requireActual('@/storage/local/dbWrite') as {
    runDbWrite: typeof runDbWrite;
    withDbTransaction: typeof withDbTransaction;
  };
  return {
    SCHEMA_VERSION: actual.SCHEMA_VERSION,
    runDbWrite: dbWrite.runDbWrite,
    withDbTransaction: dbWrite.withDbTransaction,
    clearAllPaints: jest.fn(),
  };
});

type Row = Record<string, unknown>;

function cloneStore(store: Record<string, Row[]>): Record<string, Row[]> {
  return Object.fromEntries(
    Object.entries(store).map(([k, v]) => [k, v.map((r) => ({ ...r }))]),
  );
}

function createTxnStore(seed: Record<string, Row[]>) {
  const store: Record<string, Row[]> = cloneStore(seed);
  let snapshot: Record<string, Row[]> | null = null;
  let inTxn = false;
  let failFkCheck = false;
  let failForeignKeysOn = false;
  let profileUpdateChanges = 1;

  const db = {
    isInTransactionSync: () => inTxn,
    execAsync: jest.fn(async (sql: string) => {
      if (sql === 'PRAGMA foreign_keys = ON' && failForeignKeysOn) {
        throw new Error('pragma on failed');
      }
      if (sql === 'BEGIN IMMEDIATE') {
        snapshot = cloneStore(store);
        inTxn = true;
      }
      if (sql === 'COMMIT') {
        snapshot = null;
        inTxn = false;
      }
      if (sql === 'ROLLBACK') {
        if (snapshot) {
          for (const key of Object.keys(store)) delete store[key];
          Object.assign(store, snapshot);
        }
        snapshot = null;
        inTxn = false;
      }
    }),
    getFirstAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      const m = sql.match(/FROM\s+(\w+)/i);
      if (!m) return null;
      const rows = store[m[1]!] ?? [];
      if (sql.includes('WHERE id = ?')) {
        return rows.find((r) => r.id === params[0]) ?? null;
      }
      return rows[0] ?? null;
    }),
    getAllAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.includes('PRAGMA foreign_key_check')) {
        if (failFkCheck) throw new Error('fk check crashed');
        const dangling: Row[] = [];
        for (const txn of store.transactions ?? []) {
          const linked = txn.linked_transaction_id;
          if (
            typeof linked === 'string' &&
            linked.length > 0 &&
            !(store.transactions ?? []).some((t) => t.id === linked)
          ) {
            dangling.push({ table: 'transactions' });
          }
        }
        return dangling;
      }
      const m = sql.match(/FROM\s+(\w+)/i);
      if (!m) return [];
      const rows = store[m[1]!] ?? [];
      if (sql.includes('WHERE user_id = ?')) {
        return rows.filter((r) => r.user_id === params[0]);
      }
      return rows;
    }),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.startsWith('DELETE FROM')) {
        const m = sql.match(/DELETE FROM (\w+)/i);
        const table = m?.[1];
        if (!table) return { changes: 0, lastInsertRowId: 0 };
        store[table] = (store[table] ?? []).filter(
          (r) => r.user_id !== params[0],
        );
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE user_profile')) {
        const setMatch = sql.match(/SET\s+(.+?)\s+WHERE/i);
        const cols = (setMatch?.[1] ?? '')
          .split(',')
          .map((part) => part.trim().split(/\s*=/)[0]!.trim())
          .filter(Boolean);
        const id = params[params.length - 1];
        const row = (store.user_profile ?? []).find((r) => r.id === id);
        if (row && profileUpdateChanges > 0) {
          cols.forEach((c, i) => {
            row[c] = params[i];
          });
        }
        return { changes: profileUpdateChanges, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO')) {
        const m = sql.match(/INSERT INTO (\w+) \(([^)]+)\)/);
        if (!m) return { changes: 0, lastInsertRowId: 0 };
        const table = m[1]!;
        const cols = m[2]!.split(',').map((s) => s.trim());
        const row: Row = {};
        cols.forEach((c, i) => {
          row[c] = params[i];
        });
        if (!store[table]) store[table] = [];
        store[table].push(row);
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    }),
  };

  return {
    db: db as unknown as AppDatabase,
    store,
    failNextFkCheck() {
      failFkCheck = true;
    },
    failForeignKeysOn() {
      failForeignKeysOn = true;
    },
    setProfileUpdateChanges(changes: number) {
      profileUpdateChanges = changes;
    },
  };
}

function profile(id: string, extra: Row = {}): Row {
  return {
    id,
    data_mode: 'offline',
    email: null,
    display_name: null,
    currency_symbol: '₹',
    currency_code: 'INR',
    fy_start_month: 4,
    home_period_type: 'month',
    pin_hash: 'live-pin',
    lifetime_creates_used: 0,
    lifetime_creates_limit: 100,
    plan_tier: 'free',
    next_display_txn_seq: 2,
    date_display_format: 'DD-MM-YYYY',
    amount_display_format: 'indian',
    time_display_format: '24h',
    group_accounts_by_type: 0,
    created_at: 't',
    updated_at: 't',
    ...extra,
  };
}

function backupFile(
  tables: FullBackupFileV1['tables'],
): FullBackupFileV1 {
  return {
    formatVersion: 1,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: '2026-08-29T00:00:00.000Z',
    counts: {
      masters: {
        accounts: 1,
        accountTypes: 0,
        categories: 0,
        subcategories: 0,
        payees: 0,
        paymentModes: 0,
        tags: 0,
        cashbackRates: 0,
        recurringTemplates: 0,
      },
      transactions: { income: 0, expense: 1, transfer: 0, total: 1 },
      attachments: 1,
      attachmentsBytes: 12,
      budgets: 0,
      billTrackers: 0,
      accountNotes: 0,
      smsFingerprints: 0,
      smsMappings: 0,
      payeeAliases: 0,
      cashbackCapRules: 0,
      bankCheckDays: 0,
      transactionAttachments: 1,
      accountNoteAttachments: 0,
      billTrackerNoteAttachments: 0,
      smsSyncState: 0,
      masterScopeSettings: 0,
      smsAccountKeywords: 0,
      recurringTemplateTags: 0,
      transactionTags: 0,
      billTrackerCycles: 0,
      billTrackerPayments: 0,
      billTrackerNotes: 0,
      cashbackCapRuleRates: 0,
      cashbackCapPeriodOverrides: 0,
    },
    tables,
  };
}

describe('commitRestore transactional stand-in', () => {
  const deviceUser = 'device-user';

  it('rewrites storage_key, clears PIN, and keeps leftover parent before child', async () => {
    const { db, store } = createTxnStore({
      user_profile: [profile(deviceUser)],
      transactions: [
        { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
      ],
      budgets: [{ id: 'live-bud', user_id: deviceUser }],
    });

    await commitRestore(
      db,
      deviceUser,
      backupFile({
        user_profile: [profile('backup-user', { pin_hash: 'from-file' })],
        accounts: [{ id: 'acc-1', user_id: 'backup-user', name: 'Cash' }],
        transactions: [
          {
            id: 'tx-1',
            user_id: 'backup-user',
            type: 'expense',
            outflow_account_id: 'acc-1',
          },
        ],
        transaction_attachments: [
          {
            id: 'att-1',
            user_id: 'backup-user',
            transaction_id: 'tx-1',
            storage_key: '../escape/att-1',
            byte_size: 12,
          },
        ],
        budgets: [
          {
            id: 'bud-parent',
            user_id: 'backup-user',
            category_id: null,
            parent_budget_id: null,
          },
          {
            id: 'bud-child',
            user_id: 'backup-user',
            parent_budget_id: 'bud-parent',
          },
        ],
      }),
    );

    expect(store.user_profile![0]!.pin_hash).toBeNull();
    expect(store.transaction_attachments![0]!.storage_key).toBe(
      'attachments/att-1',
    );
    expect(store.transactions!.some((r) => r.id === 'live-txn')).toBe(false);
    const budgetIds = (store.budgets ?? []).map((r) => r.id);
    expect(budgetIds.indexOf('bud-parent')).toBeLessThan(
      budgetIds.indexOf('bud-child'),
    );
  });

  it('refuses a fingerprint orphan before live rows disappear', async () => {
    const { db, store } = createTxnStore({
      user_profile: [profile(deviceUser)],
      transactions: [
        { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
      ],
    });

    await expect(
      commitRestore(
        db,
        deviceUser,
        backupFile({
          user_profile: [profile('backup-user')],
          accounts: [{ id: 'acc-1', user_id: 'backup-user' }],
          transactions: [
            {
              id: 'tx-1',
              user_id: 'backup-user',
              outflow_account_id: 'acc-1',
            },
          ],
          sms_fingerprint_state: [
            {
              fingerprint: 'hash:1',
              user_id: 'backup-user',
              transaction_id: 'missing-txn',
            },
          ],
        }),
      ),
    ).rejects.toBeInstanceOf(Error);

    expect(store.transactions).toEqual([
      { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
    ]);
  });

  it('rolls back the live ledger when PRAGMA foreign_key_check throws', async () => {
    const { db, store, failNextFkCheck } = createTxnStore({
      user_profile: [profile(deviceUser)],
      transactions: [
        { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
      ],
    });
    failNextFkCheck();

    await expect(
      commitRestore(
        db,
        deviceUser,
        backupFile({
          user_profile: [profile('backup-user')],
          accounts: [{ id: 'acc-1', user_id: 'backup-user' }],
          transactions: [
            {
              id: 'tx-1',
              user_id: 'backup-user',
              outflow_account_id: 'acc-1',
            },
          ],
        }),
      ),
    ).rejects.toThrow(RESTORE_ORPHAN_MESSAGE);

    expect(store.transactions).toEqual([
      { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
    ]);
  });

  it('reports foreignKeysRestored false instead of failing after commit', async () => {
    const { db, store, failForeignKeysOn } = createTxnStore({
      user_profile: [profile(deviceUser)],
      transactions: [
        { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
      ],
    });
    failForeignKeysOn();

    const result = await commitRestore(
      db,
      deviceUser,
      backupFile({
        user_profile: [profile('backup-user')],
        accounts: [{ id: 'acc-1', user_id: 'backup-user' }],
        transactions: [
          {
            id: 'tx-1',
            user_id: 'backup-user',
            outflow_account_id: 'acc-1',
          },
        ],
      }),
    );
    expect(result.ledgerRestored).toBe(true);
    expect(result.foreignKeysRestored).toBe(false);
    expect(store.transactions?.some((r) => r.id === 'tx-1')).toBe(true);
  });

  it('does not fail the restore when clearAllPaints throws after commit', async () => {
    const storageLocal = jest.requireMock('@/storage/local') as {
      clearAllPaints: jest.Mock;
    };
    storageLocal.clearAllPaints.mockImplementationOnce(() => {
      throw new Error('paint boom');
    });
    const { db, store } = createTxnStore({
      user_profile: [profile(deviceUser)],
    });

    const result = await commitRestore(
      db,
      deviceUser,
      backupFile({
        user_profile: [profile('backup-user')],
        accounts: [{ id: 'acc-1', user_id: 'backup-user' }],
      }),
    );
    expect(result.ledgerRestored).toBe(true);
    expect(store.accounts?.[0]?.id).toBe('acc-1');
  });

  it('rolls back when the profile update affects no rows', async () => {
    const { db, store, setProfileUpdateChanges } = createTxnStore({
      user_profile: [profile(deviceUser)],
      transactions: [
        { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
      ],
    });
    setProfileUpdateChanges(0);

    await expect(
      commitRestore(
        db,
        deviceUser,
        backupFile({
          user_profile: [profile('backup-user')],
          accounts: [{ id: 'acc-1', user_id: 'backup-user' }],
        }),
      ),
    ).rejects.toThrow(/profile/i);

    expect(store.transactions).toEqual([
      { id: 'live-txn', user_id: deviceUser, display_id: 'T-000001' },
    ]);
    expect(store.accounts ?? []).toHaveLength(0);
  });
});
