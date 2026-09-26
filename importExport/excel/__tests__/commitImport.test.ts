/**
 * commitImport seam — inserts all rows, status excel_import, sequential ids,
 * same-day file order. Uses an in-memory fake matching storage call shapes.
 */

import { commitImport } from '../commitImport';
import type { ValidatedImportRow } from '../types';
import type { AppDatabase } from '@/storage/local';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `import-id-${n}`;
    }),
  };
});

type Row = Record<string, unknown>;

function createMemoryDb() {
  const profile: Row = {
    id: 'user-1',
    next_display_txn_seq: 1,
  };
  const transactions: Row[] = [];
  const tags: Row[] = [];
  const rewardPointValues = new Map<string, number>();

  const db = {
    getFirstAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.includes('next_display_txn_seq')) {
        return { next_display_txn_seq: profile.next_display_txn_seq };
      }
      if (sql.includes('MAX(sort_key)')) {
        const date = params[1];
        const keys = transactions
          .filter((t) => t.transaction_date === date)
          .map((t) => t.sort_key as number);
        return { m: keys.length ? Math.max(...keys) : null };
      }
      if (sql.includes('FROM accounts')) {
        const accountId = params[0] as string;
        const value = rewardPointValues.get(accountId);
        return value == null ? null : { reward_point_value_paise: value };
      }
      return null;
    }),
    getAllAsync: jest.fn(async () => []),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.includes('INSERT INTO transactions')) {
        transactions.push({
          id: params[0],
          user_id: params[1],
          display_id: params[2],
          transaction_date: params[3],
          transaction_time: params[4],
          sort_key: params[5],
          type: params[6],
          cashback_percent_bp: params[17],
          cashback_rate_set: params[18],
          reward_point_value_paise: params[19],
          linked_transaction_id: params[20],
          status: 'excel_import',
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('INSERT INTO transaction_tags')) {
        tags.push({
          transaction_id: params[0],
          tag_id: params[1],
          user_id: params[2],
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('UPDATE user_profile')) {
        profile.next_display_txn_seq = params[0] as number;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('UPDATE transactions SET linked_transaction_id')) {
        const row = transactions.find((t) => t.id === params[1]);
        if (row) row.linked_transaction_id = params[0];
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    }),
    execAsync: jest.fn(async () => undefined),
  };

  return {
    db: db as unknown as AppDatabase,
    transactions,
    tags,
    profile,
    rewardPointValues,
  };
}

function validatedRow(
  partial: Partial<ValidatedImportRow> & {
    transactionDate: string;
    type: ValidatedImportRow['type'];
  },
): ValidatedImportRow {
  return {
    fileRowIndex: 0,
    excelRow: 2,
    transactionTime: null,
    incomeAmountMinor: 0,
    expenseAmountMinor: 0,
    transferAmountMinor: 0,
    outflowAccountId: null,
    inflowAccountId: null,
    categoryId: null,
    subcategoryId: null,
    paymentModeId: null,
    payeeId: null,
    tagIds: [],
    remarks: null,
    cashbackPercentBp: null,
    linkedTransactionId: null,
    fileDisplayId: null,
    linkedFileDisplayId: null,
    outflowAccountName: null,
    inflowAccountName: null,
    categoryName: null,
    subcategoryName: null,
    categoryIcon: null,
    subcategoryIcon: null,
    paymentModeName: null,
    payeeName: null,
    tagNames: [],
    accountLabel: 'Cash',
    accountIcon: null,
    accountType: null,
    accountToLabel: null,
    accountToIcon: null,
    accountToType: null,
    amountMinor: 0,
    ...partial,
  };
}

// runDbWrite / withDbTransaction execute the callback immediately in production;
// mock them to run the body without SQLite queue.
jest.mock('@/storage/local', () => {
  const actual = jest.requireActual('@/storage/local');
  return {
    ...actual,
    runDbWrite: async <T>(fn: () => Promise<T>) => fn(),
    withDbTransaction: async <T>(
      _db: unknown,
      fn: () => Promise<T>,
    ) => fn(),
    formatDisplayTxnId: actual.formatDisplayTxnId,
  };
});

describe('commitImport', () => {
  it('inserts all rows with excel_import status and sequential T-ids', async () => {
    const { db, transactions, profile } = createMemoryDb();
    const rows = [
      validatedRow({
        fileRowIndex: 0,
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 1000,
        outflowAccountId: 'acct-cash',
        categoryId: 'cat-food',
        amountMinor: -1000,
      }),
      validatedRow({
        fileRowIndex: 1,
        excelRow: 3,
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 500,
        outflowAccountId: 'acct-cash',
        categoryId: 'cat-food',
        amountMinor: -500,
      }),
    ];

    const result = await commitImport(db, 'user-1', rows);

    expect(result.insertedCount).toBe(2);
    expect(result.firstDisplayId).toBe('T-000001');
    expect(result.lastDisplayId).toBe('T-000002');
    expect(transactions).toHaveLength(2);
    expect(transactions[0].status).toBe('excel_import');
    expect(transactions[1].status).toBe('excel_import');
    // Same-day order follows file order via sort_key
    expect(transactions[0].sort_key).toBe(1);
    expect(transactions[1].sort_key).toBe(2);
    expect(profile.next_display_txn_seq).toBe(3);
  });

  it('persists transaction_time when provided', async () => {
    const { db, transactions } = createMemoryDb();
    await commitImport(db, 'user-1', [
      validatedRow({
        transactionDate: '2026-07-15',
        transactionTime: '09:30',
        type: 'expense',
        expenseAmountMinor: 1000,
        outflowAccountId: 'acct-cash',
        amountMinor: -1000,
      }),
    ]);
    expect(transactions[0].transaction_time).toBe('09:30');
  });

  it('attaches a same-file link to the newly inserted parent, not the file T-id', async () => {
    const { db, transactions } = createMemoryDb();
    await commitImport(db, 'user-1', [
      validatedRow({
        fileRowIndex: 0,
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 1000,
        outflowAccountId: 'acct-cash',
        fileDisplayId: 'T-000100',
        amountMinor: -1000,
      }),
      validatedRow({
        fileRowIndex: 1,
        excelRow: 3,
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 500,
        outflowAccountId: 'acct-cash',
        linkedFileDisplayId: 'T-000100',
        amountMinor: -500,
      }),
    ]);
    expect(transactions[0]!.display_id).toBe('T-000001');
    expect(transactions[1]!.display_id).toBe('T-000002');
    expect(transactions[1]!.linked_transaction_id).toBe(transactions[0]!.id);
    expect(transactions[1]!.linked_transaction_id).not.toBe('T-000100');
  });

  it('stores explicit 0% cashback as rate-set, blank as no rate', async () => {
    const { db, transactions } = createMemoryDb();
    await commitImport(db, 'user-1', [
      validatedRow({
        fileRowIndex: 0,
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 1000,
        outflowAccountId: 'acct-cash',
        cashbackPercentBp: 0,
        amountMinor: -1000,
      }),
      validatedRow({
        fileRowIndex: 1,
        excelRow: 3,
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 500,
        outflowAccountId: 'acct-cash',
        cashbackPercentBp: null,
        amountMinor: -500,
      }),
    ]);
    expect(transactions[0]!.cashback_percent_bp).toBe(0);
    expect(transactions[0]!.cashback_rate_set).toBe(1);
    expect(transactions[1]!.cashback_percent_bp).toBe(0);
    expect(transactions[1]!.cashback_rate_set).toBe(0);
  });

  it('stamps the live outflow account point value (expense + 5%)', async () => {
    const { db, transactions, rewardPointValues } = createMemoryDb();
    rewardPointValues.set('acct-card', 25);
    await commitImport(db, 'user-1', [
      validatedRow({
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 100_000,
        outflowAccountId: 'acct-card',
        cashbackPercentBp: 500,
        amountMinor: -100_000,
      }),
    ]);
    expect(transactions[0]!.reward_point_value_paise).toBe(25);
  });

  it('stamps income from the inflow account and keeps transfers neutral', async () => {
    const { db, transactions, rewardPointValues } = createMemoryDb();
    rewardPointValues.set('acct-income', 50);
    await commitImport(db, 'user-1', [
      validatedRow({
        fileRowIndex: 0,
        transactionDate: '2026-07-15',
        type: 'income',
        incomeAmountMinor: 5_000,
        inflowAccountId: 'acct-income',
        cashbackPercentBp: 100,
        amountMinor: 5_000,
      }),
      validatedRow({
        fileRowIndex: 1,
        excelRow: 3,
        transactionDate: '2026-07-15',
        type: 'transfer',
        transferAmountMinor: 1_000,
        outflowAccountId: 'acct-income',
        inflowAccountId: 'acct-cash',
        amountMinor: 1_000,
      }),
    ]);
    expect(transactions[0]!.reward_point_value_paise).toBe(50);
    expect(transactions[1]!.reward_point_value_paise).toBe(100);
  });

  it('writes every imported row unticked', async () => {
    const { db } = createMemoryDb();
    await commitImport(db, 'user-1', [
      validatedRow({
        transactionDate: '2026-07-15',
        type: 'expense',
        expenseAmountMinor: 1000,
        outflowAccountId: 'acct-cash',
        categoryId: 'cat-food',
        amountMinor: -1000,
      }),
    ]);
    const inserts = (
      db as unknown as { runAsync: jest.Mock }
    ).runAsync.mock.calls
      .map((call) => String(call[0]))
      .filter((sql) => sql.includes('INSERT INTO transactions'));
    expect(inserts).toHaveLength(1);
    expect(inserts[0]).toMatch(/is_reconciled,\s*status/);
    expect(inserts[0]).toMatch(/\?,\s*0,\s*'excel_import',\s*NULL,\s*NULL/);
  });

  it('throws when there is nothing to import', async () => {
    const { db } = createMemoryDb();
    await expect(commitImport(db, 'user-1', [])).rejects.toThrow(
      /nothing to import/i,
    );
  });
});
