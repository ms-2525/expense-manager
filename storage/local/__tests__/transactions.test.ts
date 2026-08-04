import {
  createTransaction,
  deleteTransaction,
  formatDisplayTxnId,
  getAccountLedger,
  getTransaction,
  listAccountCurrentBalances,
  listGlobalRecentTransactions,
  listHomeAccountMoneyData,
  listLinkedChildren,
  listTransactionsForSearch,
  resolveSearchPoolLimit,
  searchTransactionsForLink,
  listTransactionsForAccount,
  setTransactionReconciled,
  TRANSACTION_SEARCH_POOL_LIMIT,
  transactionInputSchema,
  updateTransaction,
  type TransactionInput,
} from '../transactions';
import type { AppDatabase } from '../db';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `tx-id-${n}`;
    }),
  };
});

type Row = Record<string, unknown>;

function createMemoryDb() {
  const profile: Row = {
    id: 'user-1',
    next_display_txn_seq: 1,
  };
  const accounts: Row[] = [
    {
      id: 'acct-a',
      user_id: 'user-1',
      name: 'Bank',
      type: 'Bank',
      opening_balance_minor: 10000,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      color_hex: null,
      icon: null,
      sort_order: 0,
      is_archived: 0,
      created_at: 't',
      updated_at: 't',
    },
    {
      id: 'acct-b',
      user_id: 'user-1',
      name: 'Cash',
      type: 'Cash',
      opening_balance_minor: 5000,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      color_hex: null,
      icon: null,
      sort_order: 1,
      is_archived: 0,
      created_at: 't',
      updated_at: 't',
    },
    {
      id: 'card-c',
      user_id: 'user-1',
      name: 'HDFC CC',
      type: 'Credit card',
      opening_balance_minor: 12000,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: 100000,
      billing_cycle_day: 15,
      payment_due_day: 20,
      color_hex: null,
      icon: null,
      sort_order: 2,
      is_archived: 0,
      created_at: 't',
      updated_at: 't',
    },
  ];
  const accountTypes: Row[] = [
    { user_id: 'user-1', name: 'Bank', is_credit_card: 0 },
    { user_id: 'user-1', name: 'Cash', is_credit_card: 0 },
    { user_id: 'user-1', name: 'Credit card', is_credit_card: 1 },
  ];
  const categories: Row[] = [
    {
      id: 'cat-inc',
      user_id: 'user-1',
      name: 'Salary',
      kind: 'income',
      account_id: null,
      is_system: 0,
      icon: '💰',
      sort_order: 0,
    },
    {
      id: 'cat-exp',
      user_id: 'user-1',
      name: 'Food',
      kind: 'expense',
      account_id: null,
      is_system: 0,
      icon: '🍔',
      sort_order: 0,
    },
  ];
  const subcategories: Row[] = [
    {
      id: 'sub-1',
      user_id: 'user-1',
      category_id: 'cat-exp',
      name: 'Lunch',
      account_id: null,
      icon: '🥗',
      sort_order: 0,
    },
  ];
  const tags: Row[] = [
    {
      id: 'tag-1',
      user_id: 'user-1',
      name: 'Work',
      account_id: null,
      sort_order: 0,
    },
  ];
  const paymentModes: Row[] = [
    {
      id: 'mode-1',
      user_id: 'user-1',
      name: 'UPI',
      account_id: null,
      icon: null,
      sort_order: 0,
    },
  ];
  const payees: Row[] = [
    {
      id: 'payee-1',
      user_id: 'user-1',
      name: 'Cafe',
      account_id: null,
      icon: null,
      sort_order: 0,
    },
  ];
  const transactions: Row[] = [];
  const transactionTags: Row[] = [];

  let inTxn = false;

  const db = {
    isInTransactionSync: () => inTxn,
    async execAsync(sql: string) {
      if (sql === 'BEGIN IMMEDIATE') inTxn = true;
      if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM transaction_tags')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return transactionTags
          .filter(
            (tt) =>
              tt.user_id === userId &&
              ids.includes(tt.transaction_id as string),
          )
          .map((tt) => ({
            transaction_id: tt.transaction_id,
            tag_id: tt.tag_id,
          })) as T[];
      }
      // Batch master lookups (IN (...)) — mirrors storage/local/masterLookups.ts
      if (sql.includes('FROM accounts') && sql.includes('IN (')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return accounts
          .filter((a) => a.user_id === userId && ids.includes(a.id as string))
          .map((a) => ({
            id: a.id,
            name: a.name,
            icon: a.icon,
            type: a.type,
          })) as T[];
      }
      if (sql.includes('FROM categories') && sql.includes('IN (')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return categories
          .filter((c) => c.user_id === userId && ids.includes(c.id as string))
          .map((c) => ({
            id: c.id,
            name: c.name,
            icon: c.icon,
          })) as T[];
      }
      if (sql.includes('FROM subcategories') && sql.includes('IN (')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return subcategories
          .filter((s) => s.user_id === userId && ids.includes(s.id as string))
          .map((s) => ({
            id: s.id,
            name: s.name,
            icon: s.icon,
          })) as T[];
      }
      if (sql.includes('FROM payment_modes') && sql.includes('IN (')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return paymentModes
          .filter((m) => m.user_id === userId && ids.includes(m.id as string))
          .map((m) => ({ id: m.id, name: m.name })) as T[];
      }
      if (sql.includes('FROM payees') && sql.includes('IN (')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return payees
          .filter((p) => p.user_id === userId && ids.includes(p.id as string))
          .map((p) => ({ id: p.id, name: p.name })) as T[];
      }
      if (sql.includes('FROM tags') && sql.includes('IN (')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return tags
          .filter((t) => t.user_id === userId && ids.includes(t.id as string))
          .map((t) => ({ id: t.id, name: t.name })) as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('outflow_account_id = ?')
      ) {
        const [userId, accountId] = params as [string, string, string?];
        const aid = accountId;
        return transactions
          .filter(
            (t) =>
              t.user_id === userId &&
              (t.outflow_account_id === aid || t.inflow_account_id === aid),
          )
          .sort((a, b) => {
            if (String(a.transaction_date) < String(b.transaction_date))
              return -1;
            if (String(a.transaction_date) > String(b.transaction_date))
              return 1;
            return Number(a.sort_key) - Number(b.sort_key);
          }) as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('AND linked_transaction_id = ?')
      ) {
        const [userId, originalId] = params as [string, string];
        return transactions
          .filter(
            (t) =>
              t.user_id === userId &&
              t.linked_transaction_id === originalId,
          )
          .sort((a, b) => {
            if (String(a.transaction_date) < String(b.transaction_date))
              return -1;
            if (String(a.transaction_date) > String(b.transaction_date))
              return 1;
            return Number(a.sort_key) - Number(b.sort_key);
          }) as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('linked_transaction_id IS NOT NULL')
      ) {
        const [userId] = params as [string];
        return transactions
          .filter(
            (t) =>
              t.user_id === userId &&
              t.linked_transaction_id != null &&
              t.linked_transaction_id !== '',
          )
          .map((t) => ({
            id: t.id,
            linked_transaction_id: t.linked_transaction_id,
          })) as T[];
      }
      if (sql.includes('FROM transactions') && sql.includes('LIMIT')) {
        const [userId, limit] = params as [string, number];
        return transactions
          .filter((t) => t.user_id === userId)
          .sort((a, b) => {
            if (String(a.transaction_date) > String(b.transaction_date))
              return -1;
            if (String(a.transaction_date) < String(b.transaction_date))
              return 1;
            return Number(b.sort_key) - Number(a.sort_key);
          })
          .slice(0, limit) as T[];
      }
      if (sql.includes('FROM transactions') && !sql.includes('WHERE id')) {
        const [userId] = params as [string];
        return transactions
          .filter((t) => t.user_id === userId)
          .sort((a, b) => Number(a.sort_key) - Number(b.sort_key)) as T[];
      }
      return [] as T[];
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('FROM user_profile')) {
        return {
          next_display_txn_seq: profile.next_display_txn_seq,
        } as T;
      }
      if (sql.includes('MAX(sort_key)')) {
        const [userId, date] = params as [string, string];
        const keys = transactions
          .filter(
            (t) =>
              t.user_id === userId && t.transaction_date === date,
          )
          .map((t) => Number(t.sort_key));
        return { m: keys.length ? Math.max(...keys) : null } as T;
      }
      if (sql.includes('FROM accounts')) {
        const [id, userId] = params as [string, string];
        const row = accounts.find((a) => a.id === id && a.user_id === userId);
        if (!row) return null;
        const typeRow = accountTypes.find(
          (t) => t.user_id === userId && t.name === row.type,
        );
        return {
          ...row,
          is_credit_card: typeRow?.is_credit_card ?? 0,
        } as T;
      }
      if (sql.includes('FROM categories')) {
        const [userId, id] = params as [string, string];
        const row = categories.find(
          (c) => c.user_id === userId && c.id === id,
        );
        return (row as T) ?? null;
      }
      if (sql.includes('FROM subcategories')) {
        const [userId, id] = params as [string, string];
        const row = subcategories.find(
          (s) => s.user_id === userId && s.id === id,
        );
        return (row as T) ?? null;
      }
      if (sql.includes('FROM payment_modes')) {
        const [id, userId] = params as [string, string];
        const row = paymentModes.find(
          (m) => m.id === id && m.user_id === userId,
        );
        return row ? ({ id: row.id, name: row.name } as T) : null;
      }
      if (sql.includes('FROM payees')) {
        const [id, userId] = params as [string, string];
        const row = payees.find((p) => p.id === id && p.user_id === userId);
        return row ? ({ id: row.id, name: row.name } as T) : null;
      }
      if (sql.includes('FROM tags')) {
        const [id, userId] = params as [string, string];
        const row = tags.find((t) => t.id === id && t.user_id === userId);
        return row ? ({ id: row.id, name: row.name } as T) : null;
      }
      if (sql.includes('FROM transactions') && sql.includes('WHERE id')) {
        // Could be getTransaction or linked check
        if (params.length === 2) {
          const [id, userId] = params as [string, string];
          const row = transactions.find(
            (t) => t.id === id && t.user_id === userId,
          );
          return (row as T) ?? null;
        }
      }
      if (sql.includes('FROM transaction_tags')) {
        const [txId, userId] = params as [string, string];
        return transactionTags
          .filter(
            (tt) =>
              tt.transaction_id === txId && tt.user_id === userId,
          )
          .map((tt) => ({ tag_id: tt.tag_id })) as unknown as T;
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO transactions')) {
        const [
          id,
          userId,
          displayId,
          transactionDate,
          transactionTime,
          sortKey,
          type,
          incomeAmountMinor,
          expenseAmountMinor,
          transferAmountMinor,
          outflowAccountId,
          inflowAccountId,
          categoryId,
          subcategoryId,
          paymentModeId,
          payeeId,
          remarks,
          cashbackPercentBp,
          linkedTransactionId,
          isReconciled,
          createdAt,
          updatedAt,
        ] = params;
        transactions.push({
          id,
          user_id: userId,
          display_id: displayId,
          transaction_date: transactionDate,
          transaction_time: transactionTime,
          sort_key: sortKey,
          type,
          income_amount_minor: incomeAmountMinor,
          expense_amount_minor: expenseAmountMinor,
          transfer_amount_minor: transferAmountMinor,
          outflow_account_id: outflowAccountId,
          inflow_account_id: inflowAccountId,
          category_id: categoryId,
          subcategory_id: subcategoryId,
          payment_mode_id: paymentModeId,
          payee_id: payeeId,
          remarks,
          cashback_percent_bp: cashbackPercentBp,
          linked_transaction_id: linkedTransactionId,
          is_reconciled: isReconciled,
          status: 'manual',
          sms_body: null,
          recurring_template_id: null,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 1 };
      }
      if (sql.startsWith('UPDATE user_profile')) {
        profile.next_display_txn_seq = params[0] as number;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM transaction_tags')) {
        const [txId, userId] = params as [string, string];
        for (let i = transactionTags.length - 1; i >= 0; i--) {
          if (
            transactionTags[i].transaction_id === txId &&
            transactionTags[i].user_id === userId
          ) {
            transactionTags.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO transaction_tags')) {
        const [txId, tagId, userId] = params as [string, string, string];
        transactionTags.push({
          transaction_id: txId,
          tag_id: tagId,
          user_id: userId,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transactions SET\n          transaction_date')) {
        const txId = params[params.length - 2] as string;
        const userId = params[params.length - 1] as string;
        const row = transactions.find(
          (t) => t.id === txId && t.user_id === userId,
        );
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.transaction_date = params[0];
        row.transaction_time = params[1];
        row.sort_key = params[2];
        row.type = params[3];
        row.income_amount_minor = params[4];
        row.expense_amount_minor = params[5];
        row.transfer_amount_minor = params[6];
        row.outflow_account_id = params[7];
        row.inflow_account_id = params[8];
        row.category_id = params[9];
        row.subcategory_id = params[10];
        row.payment_mode_id = params[11];
        row.payee_id = params[12];
        row.remarks = params[13];
        row.cashback_percent_bp = params[14];
        row.linked_transaction_id = params[15];
        row.is_reconciled = params[16];
        row.updated_at = params[17];
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (
        sql.startsWith('UPDATE transactions SET is_reconciled') ||
        (sql.includes('SET is_reconciled') && sql.includes('WHERE id'))
      ) {
        const [isReconciled, updatedAt, txId, userId] = params as [
          number,
          string,
          string,
          string,
        ];
        const row = transactions.find(
          (t) => t.id === txId && t.user_id === userId,
        );
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.is_reconciled = isReconciled;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transactions') && sql.includes('linked_transaction_id = NULL')) {
        const now = params[0] as string;
        const userId = params[1] as string;
        const originalId = params[2] as string;
        let changes = 0;
        for (const row of transactions) {
          if (
            row.user_id === userId &&
            row.linked_transaction_id === originalId
          ) {
            row.linked_transaction_id = null;
            row.updated_at = now;
            changes++;
          }
        }
        return { changes, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transactions') && sql.includes('linked_transaction_id')) {
        return { changes: 0, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM transactions')) {
        const [id, userId] = params as [string, string];
        const idx = transactions.findIndex(
          (t) => t.id === id && t.user_id === userId,
        );
        if (idx < 0) return { changes: 0, lastInsertRowId: 0 };
        transactions.splice(idx, 1);
        for (let i = transactionTags.length - 1; i >= 0; i--) {
          if (transactionTags[i].transaction_id === id) {
            transactionTags.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return {
    db: db as unknown as AppDatabase,
    transactions,
    profile,
  };
}

const incomeInput = (): TransactionInput => ({
  type: 'income',
  transactionDate: '2026-01-10',
  incomeAmountMinor: 1000,
  expenseAmountMinor: 0,
  transferAmountMinor: 0,
  inflowAccountId: 'acct-a',
  outflowAccountId: null,
  categoryId: 'cat-inc',
});

const expenseInput = (partial?: Partial<TransactionInput>): TransactionInput => ({
  type: 'expense',
  transactionDate: '2026-01-11',
  incomeAmountMinor: 0,
  expenseAmountMinor: 300,
  transferAmountMinor: 0,
  outflowAccountId: 'acct-a',
  inflowAccountId: null,
  categoryId: 'cat-exp',
  ...partial,
});

describe('formatDisplayTxnId', () => {
  it('zero-pads sequence', () => {
    expect(formatDisplayTxnId(1)).toBe('T-000001');
    expect(formatDisplayTxnId(42)).toBe('T-000042');
  });
});

describe('transactionInputSchema matrix', () => {
  it('rejects transfer with same accounts', () => {
    const r = transactionInputSchema.safeParse({
      type: 'transfer',
      transactionDate: '2026-01-10',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 100,
      outflowAccountId: 'a',
      inflowAccountId: 'a',
    });
    expect(r.success).toBe(false);
  });

  it('rejects transfer amount <= 0', () => {
    const r = transactionInputSchema.safeParse({
      type: 'transfer',
      transactionDate: '2026-01-10',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 0,
      outflowAccountId: 'a',
      inflowAccountId: 'b',
    });
    expect(r.success).toBe(false);
  });

  it('allows negative expense (refund)', () => {
    const r = transactionInputSchema.safeParse({
      type: 'expense',
      transactionDate: '2026-01-10',
      incomeAmountMinor: 0,
      expenseAmountMinor: -50,
      transferAmountMinor: 0,
      outflowAccountId: 'a',
      categoryId: 'c',
    });
    expect(r.success).toBe(true);
  });
});

describe('transactions CRUD', () => {
  it('allocates T-ids and never reuses after delete', async () => {
    const { db, profile } = createMemoryDb();
    const a = await createTransaction(db, 'user-1', incomeInput());
    expect(a.displayId).toBe('T-000001');
    expect(a.status).toBe('manual');
    expect(a.smsBody).toBeNull();
    const b = await createTransaction(db, 'user-1', expenseInput());
    expect(b.displayId).toBe('T-000002');
    await deleteTransaction(db, 'user-1', a.id);
    const c = await createTransaction(db, 'user-1', incomeInput());
    expect(c.displayId).toBe('T-000003');
    expect(profile.next_display_txn_seq).toBe(4);
  });

  it('rejects mismatched subcategory parent', async () => {
    const { db } = createMemoryDb();
    await expect(
      createTransaction(
        db,
        'user-1',
        expenseInput({
          categoryId: 'cat-inc', // income cat with expense type fails first
        }),
      ),
    ).rejects.toThrow(/expense category/i);

    await expect(
      createTransaction(
        db,
        'user-1',
        expenseInput({
          subcategoryId: 'sub-1',
          categoryId: 'cat-inc',
        }),
      ),
    ).rejects.toThrow();
  });

  it('creates transfer and lists on both accounts', async () => {
    const { db } = createMemoryDb();
    const t = await createTransaction(db, 'user-1', {
      type: 'transfer',
      transactionDate: '2026-01-12',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 500,
      outflowAccountId: 'acct-a',
      inflowAccountId: 'acct-b',
    });
    expect(t.type).toBe('transfer');
    const listA = await listTransactionsForAccount(db, 'user-1', 'acct-a');
    const listB = await listTransactionsForAccount(db, 'user-1', 'acct-b');
    expect(listA).toHaveLength(1);
    expect(listB).toHaveLength(1);
    expect(listA[0].id).toBe(t.id);
  });

  it('getAccountLedger computes running balance for asset', async () => {
    const { db } = createMemoryDb();
    await createTransaction(db, 'user-1', incomeInput()); // +1000
    await createTransaction(db, 'user-1', expenseInput()); // -300
    const ledger = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(ledger).not.toBeNull();
    // opening 10000 + 1000 - 300 = 10700
    expect(ledger!.currentBalanceMinor).toBe(10700);
    expect(ledger!.lines).toHaveLength(2);
    expect(ledger!.lines[0].balanceAfterMinor).toBe(11000);
    expect(ledger!.lines[1].balanceAfterMinor).toBe(10700);
  });

  it('listHomeAccountMoneyData matches ledger balances in one pass', async () => {
    const { db } = createMemoryDb();
    await createTransaction(db, 'user-1', incomeInput()); // +1000
    await createTransaction(db, 'user-1', expenseInput()); // -300
    const ledger = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(ledger).not.toBeNull();
    const money = await listHomeAccountMoneyData(db, 'user-1', [
      ledger!.account,
    ]);
    expect(money.balancesById.get('acct-a')).toBe(ledger!.currentBalanceMinor);
    expect(money.periodStatLines.length).toBeGreaterThanOrEqual(2);
  });

  it('listAccountCurrentBalances skips needing period lines API shape', async () => {
    const { db } = createMemoryDb();
    await createTransaction(db, 'user-1', incomeInput());
    const ledger = await getAccountLedger(db, 'user-1', 'acct-a');
    const balances = await listAccountCurrentBalances(db, 'user-1', [
      ledger!.account,
    ]);
    expect(balances.get('acct-a')).toBe(ledger!.currentBalanceMinor);
  });

  it('getAccountLedger sets transfer counterparty name and icon meta', async () => {
    const { db } = createMemoryDb();
    await createTransaction(db, 'user-1', {
      type: 'transfer',
      transactionDate: '2026-01-12',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 500,
      outflowAccountId: 'acct-a',
      inflowAccountId: 'acct-b',
    });
    const ledgerA = await getAccountLedger(db, 'user-1', 'acct-a');
    const ledgerB = await getAccountLedger(db, 'user-1', 'acct-b');
    expect(ledgerA!.lines[0].counterpartyAccountName).toBeTruthy();
    expect(ledgerB!.lines[0].counterpartyAccountName).toBeTruthy();
    expect(ledgerA!.lines[0].counterpartyAccountName).not.toBe(
      ledgerB!.lines[0].counterpartyAccountName,
    );
    // Other account only — not the ledger you are viewing.
    expect(ledgerA!.lines[0].counterpartyAccountName).toBe(
      ledgerB!.account.name,
    );
    expect(ledgerB!.lines[0].counterpartyAccountName).toBe(
      ledgerA!.account.name,
    );
  });

  it('update keeps display_id', async () => {
    const { db } = createMemoryDb();
    const created = await createTransaction(db, 'user-1', expenseInput());
    const updated = await updateTransaction(db, 'user-1', created.id, {
      ...expenseInput(),
      expenseAmountMinor: 400,
      remarks: 'edited',
    });
    expect(updated.displayId).toBe(created.displayId);
    expect(updated.expenseAmountMinor).toBe(400);
    expect(updated.remarks).toBe('edited');
  });

  it('getTransaction returns null for missing', async () => {
    const { db } = createMemoryDb();
    expect(await getTransaction(db, 'user-1', 'nope')).toBeNull();
  });

  it('links child to original and lists reverse children', async () => {
    const { db } = createMemoryDb();
    const original = await createTransaction(db, 'user-1', expenseInput());
    const refund = await createTransaction(
      db,
      'user-1',
      expenseInput({
        expenseAmountMinor: -100,
        linkedTransactionId: original.id,
      }),
    );
    expect(refund.linkedTransactionId).toBe(original.id);
    const children = await listLinkedChildren(db, 'user-1', original.id);
    expect(children).toHaveLength(1);
    expect(children[0].id).toBe(refund.id);
  });

  it('delete original clears children links', async () => {
    const { db } = createMemoryDb();
    const original = await createTransaction(db, 'user-1', expenseInput());
    const refund = await createTransaction(
      db,
      'user-1',
      expenseInput({
        expenseAmountMinor: -50,
        linkedTransactionId: original.id,
      }),
    );
    await deleteTransaction(db, 'user-1', original.id);
    const child = await getTransaction(db, 'user-1', refund.id);
    expect(child?.linkedTransactionId).toBeNull();
  });

  it('searchTransactionsForLink filters by display id', async () => {
    const { db } = createMemoryDb();
    const original = await createTransaction(db, 'user-1', expenseInput());
    const hits = await searchTransactionsForLink(db, 'user-1', {
      query: original.displayId,
    });
    expect(hits.some((h) => h.id === original.id)).toBe(true);
  });

  it('resolveSearchPoolLimit aligns with TRANSACTION_SEARCH_POOL_LIMIT', () => {
    expect(resolveSearchPoolLimit()).toBe(TRANSACTION_SEARCH_POOL_LIMIT);
    expect(resolveSearchPoolLimit(TRANSACTION_SEARCH_POOL_LIMIT)).toBe(
      TRANSACTION_SEARCH_POOL_LIMIT,
    );
    expect(resolveSearchPoolLimit(TRANSACTION_SEARCH_POOL_LIMIT + 100)).toBe(
      TRANSACTION_SEARCH_POOL_LIMIT,
    );
    expect(resolveSearchPoolLimit(0)).toBe(1);
  });

  it('listTransactionsForSearch account scope includes older rows outside global recent', async () => {
    const { db } = createMemoryDb();
    const oldOnA = await createTransaction(
      db,
      'user-1',
      expenseInput({
        transactionDate: '2020-01-05',
        outflowAccountId: 'acct-a',
        expenseAmountMinor: 111,
      }),
    );
    // Flood recent global list with another account so old acct-a falls off.
    for (let i = 0; i < 210; i += 1) {
      await createTransaction(
        db,
        'user-1',
        expenseInput({
          transactionDate: '2026-06-01',
          outflowAccountId: 'acct-b',
          expenseAmountMinor: 100 + (i % 50),
        }),
      );
    }

    const globalRecent = await listGlobalRecentTransactions(db, 'user-1', {
      limit: 400,
    });
    expect(globalRecent.some((r) => r.id === oldOnA.id)).toBe(false);

    const accountPool = await listTransactionsForSearch(db, 'user-1', {
      accountId: 'acct-a',
    });
    expect(accountPool.some((r) => r.id === oldOnA.id)).toBe(true);
  });

  it('listTransactionsForSearch global pool honors documented limit (not 200 clamp)', async () => {
    const { db } = createMemoryDb();
    for (let i = 0; i < 250; i += 1) {
      await createTransaction(
        db,
        'user-1',
        expenseInput({
          transactionDate: '2026-03-01',
          expenseAmountMinor: 50 + (i % 40),
        }),
      );
    }
    const clampedBrowse = await listGlobalRecentTransactions(db, 'user-1', {
      limit: 400,
    });
    expect(clampedBrowse.length).toBe(200);

    const searchPool = await listTransactionsForSearch(db, 'user-1', {
      limit: TRANSACTION_SEARCH_POOL_LIMIT,
    });
    expect(searchPool.length).toBe(250);
  });

  it('persists isReconciled on update', async () => {
    const { db } = createMemoryDb();
    const created = await createTransaction(db, 'user-1', expenseInput());
    const updated = await updateTransaction(db, 'user-1', created.id, {
      ...expenseInput(),
      isReconciled: true,
    });
    expect(updated.isReconciled).toBe(true);
  });

  it('setTransactionReconciled toggles only the flag', async () => {
    const { db } = createMemoryDb();
    const created = await createTransaction(db, 'user-1', expenseInput());
    expect(created.isReconciled).toBe(false);

    const on = await setTransactionReconciled(db, 'user-1', created.id, true);
    expect(on.isReconciled).toBe(true);
    expect(on.expenseAmountMinor).toBe(created.expenseAmountMinor);

    const off = await setTransactionReconciled(db, 'user-1', created.id, false);
    expect(off.isReconciled).toBe(false);

    const same = await setTransactionReconciled(db, 'user-1', created.id, false);
    expect(same.id).toBe(created.id);
  });
});
