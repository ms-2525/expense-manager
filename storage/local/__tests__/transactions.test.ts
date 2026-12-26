import { TX_ORDER, TX_ORDER_RECENT } from '../transactionTypes';
import {
  countUserTransactions,
  createTransaction,
  deleteTransaction,
  displayAmountForAccount,
  enrichTransactionsAsGlobalRecent,
  formatDisplayTxnId,
  getAccountLedger,
  getBalanceAfterForAccountTransaction,
  getTransaction,
  getTransactionDetailRunningBalances,
  getTransactionIdByDisplayId,
  listAccountBalancesAndLastDates,
  listAccountCurrentBalances,
  listAccountPeriodStatLines,
  listAllTransactions,
  listDistinctRemarksForAccountAndCategory,
  listGlobalDayTotalsForIsoDates,
  listGlobalRecentTransactions,
  listHomeAccountMoneyData,
  listLinkedChildren,
  listTransactionsForSearch,
  listTransactionsForSmsDuplicateCheck,
  peekNextDisplayTxnId,
  listTransactionsForAccount,
  setTransactionReconciled,
  transactionInputSchema,
  transactionStatusLabel,
  transactionToLedgerDelta,
  updateTransaction,
  updateTransactionsCashbackPercentBp,
  type TransactionInput,
} from '../transactions';
import * as smsHelper from '../smsHelper';
import type { AppDatabase } from '../db';
import { ARCHIVED_ACCOUNT_CLOSED_MESSAGE } from '@/domain/accounts';
import { ledgerSignedCashbackMinor } from '@/domain/money';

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

/** Same key order as TX_ORDER / sortLedgerInputs (null time before timed). */
function compareLedgerAsc(a: Row, b: Row): number {
  const dateA = String(a.transaction_date);
  const dateB = String(b.transaction_date);
  if (dateA < dateB) return -1;
  if (dateA > dateB) return 1;
  const timeA =
    a.transaction_time == null || a.transaction_time === ''
      ? ''
      : String(a.transaction_time);
  const timeB =
    b.transaction_time == null || b.transaction_time === ''
      ? ''
      : String(b.transaction_time);
  if (timeA < timeB) return -1;
  if (timeA > timeB) return 1;
  const keyA = Number(a.sort_key);
  const keyB = Number(b.sort_key);
  if (keyA !== keyB) return keyA - keyB;
  return String(a.created_at).localeCompare(String(b.created_at));
}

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
    {
      id: 'acct-archived',
      user_id: 'user-1',
      name: 'Old bank',
      type: 'Bank',
      opening_balance_minor: 0,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      color_hex: null,
      icon: null,
      sort_order: 3,
      is_archived: 1,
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
      is_investment: 0,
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
      is_investment: 0,
      icon: '🍔',
      sort_order: 0,
    },
    {
      id: 'cat-inv',
      user_id: 'user-1',
      name: 'Mutual funds',
      kind: 'expense',
      account_id: null,
      is_system: 0,
      is_investment: 1,
      icon: '📈',
      sort_order: 1,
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
    {
      id: 'sub-inc',
      user_id: 'user-1',
      category_id: 'cat-inc',
      name: 'Bonus part',
      account_id: null,
      icon: null,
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
        // loadTagIdsForMany: userId + IN (ids)
        if (sql.includes('transaction_id IN')) {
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
        // loadTagIds: transactionId, userId → tag_id rows
        const [txId, userId] = params as [string, string];
        return transactionTags
          .filter(
            (tt) =>
              tt.transaction_id === txId && tt.user_id === userId,
          )
          .map((tt) => ({ tag_id: tt.tag_id })) as T[];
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
            is_archived: a.is_archived ?? 0,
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
            is_investment: c.is_investment ?? 0,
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
      // Remarks suggestions (must run before outflow_account_id account-list branch).
      if (
        sql.includes('FROM transactions') &&
        (sql.includes('trim(remarks)') || sql.includes('GROUP BY lower'))
      ) {
        const [userId, categoryId, accountId] = params as [
          string,
          string,
          string,
        ];
        const seen = new Set<string>();
        const out: { remarks: string }[] = [];
        const candidates = transactions
          .filter(
            (t) =>
              t.user_id === userId &&
              t.category_id === categoryId &&
              t.remarks != null &&
              String(t.remarks).trim() !== '' &&
              (t.outflow_account_id === accountId ||
                t.inflow_account_id === accountId),
          )
          .sort((a, b) =>
            String(b.updated_at).localeCompare(String(a.updated_at)),
          );
        for (const t of candidates) {
          const text = String(t.remarks).trim();
          const key = text.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ remarks: text });
        }
        return out as T[];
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
          .sort(compareLedgerAsc) as T[];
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
          .sort(compareLedgerAsc) as T[];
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
      if (
        sql.includes('FROM transactions') &&
        sql.includes('transaction_date >= ?')
      ) {
        const [userId, startDate] = params as [string, string];
        return transactions
          .filter(
            (t) =>
              t.user_id === userId &&
              String(t.transaction_date) >= startDate,
          )
          .sort((a, b) =>
            String(a.transaction_date).localeCompare(
              String(b.transaction_date),
            ),
          )
          .map((t) => ({
            transaction_date: t.transaction_date,
            type: t.type,
            income_amount_minor: t.income_amount_minor,
            expense_amount_minor: t.expense_amount_minor,
            transfer_amount_minor: t.transfer_amount_minor,
            outflow_account_id: t.outflow_account_id,
            inflow_account_id: t.inflow_account_id,
          })) as T[];
      }
      if (sql.includes('FROM transaction_attachments')) {
        return [] as T[];
      }
      if (sql.includes('FROM transactions') && sql.includes('LIMIT')) {
        const userId = params[0] as string;
        const limit = (params[1] as number) ?? 200;
        const offset = (params[2] as number) ?? 0;
        return transactions
          .filter((t) => t.user_id === userId)
          .sort((a, b) => -compareLedgerAsc(a, b))
          .slice(offset, offset + limit) as T[];
      }
      // Note: do not use includes('WHERE id') — it matches "WHERE user_id" as a substring.
      if (
        sql.includes('FROM transactions') &&
        !sql.includes('WHERE id =')
      ) {
        const [userId] = params as [string];
        const rows = transactions.filter((t) => t.user_id === userId);
        const ordered = rows.sort(compareLedgerAsc);
        if (sql.includes('transaction_date DESC')) {
          return [...ordered].reverse() as T[];
        }
        return ordered as T[];
      }
      return [] as T[];
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('COUNT(*)') && sql.includes('FROM transactions')) {
        const [userId] = params as [string];
        return {
          n: transactions.filter((t) => t.user_id === userId).length,
        } as T;
      }
      // getTransactionIdByDisplayId only — do not match full TX_SELECT (also has display_id).
      if (
        sql.includes('FROM transactions') &&
        sql.includes('display_id = ?')
      ) {
        const [userId, displayId] = params as [string, string];
        const row = transactions.find(
          (t) =>
            t.user_id === userId && t.display_id === displayId,
        );
        return row ? ({ id: row.id } as T) : null;
      }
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
      if (sql.includes('FROM transactions') && sql.includes('WHERE id =')) {
        // getTransaction / linked existence — not "WHERE user_id"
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
          cashbackRateSet,
          rewardPointValuePaise,
          linkedTransactionId,
          isReconciled,
          status,
          smsBody,
          recurringTemplateId,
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
          cashback_rate_set: cashbackRateSet,
          reward_point_value_paise: rewardPointValuePaise,
          linked_transaction_id: linkedTransactionId,
          is_reconciled: isReconciled,
          status: status ?? 'manual',
          sms_body: smsBody ?? null,
          recurring_template_id: recurringTemplateId ?? null,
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
        row.cashback_rate_set = params[15];
        row.reward_point_value_paise = params[16];
        row.linked_transaction_id = params[17];
        row.is_reconciled = params[18];
        row.updated_at = params[19];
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
      if (sql.includes('SET cashback_percent_bp') && sql.includes('WHERE id')) {
        const [percentBp, rewardPointValuePaise, updatedAt, txId, userId] =
          params as [number, number, string, string, string];
        const row = transactions.find(
          (t) => t.id === txId && t.user_id === userId,
        );
        if (!row || row.type === 'transfer') {
          return { changes: 0, lastInsertRowId: 0 };
        }
        row.cashback_percent_bp = percentBp;
        row.cashback_rate_set = 1;
        row.reward_point_value_paise = rewardPointValuePaise;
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
      if (sql.startsWith('DELETE FROM sms_fingerprint_state')) {
        return { changes: 0, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return {
    db: db as unknown as AppDatabase,
    transactions,
    profile,
    accounts,
  };
}

const incomeInput = (partial?: Partial<TransactionInput>): TransactionInput => ({
  type: 'income',
  transactionDate: '2026-01-10',
  incomeAmountMinor: 1000,
  expenseAmountMinor: 0,
  transferAmountMinor: 0,
  inflowAccountId: 'acct-a',
  outflowAccountId: null,
  categoryId: 'cat-inc',
  ...partial,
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

describe('ledger SQL order', () => {
  it('recent list is the reverse of ledger order including clock time', () => {
    expect(TX_ORDER).toContain('transaction_time ASC');
    expect(TX_ORDER_RECENT).toContain('transaction_time DESC');
    expect(TX_ORDER_RECENT).toContain(
      'CASE WHEN transaction_time IS NULL THEN 0 ELSE 1 END DESC',
    );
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
    expect(ledgerA!.lines[0].counterpartyAccountArchived).toBe(false);
    expect(ledgerB!.lines[0].counterpartyAccountArchived).toBe(false);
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

  it('edit then delete recomputes ledger and Home balances (no leftover row)', async () => {
    const { db } = createMemoryDb();
    await createTransaction(db, 'user-1', incomeInput());
    const spend = await createTransaction(db, 'user-1', expenseInput());

    const afterCreate = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(afterCreate!.currentBalanceMinor).toBe(10_700);

    await updateTransaction(db, 'user-1', spend.id, {
      ...expenseInput(),
      expenseAmountMinor: 400,
    });
    const afterEdit = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(afterEdit!.currentBalanceMinor).toBe(10_600);
    expect(afterEdit!.lines).toHaveLength(2);

    const homeAfterEdit = await listHomeAccountMoneyData(db, 'user-1', [
      afterEdit!.account,
    ]);
    expect(homeAfterEdit.balancesById.get('acct-a')).toBe(10_600);

    await deleteTransaction(db, 'user-1', spend.id);
    const afterDeleteSpend = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(afterDeleteSpend!.currentBalanceMinor).toBe(11_000);
    expect(afterDeleteSpend!.lines).toHaveLength(1);
    expect(await getTransaction(db, 'user-1', spend.id)).toBeNull();

    const remaining = afterDeleteSpend!.lines[0]!;
    await deleteTransaction(db, 'user-1', remaining.id);
    const emptied = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(emptied!.currentBalanceMinor).toBe(10_000);
    expect(emptied!.lines).toHaveLength(0);

    const homeEmpty = await listHomeAccountMoneyData(db, 'user-1', [
      emptied!.account,
    ]);
    expect(homeEmpty.balancesById.get('acct-a')).toBe(10_000);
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
      limit: 200,
    });
    expect(globalRecent.some((r) => r.id === oldOnA.id)).toBe(false);

    const accountPool = await listTransactionsForSearch(db, 'user-1', {
      accountId: 'acct-a',
    });
    expect(accountPool.some((r) => r.id === oldOnA.id)).toBe(true);
  });

  it('listGlobalRecentTransactions has no 200 cap and offsets past 200', async () => {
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
    const allBrowse = await listGlobalRecentTransactions(db, 'user-1', {
      limit: 400,
    });
    expect(allBrowse.length).toBe(250);

    const beyond200 = await listGlobalRecentTransactions(db, 'user-1', {
      limit: 50,
      offset: 200,
    });
    expect(beyond200.length).toBe(50);

    const searchPool = await listTransactionsForSearch(db, 'user-1');
    expect(searchPool.length).toBe(250);
  });

  it('listTransactionsForSearch global pool includes old rows', async () => {
    const { db } = createMemoryDb();
    const old = await createTransaction(
      db,
      'user-1',
      expenseInput({
        transactionDate: '2019-01-01',
        expenseAmountMinor: 77,
      }),
    );
    for (let i = 0; i < 5; i += 1) {
      await createTransaction(
        db,
        'user-1',
        expenseInput({
          transactionDate: `2026-03-0${i + 1}`,
          expenseAmountMinor: 50 + i,
        }),
      );
    }
    const pool = await listTransactionsForSearch(db, 'user-1');
    expect(pool).toHaveLength(6);
    expect(pool.some((r) => r.id === old.id)).toBe(true);
  });

  it('one-account Search signs transfers; unscoped Search stays unsigned', async () => {
    const { db } = createMemoryDb();
    await createTransaction(db, 'user-1', {
      type: 'transfer',
      transactionDate: '2026-01-12',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 5000,
      outflowAccountId: 'acct-a',
      inflowAccountId: 'acct-b',
    });
    const scoped = await listTransactionsForSearch(db, 'user-1', {
      accountId: 'acct-a',
    });
    expect(scoped).toHaveLength(1);
    expect(scoped[0]!.amountMinor).toBe(-5000);

    const unscoped = await listTransactionsForSearch(db, 'user-1');
    expect(unscoped[0]!.amountMinor).toBe(5000);
  });

  it('listGlobalDayTotalsForIsoDates carries investment flags', async () => {
    const { db } = createMemoryDb();
    await createTransaction(
      db,
      'user-1',
      expenseInput({
        categoryId: 'cat-inv',
        expenseAmountMinor: 800,
        transactionDate: '2026-03-10',
      }),
    );
    const totals = await listGlobalDayTotalsForIsoDates(db, 'user-1', [
      '2026-03-10',
    ]);
    expect(totals.get('2026-03-10')?.investmentCount).toBe(1);
    expect(totals.get('2026-03-10')?.expenseCount).toBe(0);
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

  it('setTransactionReconciled refuses a closed pot', async () => {
    const { db, accounts } = createMemoryDb();
    const created = await createTransaction(db, 'user-1', expenseInput());
    const acct = accounts.find((a) => a.id === 'acct-a');
    if (acct) acct.is_archived = 1;
    await expect(
      setTransactionReconciled(db, 'user-1', created.id, true),
    ).rejects.toThrow(ARCHIVED_ACCOUNT_CLOSED_MESSAGE);
    expect((await getTransaction(db, 'user-1', created.id))?.isReconciled).toBe(
      false,
    );
  });
});

describe('hand reconciled tick on account lists and Home', () => {
  async function bothAccounts(db: AppDatabase) {
    const ledgerA = await getAccountLedger(db, 'user-1', 'acct-a');
    const ledgerB = await getAccountLedger(db, 'user-1', 'acct-b');
    const ledgerCard = await getAccountLedger(db, 'user-1', 'card-c');
    if (!ledgerA || !ledgerB || !ledgerCard) {
      throw new Error('expected acct-a, acct-b, and card-c');
    }
    return { ledgerA, ledgerB, ledgerCard };
  }

  function showsTick(
    ledger: { lines: { id: string; isReconciled: boolean }[] },
    id: string,
  ): boolean {
    const line = ledger.lines.find((row) => row.id === id);
    if (!line) return false;
    return line.isReconciled;
  }

  it.each([
    ['income', () => incomeInput()],
    ['expense', () => expenseInput()],
  ] as const)(
    '%s tick shows on that account list and untick removes it',
    async (_kind, input) => {
      const { db } = createMemoryDb();
      const created = await createTransaction(db, 'user-1', input());
      const before = await bothAccounts(db);
      expect(showsTick(before.ledgerA, created.id)).toBe(false);
      expect(before.ledgerB.lines.some((row) => row.id === created.id)).toBe(
        false,
      );

      await setTransactionReconciled(db, 'user-1', created.id, true);
      const on = await bothAccounts(db);
      expect(showsTick(on.ledgerA, created.id)).toBe(true);
      expect(on.ledgerB.lines.some((row) => row.id === created.id)).toBe(false);

      const searchA = await listTransactionsForSearch(db, 'user-1', {
        accountId: 'acct-a',
      });
      const searchAll = await listTransactionsForSearch(db, 'user-1');
      expect(searchA.find((row) => row.id === created.id)?.isReconciled).toBe(
        true,
      );
      expect(searchAll.filter((row) => row.id === created.id)).toHaveLength(1);
      expect(searchAll.find((row) => row.id === created.id)?.isReconciled).toBe(
        true,
      );

      await setTransactionReconciled(db, 'user-1', created.id, false);
      const off = await bothAccounts(db);
      expect(showsTick(off.ledgerA, created.id)).toBe(false);
      expect(off.ledgerA.lines).toHaveLength(1);
      const searchOff = await listTransactionsForSearch(db, 'user-1', {
        accountId: 'acct-a',
      });
      expect(searchOff.find((row) => row.id === created.id)?.isReconciled).toBe(
        false,
      );
    },
  );

  it('transfer tick shows on both account lists and untick removes it on both', async () => {
    const { db } = createMemoryDb();
    const transfer = await createTransaction(db, 'user-1', {
      type: 'transfer',
      transactionDate: '2026-01-12',
      transactionTime: '10:00',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 500,
      outflowAccountId: 'acct-a',
      inflowAccountId: 'acct-b',
    });
    const laterOnA = await createTransaction(
      db,
      'user-1',
      expenseInput({
        transactionDate: '2026-01-13',
        expenseAmountMinor: 40,
      }),
    );

    await setTransactionReconciled(db, 'user-1', transfer.id, true);
    const on = await bothAccounts(db);
    expect(showsTick(on.ledgerA, transfer.id)).toBe(true);
    expect(showsTick(on.ledgerB, transfer.id)).toBe(true);
    expect(on.ledgerCard.lines.some((row) => row.id === transfer.id)).toBe(
      false,
    );
    expect(showsTick(on.ledgerA, laterOnA.id)).toBe(false);

    const searchAll = await listTransactionsForSearch(db, 'user-1');
    expect(searchAll.filter((row) => row.id === transfer.id)).toHaveLength(1);
    expect(searchAll.find((row) => row.id === transfer.id)?.isReconciled).toBe(
      true,
    );
    const searchB = await listTransactionsForSearch(db, 'user-1', {
      accountId: 'acct-b',
    });
    expect(searchB.map((row) => row.id)).toEqual([transfer.id]);
    expect(searchB[0]!.isReconciled).toBe(true);

    const moneyOn = await listHomeAccountMoneyData(db, 'user-1', [
      on.ledgerA.account,
      on.ledgerB.account,
      on.ledgerCard.account,
    ]);
    // A's newest line is the unticked expense. B's newest line is the transfer.
    expect(moneyOn.lastTxnReconciledById.get('acct-a')).toBe(false);
    expect(moneyOn.lastTxnReconciledById.get('acct-b')).toBe(true);
    expect(moneyOn.lastTxnReconciledById.has('card-c')).toBe(false);

    await setTransactionReconciled(db, 'user-1', transfer.id, false);
    const off = await bothAccounts(db);
    expect(showsTick(off.ledgerA, transfer.id)).toBe(false);
    expect(showsTick(off.ledgerB, transfer.id)).toBe(false);
    expect(off.ledgerA.lines).toHaveLength(2);
    expect(off.ledgerB.lines).toHaveLength(1);

    const moneyOff = await listHomeAccountMoneyData(db, 'user-1', [
      off.ledgerA.account,
      off.ledgerB.account,
    ]);
    expect(moneyOff.lastTxnReconciledById.get('acct-a')).toBe(false);
    expect(moneyOff.lastTxnReconciledById.get('acct-b')).toBe(false);
  });

  it.each([
    {
      name: 'later clock time wins even when it was saved first',
      first: { transactionTime: '18:00' as string | null, tick: true },
      second: { transactionTime: '09:00' as string | null, tick: false },
      homeTick: true,
    },
    {
      name: 'an earlier reconciled line does not light Home',
      first: { transactionTime: '18:00' as string | null, tick: false },
      second: { transactionTime: '09:00' as string | null, tick: true },
      homeTick: false,
    },
    {
      name: 'a timed line is newer than a blank time',
      first: { transactionTime: '18:00' as string | null, tick: false },
      second: { transactionTime: null, tick: true },
      homeTick: false,
    },
    {
      name: 'a ticked timed line is newer than a blank time',
      first: { transactionTime: '18:00' as string | null, tick: true },
      second: { transactionTime: null, tick: false },
      homeTick: true,
    },
  ])('Home last-transaction tick: $name', async ({ first, second, homeTick }) => {
    const { db } = createMemoryDb();
    const savedFirst = await createTransaction(
      db,
      'user-1',
      expenseInput({
        transactionDate: '2026-02-01',
        transactionTime: first.transactionTime,
        expenseAmountMinor: 20,
      }),
    );
    const savedSecond = await createTransaction(
      db,
      'user-1',
      expenseInput({
        transactionDate: '2026-02-01',
        transactionTime: second.transactionTime,
        expenseAmountMinor: 10,
      }),
    );
    await setTransactionReconciled(db, 'user-1', savedFirst.id, first.tick);
    await setTransactionReconciled(db, 'user-1', savedSecond.id, second.tick);

    const { ledgerA, ledgerB } = await bothAccounts(db);
    expect(showsTick(ledgerA, savedFirst.id)).toBe(first.tick);
    expect(showsTick(ledgerA, savedSecond.id)).toBe(second.tick);
    const money = await listHomeAccountMoneyData(db, 'user-1', [
      ledgerA.account,
      ledgerB.account,
    ]);
    expect(money.lastTxnReconciledById.get('acct-a')).toBe(homeTick);
    expect(money.lastTxnReconciledById.has('acct-b')).toBe(false);
  });

  it.each([
    [false, true, true],
    [true, false, false],
  ] as const)(
    'same clock time: first tick %s, later sort key tick %s → Home %s',
    async (firstTick, secondTick, homeTick) => {
      const { db } = createMemoryDb();
      const first = await createTransaction(
        db,
        'user-1',
        expenseInput({
          transactionDate: '2026-02-02',
          transactionTime: '12:00',
          expenseAmountMinor: 10,
        }),
      );
      const second = await createTransaction(
        db,
        'user-1',
        expenseInput({
          transactionDate: '2026-02-02',
          transactionTime: '12:00',
          expenseAmountMinor: 20,
        }),
      );
      await setTransactionReconciled(db, 'user-1', first.id, firstTick);
      await setTransactionReconciled(db, 'user-1', second.id, secondTick);
      const { ledgerA, ledgerB } = await bothAccounts(db);
      const money = await listHomeAccountMoneyData(db, 'user-1', [
        ledgerA.account,
        ledgerB.account,
      ]);
      expect(money.lastTxnReconciledById.get('acct-a')).toBe(homeTick);
      expect(showsTick(ledgerA, first.id)).toBe(firstTick);
      expect(showsTick(ledgerA, second.id)).toBe(secondTick);
    },
  );

  it('an account with no transactions has no Home tick', async () => {
    const { db } = createMemoryDb();
    const { ledgerA, ledgerB, ledgerCard } = await bothAccounts(db);
    expect(ledgerA.lines).toHaveLength(0);
    const money = await listHomeAccountMoneyData(db, 'user-1', [
      ledgerA.account,
      ledgerB.account,
      ledgerCard.account,
    ]);
    expect(money.lastTxnReconciledById.size).toBe(0);
    expect(
      await listHomeAccountMoneyData(db, 'user-1', []),
    ).toMatchObject({ lastTxnReconciledById: new Map() });
  });
});

/**
 * Pre-split coverage belt — pure helpers + public APIs not covered above.
 * Goal: same green suite after file-split of transactions.ts (R3).
 */
describe('transaction pure helpers', () => {
  it('transactionStatusLabel covers all statuses', () => {
    expect(transactionStatusLabel('manual')).toBe('Manual');
    expect(transactionStatusLabel('sms')).toBe('SMS');
    expect(transactionStatusLabel('recurring')).toBe('Recurring');
    expect(transactionStatusLabel('excel_import')).toBe('Excel Import');
  });

  it('formatDisplayTxnId rejects non-positive sequences', () => {
    expect(() => formatDisplayTxnId(0)).toThrow(/Invalid transaction sequence/);
    expect(() => formatDisplayTxnId(-1)).toThrow(/Invalid transaction sequence/);
    expect(() => formatDisplayTxnId(1.5)).toThrow(/Invalid transaction sequence/);
  });

  it('displayAmountForAccount signs income expense and transfer legs', () => {
    const income = {
      type: 'income' as const,
      incomeAmountMinor: 500,
      expenseAmountMinor: 0,
      transferAmountMinor: 0,
      outflowAccountId: null,
      inflowAccountId: 'acct-a',
    };
    expect(displayAmountForAccount(income, 'acct-a')).toBe(500);

    const expense = {
      type: 'expense' as const,
      incomeAmountMinor: 0,
      expenseAmountMinor: 300,
      transferAmountMinor: 0,
      outflowAccountId: 'acct-a',
      inflowAccountId: null,
    };
    expect(displayAmountForAccount(expense, 'acct-a')).toBe(-300);

    const transfer = {
      type: 'transfer' as const,
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 200,
      outflowAccountId: 'acct-a',
      inflowAccountId: 'acct-b',
    };
    expect(displayAmountForAccount(transfer, 'acct-a')).toBe(-200);
    expect(displayAmountForAccount(transfer, 'acct-b')).toBe(200);
  });

  it('transactionToLedgerDelta maps fields used by running balance', async () => {
    const { db } = createMemoryDb();
    const created = await createTransaction(db, 'user-1', expenseInput());
    const delta = transactionToLedgerDelta(created);
    expect(delta).toMatchObject({
      id: created.id,
      type: 'expense',
      expenseAmountMinor: 300,
      outflowAccountId: 'acct-a',
      sortKey: created.sortKey,
    });
  });
});

describe('transactionInputSchema extra matrix', () => {
  it('rejects invalid ISO date storage', () => {
    const r = transactionInputSchema.safeParse({
      type: 'expense',
      transactionDate: '11-01-2026',
      incomeAmountMinor: 0,
      expenseAmountMinor: 100,
      transferAmountMinor: 0,
      outflowAccountId: 'a',
      categoryId: 'c',
    });
    expect(r.success).toBe(false);
  });

  it('rejects expense without outflow account', () => {
    const r = transactionInputSchema.safeParse({
      type: 'expense',
      transactionDate: '2026-01-10',
      incomeAmountMinor: 0,
      expenseAmountMinor: 100,
      transferAmountMinor: 0,
      outflowAccountId: null,
      categoryId: 'c',
    });
    expect(r.success).toBe(false);
  });

  it('rejects income without inflow account', () => {
    const r = transactionInputSchema.safeParse({
      type: 'income',
      transactionDate: '2026-01-10',
      incomeAmountMinor: 100,
      expenseAmountMinor: 0,
      transferAmountMinor: 0,
      inflowAccountId: null,
      categoryId: 'c',
    });
    expect(r.success).toBe(false);
  });
});

describe('transactions coverage belt (pre-split)', () => {
  it('peekNextDisplayTxnId does not consume sequence', async () => {
    const { db, profile } = createMemoryDb();
    expect(await peekNextDisplayTxnId(db, 'user-1')).toBe('T-000001');
    expect(profile.next_display_txn_seq).toBe(1);
    await createTransaction(db, 'user-1', expenseInput());
    expect(await peekNextDisplayTxnId(db, 'user-1')).toBe('T-000002');
  });

  it('persists tags payment mode payee cashback and subcategory', async () => {
    const { db } = createMemoryDb();
    const created = await createTransaction(
      db,
      'user-1',
      expenseInput({
        subcategoryId: 'sub-1',
        paymentModeId: 'mode-1',
        payeeId: 'payee-1',
        cashbackPercentBp: 500,
        tagIds: ['tag-1'],
        remarks: '  lunch  ',
        transactionTime: '14:30',
      }),
    );
    expect(created.subcategoryId).toBe('sub-1');
    expect(created.paymentModeId).toBe('mode-1');
    expect(created.payeeId).toBe('payee-1');
    expect(created.cashbackPercentBp).toBe(500);
    expect(created.tagIds).toEqual(['tag-1']);
    expect(created.remarks).toBe('lunch');
    expect(created.transactionTime).toBe('14:30');
  });

  it('stores blank cashback as no rate and 0 as 0% applied', async () => {
    const { db } = createMemoryDb();
    const blank = await createTransaction(db, 'user-1', expenseInput());
    const zero = await createTransaction(
      db,
      'user-1',
      expenseInput({ cashbackPercentBp: 0 }),
    );
    expect(blank.cashbackPercentBp).toBeNull();
    expect(zero.cashbackPercentBp).toBe(0);
  });

  it('stamps the live primary-account point value on create', async () => {
    const { db, accounts, transactions: rows } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;

    const created = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 500 }),
    );
    expect(created.rewardPointValuePaise).toBe(25);
    expect(rows[0]!.reward_point_value_paise).toBe(25);
  });

  it('defaults to 100 when the account row carries no value', async () => {
    const { db } = createMemoryDb();
    const created = await createTransaction(db, 'user-1', expenseInput());
    expect(created.rewardPointValuePaise).toBe(100);
  });

  it('leaves transfers at the neutral 100 (no primary account)', async () => {
    const { db, accounts } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;

    const transfer = await createTransaction(db, 'user-1', {
      type: 'transfer',
      transactionDate: '2026-01-12',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 500,
      outflowAccountId: 'card-c',
      inflowAccountId: 'acct-a',
    });
    expect(transfer.rewardPointValuePaise).toBe(100);
    expect(transfer.cashbackPercentBp).toBeNull();
  });

  it('copy save is a create and stamps the live account value', async () => {
    const { db, accounts } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;

    // Copy Save reuses the form fields and calls the same create path.
    const copied = await createTransaction(
      db,
      'user-1',
      expenseInput({
        outflowAccountId: 'card-c',
        cashbackPercentBp: 500,
        linkedTransactionId: null,
        remarks: 'copied',
      }),
    );
    expect(copied.rewardPointValuePaise).toBe(25);
  });

  it('stamps SMS and recurring catch-up creates from the same account', async () => {
    const { db, accounts } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;

    const sms = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 500 }),
      { status: 'sms', smsBody: 'INR 3.00 debited' },
    );
    expect(sms.status).toBe('sms');
    expect(sms.rewardPointValuePaise).toBe(25);

    const recurring = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 500 }),
      { status: 'recurring', recurringTemplateId: 'tmpl-1' },
    );
    expect(recurring.status).toBe('recurring');
    expect(recurring.rewardPointValuePaise).toBe(25);
  });

  it('keeps the stored snapshot when update touches neither % nor account', async () => {
    const { db, accounts } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;

    const created = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 500 }),
    );
    if (card) card.reward_point_value_paise = 50;

    const updated = await updateTransaction(
      db,
      'user-1',
      created.id,
      expenseInput({
        outflowAccountId: 'card-c',
        cashbackPercentBp: 500,
        remarks: 'still same card',
      }),
    );
    expect(updated.rewardPointValuePaise).toBe(25);
  });

  it('restamps on update when the cashback % changes', async () => {
    const { db, accounts } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;

    const created = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 500 }),
    );
    if (card) card.reward_point_value_paise = 50;

    const updated = await updateTransaction(
      db,
      'user-1',
      created.id,
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 300 }),
    );
    expect(updated.rewardPointValuePaise).toBe(50);
    expect(updated.cashbackPercentBp).toBe(300);
  });

  it('restamps on update when the primary account changes', async () => {
    const { db, accounts } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;
    const bank = accounts.find((a) => a.id === 'acct-b');
    if (bank) bank.reward_point_value_paise = 40;

    const created = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 500 }),
    );
    const updated = await updateTransaction(
      db,
      'user-1',
      created.id,
      expenseInput({ outflowAccountId: 'acct-b', cashbackPercentBp: 500 }),
    );
    expect(updated.rewardPointValuePaise).toBe(40);
  });

  it('global, search, and account ledger lists keep % + cash-flow amount for captions', async () => {
    const { db } = createMemoryDb();
    const spend = await createTransaction(
      db,
      'user-1',
      expenseInput({
        expenseAmountMinor: 100_000,
        cashbackPercentBp: 500,
      }),
    );
    const refund = await createTransaction(
      db,
      'user-1',
      expenseInput({
        expenseAmountMinor: -100_000,
        cashbackPercentBp: 500,
      }),
    );
    const income = await createTransaction(
      db,
      'user-1',
      incomeInput({ cashbackPercentBp: 500, incomeAmountMinor: 100_000 }),
    );
    const zero = await createTransaction(
      db,
      'user-1',
      expenseInput({ cashbackPercentBp: 0, expenseAmountMinor: 50_000 }),
    );
    const blank = await createTransaction(
      db,
      'user-1',
      expenseInput({ expenseAmountMinor: 50_000 }),
    );

    function byId<T extends { id: string }>(rows: T[]): Record<string, T> {
      return Object.fromEntries(rows.map((r) => [r.id, r]));
    }

    const global = byId(await listGlobalRecentTransactions(db, 'user-1', { limit: 20 }));
    const search = byId(await listTransactionsForSearch(db, 'user-1'));
    const accountSearch = byId(
      await listTransactionsForSearch(db, 'user-1', { accountId: 'acct-a' }),
    );
    const ledger = byId(
      (await getAccountLedger(db, 'user-1', 'acct-a'))?.lines ?? [],
    );

    function expectCaption(
      row: {
        type: 'expense' | 'income' | 'transfer';
        cashbackPercentBp: number | null;
        amountMinor?: number;
        deltaMinor?: number;
      },
      listAmount: number,
      caption: number | null,
    ) {
      expect(
        ledgerSignedCashbackMinor(
          listAmount,
          row.cashbackPercentBp,
          row.type,
        ),
      ).toBe(caption);
    }

    expect(global[spend.id]!.cashbackPercentBp).toBe(500);
    expect(global[spend.id]!.amountMinor).toBe(-100_000);
    expectCaption(global[spend.id]!, global[spend.id]!.amountMinor, 5000);

    expect(search[spend.id]!.amountMinor).toBe(-100_000);
    expectCaption(search[spend.id]!, search[spend.id]!.amountMinor, 5000);

    expect(accountSearch[spend.id]!.amountMinor).toBe(-100_000);
    expectCaption(
      accountSearch[spend.id]!,
      accountSearch[spend.id]!.amountMinor,
      5000,
    );

    expect(ledger[spend.id]!.cashbackPercentBp).toBe(500);
    expect(ledger[spend.id]!.deltaMinor).toBe(-100_000);
    expectCaption(ledger[spend.id]!, ledger[spend.id]!.deltaMinor, 5000);

    expectCaption(global[refund.id]!, global[refund.id]!.amountMinor, -5000);
    expectCaption(ledger[refund.id]!, ledger[refund.id]!.deltaMinor, -5000);

    expect(global[income.id]!.amountMinor).toBe(100_000);
    expectCaption(global[income.id]!, global[income.id]!.amountMinor, -5000);
    expectCaption(ledger[income.id]!, ledger[income.id]!.deltaMinor, -5000);

    expect(global[zero.id]!.cashbackPercentBp).toBe(0);
    expectCaption(global[zero.id]!, global[zero.id]!.amountMinor, 0);
    expect(global[blank.id]!.cashbackPercentBp).toBeNull();
    expectCaption(global[blank.id]!, global[blank.id]!.amountMinor, null);
  });

  it('updateTransactionsCashbackPercentBp writes the same field as Edit', async () => {
    const { db } = createMemoryDb();
    const a = await createTransaction(
      db,
      'user-1',
      expenseInput({ cashbackPercentBp: 0 }),
    );
    const b = await createTransaction(
      db,
      'user-1',
      expenseInput({ cashbackPercentBp: 100 }),
    );
    const result = await updateTransactionsCashbackPercentBp(
      db,
      'user-1',
      [a.id, b.id],
      500,
    );
    expect(result.updatedCount).toBe(2);
    expect((await getTransaction(db, 'user-1', a.id))?.cashbackPercentBp).toBe(
      500,
    );
    expect((await getTransaction(db, 'user-1', b.id))?.cashbackPercentBp).toBe(
      500,
    );
  });

  it('updateTransactionsCashbackPercentBp rejects transfers', async () => {
    const { db } = createMemoryDb();
    const spend = await createTransaction(db, 'user-1', expenseInput());
    const transfer = await createTransaction(db, 'user-1', {
      type: 'transfer',
      transactionDate: '2026-01-12',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 500,
      outflowAccountId: 'acct-a',
      inflowAccountId: 'acct-b',
    });
    await expect(
      updateTransactionsCashbackPercentBp(
        db,
        'user-1',
        [spend.id, transfer.id],
        500,
      ),
    ).rejects.toThrow(/Transfers cannot have a cashback/);
    expect(
      (await getTransaction(db, 'user-1', spend.id))?.cashbackPercentBp,
    ).toBeNull();
  });

  it('updateTransactionsCashbackPercentBp writes live pots only in a mixed batch', async () => {
    const { db, accounts } = createMemoryDb();
    const archived = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'acct-a' }),
    );
    const live = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'acct-b' }),
    );
    const acct = accounts.find((a) => a.id === 'acct-a');
    if (acct) acct.is_archived = 1;

    const result = await updateTransactionsCashbackPercentBp(
      db,
      'user-1',
      [archived.id, live.id],
      500,
    );
    expect(result.updatedCount).toBe(1);
    expect(
      (await getTransaction(db, 'user-1', archived.id))?.cashbackPercentBp,
    ).toBeNull();
    expect(
      (await getTransaction(db, 'user-1', live.id))?.cashbackPercentBp,
    ).toBe(500);
  });

  it('updateTransactionsCashbackPercentBp stamps each row’s current account value', async () => {
    const { db, accounts } = createMemoryDb();
    const card = accounts.find((a) => a.id === 'card-c');
    if (card) card.reward_point_value_paise = 25;

    const spend = await createTransaction(
      db,
      'user-1',
      expenseInput({ outflowAccountId: 'card-c', cashbackPercentBp: 0 }),
    );
    const income = await createTransaction(
      db,
      'user-1',
      incomeInput({ inflowAccountId: 'card-c', cashbackPercentBp: 0 }),
    );

    if (card) card.reward_point_value_paise = 50;
    const result = await updateTransactionsCashbackPercentBp(
      db,
      'user-1',
      [spend.id, income.id],
      500,
    );

    expect(result.updatedCount).toBe(2);
    const spendAfter = await getTransaction(db, 'user-1', spend.id);
    const incomeAfter = await getTransaction(db, 'user-1', income.id);
    expect(spendAfter?.cashbackPercentBp).toBe(500);
    expect(spendAfter?.rewardPointValuePaise).toBe(50);
    expect(incomeAfter?.rewardPointValuePaise).toBe(50);
  });

  it('rejects unknown masters and bad subcategory parent', async () => {
    const { db } = createMemoryDb();
    await expect(
      createTransaction(
        db,
        'user-1',
        expenseInput({ outflowAccountId: 'missing-acct' }),
      ),
    ).rejects.toThrow(/Outflow account not found/);

    await expect(
      createTransaction(db, 'user-1', expenseInput({ paymentModeId: 'nope' })),
    ).rejects.toThrow(/Payment mode not found/);

    await expect(
      createTransaction(db, 'user-1', expenseInput({ payeeId: 'nope' })),
    ).rejects.toThrow(/Payee not found/);

    await expect(
      createTransaction(db, 'user-1', expenseInput({ tagIds: ['nope'] })),
    ).rejects.toThrow(/Tag not found/);

    await expect(
      createTransaction(
        db,
        'user-1',
        expenseInput({ categoryId: 'cat-exp', subcategoryId: 'missing-sub' }),
      ),
    ).rejects.toThrow(/Subcategory not found/);

    // sub-1 belongs to cat-exp; income category rejects expense kind first.
    await expect(
      createTransaction(
        db,
        'user-1',
        incomeInput() as TransactionInput,
      ),
    ).resolves.toBeTruthy();
  });

  it('rejects subcategory that belongs to another category', async () => {
    const { db } = createMemoryDb();
    await expect(
      createTransaction(
        db,
        'user-1',
        expenseInput({
          categoryId: 'cat-exp',
          subcategoryId: 'sub-inc', // income sub under expense category
        }),
      ),
    ).rejects.toThrow(/Subcategory must belong/);
  });

  it('creates sms and recurring status options', async () => {
    const { db } = createMemoryDb();
    const sms = await createTransaction(db, 'user-1', expenseInput(), {
      status: 'sms',
      smsBody: '  INR 300 debited  ',
    });
    expect(sms.status).toBe('sms');
    expect(sms.smsBody).toBe('INR 300 debited');

    await expect(
      createTransaction(db, 'user-1', expenseInput(), {
        status: 'recurring',
      }),
    ).rejects.toThrow(/template id/i);

    const rec = await createTransaction(db, 'user-1', expenseInput(), {
      status: 'recurring',
      recurringTemplateId: 'tmpl-1',
    });
    expect(rec.status).toBe('recurring');
    expect(rec.recurringTemplateId).toBe('tmpl-1');
  });

  it('marks the SMS fingerprint added in the same write as the expense', async () => {
    const { db } = createMemoryDb();
    const spy = jest
      .spyOn(smsHelper, 'upsertSmsFingerprintAddedInWrite')
      .mockResolvedValue({
        id: 'fp-row',
        userId: 'user-1',
        fingerprint: 'fp-1',
        state: 'added',
        transactionId: 'tx-id-1',
        updatedAt: 't',
      });
    try {
      const sms = await createTransaction(db, 'user-1', expenseInput(), {
        status: 'sms',
        smsBody: 'INR 300 debited',
        smsFingerprint: 'fp-1',
      });
      expect(spy).toHaveBeenCalledWith(db, 'user-1', 'fp-1', sms.id);
    } finally {
      spy.mockRestore();
    }
  });

  it('rolls back the SMS expense write when the fingerprint mark fails', async () => {
    const { db } = createMemoryDb();
    const execs: string[] = [];
    const origExec = db.execAsync.bind(db);
    db.execAsync = async (sql: string) => {
      execs.push(sql);
      return origExec(sql);
    };
    const spy = jest
      .spyOn(smsHelper, 'upsertSmsFingerprintAddedInWrite')
      .mockRejectedValue(new Error('Fingerprint upsert failed.'));
    try {
      await expect(
        createTransaction(db, 'user-1', expenseInput(), {
          status: 'sms',
          smsBody: 'INR 300 debited',
          smsFingerprint: 'fp-1',
        }),
      ).rejects.toThrow(/Fingerprint upsert failed/);
      expect(execs).toContain('BEGIN IMMEDIATE');
      expect(execs).toContain('ROLLBACK');
      expect(execs).not.toContain('COMMIT');
    } finally {
      spy.mockRestore();
    }
  });

  it('rejects update/delete/reconcile of missing transaction', async () => {
    const { db } = createMemoryDb();
    await expect(
      updateTransaction(db, 'user-1', 'missing', expenseInput()),
    ).rejects.toThrow(/Transaction not found/);
    await expect(
      deleteTransaction(db, 'user-1', 'missing'),
    ).rejects.toThrow(/Transaction not found/);
    await expect(
      setTransactionReconciled(db, 'user-1', 'missing', true),
    ).rejects.toThrow(/Transaction not found/);
  });

  it('rejects linkedTransactionId that does not exist', async () => {
    const { db } = createMemoryDb();
    await expect(
      createTransaction(
        db,
        'user-1',
        expenseInput({ linkedTransactionId: 'ghost' }),
      ),
    ).rejects.toThrow(/Linked transaction not found/);
  });

  it('assigns increasing sort_key on same date', async () => {
    const { db } = createMemoryDb();
    const a = await createTransaction(
      db,
      'user-1',
      expenseInput({ transactionDate: '2026-02-01' }),
    );
    const b = await createTransaction(
      db,
      'user-1',
      expenseInput({ transactionDate: '2026-02-01', expenseAmountMinor: 50 }),
    );
    expect(b.sortKey).toBeGreaterThan(a.sortKey);
  });

  it('reallocates sort_key when update moves date', async () => {
    const { db } = createMemoryDb();
    const created = await createTransaction(
      db,
      'user-1',
      expenseInput({ transactionDate: '2026-02-01' }),
    );
    const updated = await updateTransaction(db, 'user-1', created.id, {
      ...expenseInput(),
      transactionDate: '2026-03-01',
    });
    expect(updated.transactionDate).toBe('2026-03-01');
    expect(updated.displayId).toBe(created.displayId);
  });

  it('getBalanceAfter and detail running balances match ledger', async () => {
    const { db } = createMemoryDb();
    const income = await createTransaction(db, 'user-1', incomeInput());
    const expense = await createTransaction(db, 'user-1', expenseInput());
    const ledger = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(ledger).not.toBeNull();

    const afterIncome = await getBalanceAfterForAccountTransaction(
      db,
      'user-1',
      'acct-a',
      income.id,
    );
    const afterExpense = await getBalanceAfterForAccountTransaction(
      db,
      'user-1',
      'acct-a',
      expense.id,
    );
    expect(afterIncome).toBe(ledger!.lines[0].balanceAfterMinor);
    expect(afterExpense).toBe(ledger!.lines[1].balanceAfterMinor);

    const detail = await getTransactionDetailRunningBalances(db, 'user-1', expense);
    expect(detail.primaryBalanceAfterMinor).toBe(afterExpense);
    expect(detail.transferToBalanceAfterMinor).toBeNull();

    const transfer = await createTransaction(db, 'user-1', {
      type: 'transfer',
      transactionDate: '2026-01-12',
      incomeAmountMinor: 0,
      expenseAmountMinor: 0,
      transferAmountMinor: 100,
      outflowAccountId: 'acct-a',
      inflowAccountId: 'acct-b',
    });
    const transferDetail = await getTransactionDetailRunningBalances(
      db,
      'user-1',
      transfer,
    );
    expect(transferDetail.primaryBalanceAfterMinor).not.toBeNull();
    expect(transferDetail.transferToBalanceAfterMinor).not.toBeNull();
  });

  it('credit card ledger uses cash-flow running balance path', async () => {
    const { db } = createMemoryDb();
    // card opening 12000 (cash-flow polarity in seed); expense 500 → 11500
    await createTransaction(
      db,
      'user-1',
      expenseInput({
        outflowAccountId: 'card-c',
        expenseAmountMinor: 500,
      }),
    );
    const ledger = await getAccountLedger(db, 'user-1', 'card-c');
    expect(ledger).not.toBeNull();
    expect(ledger!.currentBalanceMinor).toBe(11500);
  });

  it('listAccountBalancesAndLastDates and period stat lines', async () => {
    const { db } = createMemoryDb();
    await createTransaction(db, 'user-1', incomeInput());
    await createTransaction(db, 'user-1', expenseInput());
    const ledger = await getAccountLedger(db, 'user-1', 'acct-a');
    expect(ledger).not.toBeNull();
    const accounts = [ledger!.account];

    const { balancesById, lastTxnDateById } =
      await listAccountBalancesAndLastDates(db, 'user-1', accounts);
    expect(balancesById.get('acct-a')).toBe(ledger!.currentBalanceMinor);
    expect(lastTxnDateById.get('acct-a')).toBe('2026-01-11');

    const periodLines = await listAccountPeriodStatLines(
      db,
      'user-1',
      accounts,
    );
    expect(periodLines.length).toBeGreaterThanOrEqual(2);
    expect(periodLines.every((l) => l.accountId === 'acct-a')).toBe(true);

    expect(
      (await listAccountBalancesAndLastDates(db, 'user-1', [])).balancesById
        .size,
    ).toBe(0);
  });

  it('listAllTransactions count getTransactionIdByDisplayId sms dup pool', async () => {
    const { db } = createMemoryDb();
    expect(await countUserTransactions(db, 'user-1')).toBe(0);

    const a = await createTransaction(
      db,
      'user-1',
      expenseInput({ transactionDate: '2026-01-01' }),
    );
    await createTransaction(
      db,
      'user-1',
      expenseInput({ transactionDate: '2025-01-01', expenseAmountMinor: 10 }),
    );

    expect(await countUserTransactions(db, 'user-1')).toBe(2);
    const all = await listAllTransactions(db, 'user-1');
    expect(all).toHaveLength(2);
    // chronological: older first
    expect(all[0].transactionDate <= all[1].transactionDate).toBe(true);

    expect(await getTransactionIdByDisplayId(db, 'user-1', a.displayId)).toBe(
      a.id,
    );
    expect(await getTransactionIdByDisplayId(db, 'user-1', '  ')).toBeNull();
    expect(
      await getTransactionIdByDisplayId(db, 'user-1', 'T-999999'),
    ).toBeNull();

    const smsPool = await listTransactionsForSmsDuplicateCheck(
      db,
      'user-1',
      '2026-01-01',
    );
    expect(smsPool).toHaveLength(1);
    expect(smsPool[0].transactionDate).toBe('2026-01-01');
  });

  it('listDistinctRemarksForAccountAndCategory trims and dedupes case', async () => {
    const { db } = createMemoryDb();
    await createTransaction(
      db,
      'user-1',
      expenseInput({ remarks: '  Ice Cream  ' }),
    );
    await createTransaction(
      db,
      'user-1',
      expenseInput({ remarks: 'ice cream', expenseAmountMinor: 10 }),
    );
    await createTransaction(
      db,
      'user-1',
      expenseInput({ remarks: 'Coffee', expenseAmountMinor: 20 }),
    );
    // Different category should not appear
    await createTransaction(db, 'user-1', incomeInput());

    const remarks = await listDistinctRemarksForAccountAndCategory(
      db,
      'user-1',
      'acct-a',
      'cat-exp',
    );
    // Newest casing wins after case-insensitive dedupe (second write was "ice cream").
    expect(remarks.map((r) => r.toLowerCase())).toEqual(
      expect.arrayContaining(['ice cream', 'coffee']),
    );
    expect(remarks.filter((r) => r.toLowerCase() === 'ice cream')).toHaveLength(
      1,
    );
    expect(remarks).toContain('Coffee');
  });

  it('enrichTransactionsAsGlobalRecent fills names labels and link flags', async () => {
    const { db } = createMemoryDb();
    const original = await createTransaction(
      db,
      'user-1',
      expenseInput({
        paymentModeId: 'mode-1',
        payeeId: 'payee-1',
        tagIds: ['tag-1'],
        subcategoryId: 'sub-1',
      }),
    );
    await createTransaction(
      db,
      'user-1',
      expenseInput({
        expenseAmountMinor: -50,
        linkedTransactionId: original.id,
      }),
    );

    const enriched = await enrichTransactionsAsGlobalRecent(db, 'user-1', [
      original,
    ]);
    expect(enriched).toHaveLength(1);
    expect(enriched[0].categoryName).toBe('Food');
    expect(enriched[0].subcategoryName).toBe('Lunch');
    expect(enriched[0].paymentModeName).toBe('UPI');
    expect(enriched[0].payeeName).toBe('Cafe');
    expect(enriched[0].tagNames).toEqual(['Work']);
    expect(enriched[0].accountLabel).toBeTruthy();
    expect(enriched[0].accountArchived).toBe(false);
    expect(enriched[0].accountToArchived).toBe(false);
    expect(enriched[0].isLinked).toBe(true);
    expect(enriched[0].hasAttachment).toBe(false);
    expect(enriched[0].amountMinor).toBe(-300);

    expect(
      await enrichTransactionsAsGlobalRecent(db, 'user-1', []),
    ).toEqual([]);

    const onArchived = await enrichTransactionsAsGlobalRecent(db, 'user-1', [
      { ...original, outflowAccountId: 'acct-archived' },
    ]);
    expect(onArchived[0].accountLabel).toBe('Old bank');
    expect(onArchived[0].accountArchived).toBe(true);
    expect(onArchived[0].accountToArchived).toBe(false);
  });

  it('listGlobalRecentTransactions supports offset paging', async () => {
    const { db } = createMemoryDb();
    for (let i = 0; i < 5; i += 1) {
      await createTransaction(
        db,
        'user-1',
        expenseInput({
          transactionDate: `2026-04-0${i + 1}`,
          expenseAmountMinor: 10 + i,
        }),
      );
    }
    const page1 = await listGlobalRecentTransactions(db, 'user-1', {
      limit: 2,
      offset: 0,
    });
    const page2 = await listGlobalRecentTransactions(db, 'user-1', {
      limit: 2,
      offset: 2,
    });
    expect(page1).toHaveLength(2);
    expect(page2).toHaveLength(2);
    expect(page1[0].id).not.toBe(page2[0].id);
    // Newest first: April 5 before April 4
    expect(page1[0].transactionDate >= page1[1].transactionDate).toBe(true);
  });

  it('listGlobalRecentTransactions is reverse of ledger time order on the same day', async () => {
    const { db } = createMemoryDb();
    const evening = await createTransaction(
      db,
      'user-1',
      expenseInput({
        transactionDate: '2026-08-01',
        transactionTime: '18:00',
        expenseAmountMinor: 100,
      }),
    );
    const morning = await createTransaction(
      db,
      'user-1',
      expenseInput({
        transactionDate: '2026-08-01',
        transactionTime: '09:00',
        expenseAmountMinor: 200,
      }),
    );
    const ledger = await listTransactionsForAccount(db, 'user-1', 'acct-a');
    expect(ledger.map((t) => t.id)).toEqual([morning.id, evening.id]);
    const recent = await listGlobalRecentTransactions(db, 'user-1', {
      limit: 10,
    });
    expect(recent.map((t) => t.id)).toEqual([evening.id, morning.id]);
    const search = await listTransactionsForSearch(db, 'user-1');
    expect(search.map((t) => t.id)).toEqual([evening.id, morning.id]);
  });

  it('getAccountLedger returns null for unknown account', async () => {
    const { db } = createMemoryDb();
    expect(await getAccountLedger(db, 'user-1', 'no-such')).toBeNull();
  });
});
