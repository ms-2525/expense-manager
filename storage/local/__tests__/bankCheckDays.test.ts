import * as fs from 'node:fs';
import * as path from 'node:path';

import { balanceMinorThroughDate } from '@/domain/money';
import { computeRunningBalances } from '@/domain/money/runningBalance';
import { moneyRowToDelta, type TxMoneyRow } from '@/storage/local/transactionHomeMoney';

import {
  BANK_CHECK_DUPLICATE_MESSAGE,
  deleteBankCheckDay,
  insertBankCheckDay,
  listBankCheckDays,
  saveBankCheckDay,
} from '../bankCheckDays';
import type { AppDatabase } from '../db';
import { getAccountBalanceMinorOnDate } from '../transactionLedger';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `bank-check-${n}`;
    }),
  };
});

type Row = Record<string, unknown>;

function createDb(accounts: Row[]) {
  const days: Row[] = [];
  let inTxn = false;

  const db = {
    isInTransactionSync: () => inTxn,
    async execAsync(sql: string) {
      if (sql.startsWith('BEGIN')) inTxn = true;
      if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM accounts')) {
        const [userId, id] = params;
        const row = accounts.find((a) => a.user_id === userId && a.id === id);
        return (row as T) ?? null;
      }
      if (sql.includes('FROM bank_check_days') && sql.includes('check_date = ?')) {
        const [userId, accountId, checkDate] = params;
        const row = days.find(
          (d) =>
            d.user_id === userId &&
            d.account_id === accountId &&
            d.check_date === checkDate,
        );
        return (row as T) ?? null;
      }
      if (sql.includes('FROM bank_check_days') && sql.includes('id = ?')) {
        const [userId, id] = params;
        const row = days.find((d) => d.user_id === userId && d.id === id);
        return (row as T) ?? null;
      }
      return null;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (!sql.includes('FROM bank_check_days')) return [];
      const [userId, accountId] = params;
      return days
        .filter((d) => d.user_id === userId && d.account_id === accountId)
        .sort((a, b) => String(b.check_date).localeCompare(String(a.check_date))) as T[];
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO bank_check_days')) {
        const [id, userId, accountId, checkDate, amountMinor, createdAt, updatedAt] =
          params;
        if (
          days.some(
            (d) => d.account_id === accountId && d.check_date === checkDate,
          )
        ) {
          throw new Error(
            'UNIQUE constraint failed: bank_check_days.account_id, bank_check_days.check_date',
          );
        }
        days.push({
          id,
          user_id: userId,
          account_id: accountId,
          check_date: checkDate,
          amount_minor: amountMinor,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE bank_check_days')) {
        const [checkDate, amountMinor, updatedAt, userId, id] = params;
        const row = days.find((d) => d.user_id === userId && d.id === id);
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.check_date = checkDate;
        row.amount_minor = amountMinor;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM bank_check_days')) {
        const [userId, id] = params;
        const before = days.length;
        for (let i = days.length - 1; i >= 0; i -= 1) {
          if (days[i]!.user_id === userId && days[i]!.id === id) days.splice(i, 1);
        }
        return { changes: before - days.length, lastInsertRowId: 0 };
      }
      throw new Error(`Unhandled SQL: ${sql}`);
    },
  };

  return { db: db as unknown as AppDatabase, days };
}

const userId = 'user-1';
const bank = { id: 'bank', user_id: userId, opening_as_of_date: '2026-08-01' };
const card = { id: 'card', user_id: userId, opening_as_of_date: '2026-08-01' };

describe('bank check days', () => {
  it('inserts a day, updates that day, and keeps a second day', async () => {
    const { db } = createDb([bank, card]);
    const first = await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-31',
      amountMinor: 4_620_000,
    });
    const updated = await saveBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-31',
      amountMinor: 4_800_000,
    });
    await saveBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-09-15',
      amountMinor: 5_000_000,
    });

    const listed = await listBankCheckDays(db, userId, 'bank');
    expect(updated.id).toBe(first.id);
    expect(listed.map((d) => d.checkDate)).toEqual(['2026-09-15', '2026-08-31']);
    expect(listed[1]!.amountMinor).toBe(4_800_000);
    expect(await listBankCheckDays(db, userId, 'card')).toEqual([]);
  });

  it('rejects a second row for the same account and day', async () => {
    const { db, days } = createDb([bank]);
    await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-31',
      amountMinor: 100,
    });
    await expect(
      insertBankCheckDay(db, userId, {
        accountId: 'bank',
        checkDate: '2026-08-31',
        amountMinor: 200,
      }),
    ).rejects.toThrow(BANK_CHECK_DUPLICATE_MESSAGE);
    expect(days).toHaveLength(1);
    expect(days[0]!.amount_minor).toBe(100);
  });

  it('deletes a day and leaves the other', async () => {
    const { db } = createDb([bank]);
    const kept = await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-01',
      amountMinor: 10,
    });
    const gone = await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-02',
      amountMinor: 20,
    });
    await deleteBankCheckDay(db, userId, gone.id);
    const listed = await listBankCheckDays(db, userId, 'bank');
    expect(listed.map((d) => d.id)).toEqual([kept.id]);
  });

  it('refuses a date before the account opening date', async () => {
    const { db, days } = createDb([bank]);
    await expect(
      insertBankCheckDay(db, userId, {
        accountId: 'bank',
        checkDate: '2026-07-31',
        amountMinor: 1,
      }),
    ).rejects.toThrow('This account starts on 2026-08-01.');
    expect(days).toHaveLength(0);
  });

  it('allows the opening day', async () => {
    const { db } = createDb([bank]);
    const saved = await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-01',
      amountMinor: 0,
    });
    expect(saved.amountMinor).toBe(0);
    expect(saved.checkDate).toBe('2026-08-01');
  });

  it.each([
    ['not-a-date', 100, /YYYY-MM-DD|Date/],
    ['2026-08-01', 1.5, /whole paise/],
  ] as const)('rejects %s / %s', async (checkDate, amountMinor, message) => {
    const { db, days } = createDb([bank]);
    await expect(
      insertBankCheckDay(db, userId, {
        accountId: 'bank',
        checkDate,
        amountMinor,
      }),
    ).rejects.toThrow(message);
    expect(days).toHaveLength(0);
  });

  it('returns not found for a missing account and a missing delete', async () => {
    const { db } = createDb([bank]);
    await expect(
      insertBankCheckDay(db, userId, {
        accountId: 'missing',
        checkDate: '2026-08-01',
        amountMinor: 1,
      }),
    ).rejects.toThrow('Account not found.');
    await expect(deleteBankCheckDay(db, userId, 'nope')).rejects.toThrow(
      'Bank check not found.',
    );
  });

  it('updates the day in the date field and leaves the other day', async () => {
    const { db } = createDb([bank]);
    const older = await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-10',
      amountMinor: 10,
    });
    await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-20',
      amountMinor: 20,
    });
    await saveBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-20',
      amountMinor: 99,
      editingId: older.id,
    });
    const listed = await listBankCheckDays(db, userId, 'bank');
    expect(listed.map((day) => [day.checkDate, day.amountMinor])).toEqual([
      ['2026-08-20', 99],
      ['2026-08-10', 10],
    ]);
  });

  it('moves a saved day onto an empty date', async () => {
    const { db } = createDb([bank]);
    const day = await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-10',
      amountMinor: 10,
    });
    await saveBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-12',
      amountMinor: 12,
      editingId: day.id,
    });
    const listed = await listBankCheckDays(db, userId, 'bank');
    expect(listed).toHaveLength(1);
    expect(listed[0]!.id).toBe(day.id);
    expect(listed[0]!.checkDate).toBe('2026-08-12');
    expect(listed[0]!.amountMinor).toBe(12);
  });
});

describe('account balance on a bank-check day', () => {
  function balanceDb(args: {
    opening: number;
    txns: TxMoneyRow[];
    accountId?: string;
  }) {
    const accountId = args.accountId ?? 'card';
    const account = {
      id: accountId,
      user_id: userId,
      name: 'Card',
      type: 'Credit card',
      is_credit_card: 1,
      opening_balance_minor: args.opening,
      opening_as_of_date: '2026-08-01',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      color_hex: null,
      icon: null,
      sort_order: 0,
      reward_point_value_paise: 100,
      is_archived: 0,
      created_at: 't',
      updated_at: 't',
    };
    return {
      async getFirstAsync(sql: string) {
        if (sql.includes('accounts')) return account;
        return null;
      },
      async getAllAsync(sql: string) {
        if (sql.includes('FROM transactions')) return args.txns;
        return [];
      },
    } as unknown as AppDatabase;
  }

  it('matches the screen balance for a credit card, including the sign', async () => {
    const txns: TxMoneyRow[] = [
      {
        id: 'spend',
        transaction_date: '2026-08-15',
        transaction_time: null,
        sort_key: 1,
        created_at: '2026-08-15T00:00:00.000Z',
        type: 'expense',
        income_amount_minor: 0,
        expense_amount_minor: 10_000,
        transfer_amount_minor: 0,
        outflow_account_id: 'card',
        inflow_account_id: null,
        category_id: null,
        is_reconciled: 0,
      },
      {
        id: 'later',
        transaction_date: '2026-08-20',
        transaction_time: null,
        sort_key: 1,
        created_at: '2026-08-20T00:00:00.000Z',
        type: 'expense',
        income_amount_minor: 0,
        expense_amount_minor: 1,
        transfer_amount_minor: 0,
        outflow_account_id: 'card',
        inflow_account_id: null,
        category_id: null,
        is_reconciled: 1,
      },
    ];
    const db = balanceDb({ opening: -50_000, txns });
    const onSpend = await getAccountBalanceMinorOnDate(
      db,
      userId,
      'card',
      '2026-08-15',
    );
    const openingDay = await getAccountBalanceMinorOnDate(
      db,
      userId,
      'card',
      '2026-08-01',
    );
    const deltas = txns.map(moneyRowToDelta);
    expect(onSpend).toBe(
      balanceMinorThroughDate(-50_000, deltas, 'card', '2026-08-15'),
    );
    expect(onSpend).toBe(
      computeRunningBalances(-50_000, 'card', [deltas[0]!]).currentBalanceMinor,
    );
    expect(onSpend).toBe(-60_000);
    expect(openingDay).toBe(-50_000);
  });

  it('returns null when the account is missing', async () => {
    const db = {
      async getFirstAsync() {
        return null;
      },
      async getAllAsync() {
        return [];
      },
    } as unknown as AppDatabase;
    expect(
      await getAccountBalanceMinorOnDate(db, userId, 'missing', '2026-08-01'),
    ).toBeNull();
  });
});

describe('bank check stays out of Excel', () => {
  it('does not add a bank-check column or word under importExport/excel', () => {
    const root = path.join(__dirname, '../../../importExport/excel');
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules') continue;
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(abs);
          continue;
        }
        if (!/\.(ts|tsx)$/.test(entry.name)) continue;
        const text = fs.readFileSync(abs, 'utf8');
        if (/bank_check|bankCheck|Bank check/.test(text)) {
          hits.push(path.relative(root, abs));
        }
      }
    };
    walk(root);
    expect(hits).toEqual([]);
  });
});
