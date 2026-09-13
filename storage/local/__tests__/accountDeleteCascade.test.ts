/**
 * F1 — deleteAccount must actually cascade (not a source-string scan).
 * In-memory SQL stand-in; does not prove SQLite FK/CASCADE.
 */

import { deleteAccount } from '../accounts';
import { purgeAttachmentBytesByKeys } from '../attachments';
import type { AppDatabase } from '../db';

jest.mock('../attachments', () => {
  const actual = jest.requireActual('../attachments') as typeof import('../attachments');
  return {
    ...actual,
    purgeAttachmentBytesByKeys: jest.fn(async () => undefined),
  };
});

type Row = Record<string, unknown>;

function accountRow(overrides: Row): Row {
  return {
    user_id: 'user-1',
    type: 'Bank',
    opening_balance_minor: 0,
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
    ...overrides,
  };
}

function createMemoryDb() {
  const accounts: Row[] = [
    accountRow({ id: 'acc-del', name: 'Delete me', sort_order: 0 }),
    accountRow({ id: 'acc-keep', name: 'Keep me', sort_order: 1 }),
  ];
  const accountTypes: Row[] = [
    { user_id: 'user-1', name: 'Bank', is_credit_card: 0 },
  ];
  const transactions: Row[] = [
    {
      id: 'tx-exp-del',
      user_id: 'user-1',
      type: 'expense',
      outflow_account_id: 'acc-del',
      inflow_account_id: null,
      linked_transaction_id: null,
    },
    {
      id: 'tx-trf-del',
      user_id: 'user-1',
      type: 'transfer',
      outflow_account_id: 'acc-del',
      inflow_account_id: 'acc-keep',
      linked_transaction_id: null,
    },
    {
      id: 'tx-keep',
      user_id: 'user-1',
      type: 'expense',
      outflow_account_id: 'acc-keep',
      inflow_account_id: null,
      linked_transaction_id: 'tx-exp-del',
    },
  ];
  const transactionTags: Row[] = [
    { user_id: 'user-1', transaction_id: 'tx-exp-del', tag_id: 'tag-global' },
    { user_id: 'user-1', transaction_id: 'tx-keep', tag_id: 'tag-global' },
  ];
  const smsFingerprints: Row[] = [
    {
      user_id: 'user-1',
      fingerprint: 'fp-del',
      state: 'added',
      transaction_id: 'tx-exp-del',
    },
    {
      user_id: 'user-1',
      fingerprint: 'fp-keep',
      state: 'added',
      transaction_id: 'tx-keep',
    },
  ];
  const accountNotes: Row[] = [
    { id: 'note-del', user_id: 'user-1', account_id: 'acc-del' },
    { id: 'note-keep', user_id: 'user-1', account_id: 'acc-keep' },
  ];
  const accountNoteAttachments: Row[] = [
    { account_note_id: 'note-del', storage_key: 'attachments/note-del' },
    { account_note_id: 'note-keep', storage_key: 'attachments/note-keep' },
  ];
  const transactionAttachments: Row[] = [
    {
      user_id: 'user-1',
      transaction_id: 'tx-exp-del',
      storage_key: 'attachments/txn-del',
    },
    {
      user_id: 'user-1',
      transaction_id: 'tx-keep',
      storage_key: 'attachments/txn-keep',
    },
  ];
  const categories: Row[] = [
    { id: 'cat-global', user_id: 'user-1', account_id: null, name: 'Food' },
    { id: 'cat-scoped', user_id: 'user-1', account_id: 'acc-del', name: 'Pot food' },
  ];
  const subcategories: Row[] = [
    {
      id: 'sub-global',
      user_id: 'user-1',
      account_id: null,
      category_id: 'cat-global',
    },
    {
      id: 'sub-scoped',
      user_id: 'user-1',
      account_id: 'acc-del',
      category_id: 'cat-scoped',
    },
  ];
  const tags: Row[] = [
    { id: 'tag-global', user_id: 'user-1', account_id: null, name: 'Work' },
    { id: 'tag-scoped', user_id: 'user-1', account_id: 'acc-del', name: 'Pot tag' },
  ];
  const payees: Row[] = [
    { id: 'payee-global', user_id: 'user-1', account_id: null, name: 'Cafe' },
    { id: 'payee-scoped', user_id: 'user-1', account_id: 'acc-del', name: 'Pot cafe' },
  ];
  const payeeAliases: Row[] = [
    { id: 'al-global', user_id: 'user-1', payee_id: 'payee-global', alias: 'APL' },
    { id: 'al-scoped', user_id: 'user-1', payee_id: 'payee-scoped', alias: 'POT' },
  ];
  const paymentModes: Row[] = [
    { id: 'mode-global', user_id: 'user-1', account_id: null, name: 'UPI' },
    { id: 'mode-scoped', user_id: 'user-1', account_id: 'acc-del', name: 'Pot UPI' },
  ];
  const cashbackRates: Row[] = [
    { id: 'rate-scoped', user_id: 'user-1', account_id: 'acc-del', percent_bp: 100 },
    { id: 'rate-keep', user_id: 'user-1', account_id: 'acc-keep', percent_bp: 200 },
  ];
  const budgets: Row[] = [
    { id: 'bud-scoped', user_id: 'user-1', category_id: 'cat-scoped' },
    { id: 'bud-global', user_id: 'user-1', category_id: 'cat-global' },
  ];
  const recurringTemplates: Row[] = [
    {
      id: 'tpl-del',
      user_id: 'user-1',
      is_active: 1,
      outflow_account_id: 'acc-del',
      inflow_account_id: null,
    },
    {
      id: 'tpl-keep',
      user_id: 'user-1',
      is_active: 1,
      outflow_account_id: 'acc-keep',
      inflow_account_id: null,
    },
  ];

  let inTxn = false;

  const txTouches = (row: Row, userId: string, accountId: string): boolean =>
    row.user_id === userId &&
    (row.outflow_account_id === accountId || row.inflow_account_id === accountId);

  const db = {
    isInTransactionSync: () => inTxn,
    async execAsync(sql: string) {
      if (sql === 'BEGIN IMMEDIATE') inTxn = true;
      if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM account_note_attachments')) {
        const [userId, accountId] = params as [string, string];
        const noteIds = new Set(
          accountNotes
            .filter((n) => n.user_id === userId && n.account_id === accountId)
            .map((n) => n.id),
        );
        return accountNoteAttachments
          .filter((a) => noteIds.has(a.account_note_id))
          .map((a) => ({ storage_key: a.storage_key })) as T[];
      }
      if (sql.includes('FROM transaction_attachments')) {
        const [userId, accountId] = params as [string, string, string];
        const txIds = new Set(
          transactions.filter((t) => txTouches(t, userId, accountId)).map((t) => t.id),
        );
        return transactionAttachments
          .filter(
            (a) =>
              a.user_id === userId && txIds.has(a.transaction_id),
          )
          .map((a) => ({ storage_key: a.storage_key })) as T[];
      }
      throw new Error(`Unhandled getAllAsync SQL in mock: ${sql}`);
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM account_types') && !sql.includes('FROM accounts')) {
        const [userId, name] = params as [string, string];
        const row = accountTypes.find(
          (t) => t.user_id === userId && t.name === name,
        );
        return (row as T) ?? null;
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
      throw new Error(`Unhandled getFirstAsync SQL in mock: ${sql}`);
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.includes('SET linked_transaction_id = NULL')) {
        const [, userId, , accountId] = params as [string, string, string, string];
        const doomed = new Set(
          transactions.filter((t) => txTouches(t, userId, accountId)).map((t) => t.id),
        );
        for (const row of transactions) {
          if (
            row.user_id === userId &&
            doomed.has(row.linked_transaction_id as string)
          ) {
            row.linked_transaction_id = null;
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM transaction_tags')) {
        const [userId, , accountId] = params as [string, string, string];
        const doomed = new Set(
          transactions.filter((t) => txTouches(t, userId, accountId)).map((t) => t.id),
        );
        for (let i = transactionTags.length - 1; i >= 0; i -= 1) {
          const row = transactionTags[i]!;
          if (row.user_id === userId && doomed.has(row.transaction_id)) {
            transactionTags.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM sms_fingerprint_state')) {
        const [userId, , accountId] = params as [string, string, string];
        const doomed = new Set(
          transactions.filter((t) => txTouches(t, userId, accountId)).map((t) => t.id),
        );
        for (let i = smsFingerprints.length - 1; i >= 0; i -= 1) {
          const row = smsFingerprints[i]!;
          if (
            row.user_id === userId &&
            row.state === 'added' &&
            doomed.has(row.transaction_id)
          ) {
            smsFingerprints.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM transactions')) {
        const [userId, accountId] = params as [string, string];
        for (let i = transactions.length - 1; i >= 0; i -= 1) {
          if (txTouches(transactions[i]!, userId, accountId)) {
            transactions.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM budgets')) {
        const [userId, accountId] = params as [string, string, string];
        const scopedCats = new Set(
          categories
            .filter((c) => c.account_id === accountId && c.user_id === userId)
            .map((c) => c.id),
        );
        for (let i = budgets.length - 1; i >= 0; i -= 1) {
          const row = budgets[i]!;
          if (row.user_id === userId && scopedCats.has(row.category_id)) {
            budgets.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM subcategories')) {
        const [accountId, userId] = params as [string, string];
        for (let i = subcategories.length - 1; i >= 0; i -= 1) {
          const row = subcategories[i]!;
          if (row.account_id === accountId && row.user_id === userId) {
            subcategories.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM categories')) {
        const [accountId, userId] = params as [string, string];
        for (let i = categories.length - 1; i >= 0; i -= 1) {
          const row = categories[i]!;
          if (row.account_id === accountId && row.user_id === userId) {
            categories.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM tags')) {
        const [accountId, userId] = params as [string, string];
        for (let i = tags.length - 1; i >= 0; i -= 1) {
          const row = tags[i]!;
          if (row.account_id === accountId && row.user_id === userId) {
            tags.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM payee_aliases')) {
        const [userId, , accountId] = params as [string, string, string];
        const doomed = new Set(
          payees
            .filter((p) => p.user_id === userId && p.account_id === accountId)
            .map((p) => p.id),
        );
        for (let i = payeeAliases.length - 1; i >= 0; i -= 1) {
          const row = payeeAliases[i]!;
          if (row.user_id === userId && doomed.has(row.payee_id)) {
            payeeAliases.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM payees')) {
        const [accountId, userId] = params as [string, string];
        for (let i = payees.length - 1; i >= 0; i -= 1) {
          const row = payees[i]!;
          if (row.account_id === accountId && row.user_id === userId) {
            payees.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM payment_modes')) {
        const [accountId, userId] = params as [string, string];
        for (let i = paymentModes.length - 1; i >= 0; i -= 1) {
          const row = paymentModes[i]!;
          if (row.account_id === accountId && row.user_id === userId) {
            paymentModes.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM cashback_rates')) {
        const [accountId, userId] = params as [string, string];
        for (let i = cashbackRates.length - 1; i >= 0; i -= 1) {
          const row = cashbackRates[i]!;
          if (row.account_id === accountId && row.user_id === userId) {
            cashbackRates.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (
        sql.includes('UPDATE recurring_templates') &&
        sql.includes('is_active = 0')
      ) {
        const [, , , userId, accountId] = params as [
          string,
          string,
          string,
          string,
          string,
        ];
        for (const row of recurringTemplates) {
          if (
            row.user_id === userId &&
            (row.outflow_account_id === accountId ||
              row.inflow_account_id === accountId)
          ) {
            row.is_active = 0;
            if (row.outflow_account_id === accountId) row.outflow_account_id = null;
            if (row.inflow_account_id === accountId) row.inflow_account_id = null;
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM accounts')) {
        const [accountId, userId] = params as [string, string];
        const idx = accounts.findIndex(
          (a) => a.id === accountId && a.user_id === userId,
        );
        if (idx < 0) return { changes: 0, lastInsertRowId: 0 };
        accounts.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }
      throw new Error(`Unhandled runAsync SQL in mock: ${sql}`);
    },
  };

  return {
    db: db as unknown as AppDatabase,
    accounts,
    transactions,
    transactionTags,
    smsFingerprints,
    categories,
    subcategories,
    tags,
    payees,
    payeeAliases,
    paymentModes,
    cashbackRates,
    budgets,
    recurringTemplates,
  };
}

const purgeMock = purgeAttachmentBytesByKeys as jest.MockedFunction<
  typeof purgeAttachmentBytesByKeys
>;

describe('deleteAccount cascade', () => {
  beforeEach(() => {
    purgeMock.mockClear();
  });

  it('deletes txs that touch the pot, pauses templates, drops scoped masters, keeps the other account', async () => {
    const store = createMemoryDb();

    await deleteAccount(store.db, 'user-1', 'acc-del');

    expect(store.accounts.map((a) => a.id)).toEqual(['acc-keep']);
    expect(store.transactions.map((t) => t.id)).toEqual(['tx-keep']);
    expect(store.transactions[0]!.linked_transaction_id).toBeNull();
    expect(store.transactionTags.map((t) => t.transaction_id)).toEqual(['tx-keep']);
    expect(store.smsFingerprints.map((f) => f.fingerprint)).toEqual(['fp-keep']);

    expect(store.categories.map((c) => c.id)).toEqual(['cat-global']);
    expect(store.subcategories.map((s) => s.id)).toEqual(['sub-global']);
    expect(store.tags.map((t) => t.id)).toEqual(['tag-global']);
    expect(store.payees.map((p) => p.id)).toEqual(['payee-global']);
    expect(store.payeeAliases.map((a) => a.id)).toEqual(['al-global']);
    expect(store.paymentModes.map((m) => m.id)).toEqual(['mode-global']);
    expect(store.cashbackRates.map((r) => r.id)).toEqual(['rate-keep']);
    expect(store.budgets.map((b) => b.id)).toEqual(['bud-global']);

    const paused = store.recurringTemplates.find((t) => t.id === 'tpl-del');
    expect(paused).toMatchObject({
      is_active: 0,
      outflow_account_id: null,
      inflow_account_id: null,
    });
    const keptTpl = store.recurringTemplates.find((t) => t.id === 'tpl-keep');
    expect(keptTpl).toMatchObject({
      is_active: 1,
      outflow_account_id: 'acc-keep',
    });

    expect(purgeMock).toHaveBeenCalledTimes(1);
    expect(purgeMock.mock.calls[0]![0]).toEqual([
      'attachments/note-del',
      'attachments/txn-del',
    ]);
  });
});
