/**
 * F3 — listAnalysisLines mapping: inclusive dates, transfer null cats,
 * archived flags, investment, blank vs 0% cashback, civil-day strip.
 */

import { listAnalysisLines } from '../analysis';
import type { AppDatabase } from '../db';

type Row = Record<string, unknown>;

function tx(overrides: Row): Row {
  return {
    user_id: 'user-1',
    transaction_time: null,
    income_amount_minor: 0,
    expense_amount_minor: 0,
    transfer_amount_minor: 0,
    outflow_account_id: null,
    inflow_account_id: null,
    category_id: null,
    subcategory_id: null,
    payment_mode_id: null,
    payee_id: null,
    remarks: null,
    cashback_percent_bp: 0,
    cashback_rate_set: 0,
    is_reconciled: 0,
    status: 'manual',
    ...overrides,
  };
}

function createMemoryDb() {
  const accounts: Row[] = [
    {
      id: 'acc-live',
      user_id: 'user-1',
      name: 'HDFC',
      icon: '🏦',
      type: 'Bank',
      is_archived: 0,
    },
    {
      id: 'acc-arch',
      user_id: 'user-1',
      name: 'Old bank',
      icon: null,
      type: 'Bank',
      is_archived: 1,
    },
    {
      id: 'acc-in',
      user_id: 'user-1',
      name: 'Cash',
      icon: null,
      type: 'Cash',
      is_archived: 1,
    },
  ];
  const categories: Row[] = [
    {
      id: 'cat-food',
      user_id: 'user-1',
      name: 'Food',
      icon: '🍔',
      is_investment: 0,
    },
    {
      id: 'cat-inv',
      user_id: 'user-1',
      name: 'Mutual funds',
      icon: '📈',
      is_investment: 1,
    },
  ];
  const subcategories: Row[] = [
    {
      id: 'sub-lunch',
      user_id: 'user-1',
      category_id: 'cat-food',
      name: 'Lunch',
      icon: '🥗',
    },
  ];
  const paymentModes: Row[] = [
    { id: 'mode-upi', user_id: 'user-1', name: 'UPI' },
  ];
  const payees: Row[] = [{ id: 'payee-1', user_id: 'user-1', name: 'Cafe' }];
  const tags: Row[] = [
    { id: 'tag-1', user_id: 'user-1', name: 'Work', sort_order: 0 },
  ];
  const transactionTags: Row[] = [
    { user_id: 'user-1', transaction_id: 'tx-food', tag_id: 'tag-1' },
  ];
  const transactionAttachments: Row[] = [
    { user_id: 'user-1', transaction_id: 'tx-food' },
  ];
  const transactions: Row[] = [
    tx({
      id: 'tx-before',
      transaction_date: '2026-08-09',
      type: 'expense',
      expense_amount_minor: 100,
      outflow_account_id: 'acc-live',
      category_id: 'cat-food',
    }),
    tx({
      id: 'tx-food',
      transaction_date: '2026-08-10',
      type: 'expense',
      expense_amount_minor: 25000,
      outflow_account_id: 'acc-live',
      category_id: 'cat-food',
      subcategory_id: 'sub-lunch',
      payment_mode_id: 'mode-upi',
      payee_id: 'payee-1',
      cashback_percent_bp: 0,
      cashback_rate_set: 0,
      reward_point_value_paise: 25,
    }),
    tx({
      id: 'tx-zero-cb',
      transaction_date: '2026-08-12',
      type: 'expense',
      expense_amount_minor: 5000,
      outflow_account_id: 'acc-live',
      category_id: 'cat-food',
      cashback_percent_bp: 0,
      cashback_rate_set: 1,
    }),
    tx({
      id: 'tx-inv',
      transaction_date: '2026-08-15T10:30:00',
      type: 'expense',
      expense_amount_minor: 100000,
      outflow_account_id: 'acc-arch',
      category_id: 'cat-inv',
    }),
    tx({
      id: 'tx-trf',
      transaction_date: '2026-08-20',
      type: 'transfer',
      transfer_amount_minor: 8000,
      outflow_account_id: 'acc-live',
      inflow_account_id: 'acc-in',
      category_id: 'cat-food',
      subcategory_id: 'sub-lunch',
    }),
    tx({
      id: 'tx-after',
      transaction_date: '2026-08-21',
      type: 'expense',
      expense_amount_minor: 200,
      outflow_account_id: 'acc-live',
      category_id: 'cat-food',
    }),
  ];

  const inList = (rowId: unknown, ids: string[]) =>
    typeof rowId === 'string' && ids.includes(rowId);

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (
        sql.includes('FROM transactions') &&
        sql.includes('transaction_date >= ?') &&
        sql.includes('transaction_date <= ?')
      ) {
        const [userId, start, end] = params as [string, string, string];
        return transactions
          .filter(
            (t) =>
              t.user_id === userId &&
              String(t.transaction_date) >= start &&
              String(t.transaction_date) <= end,
          )
          .sort((a, b) =>
            String(a.transaction_date).localeCompare(String(b.transaction_date)),
          ) as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('linked_transaction_id IS NOT NULL')
      ) {
        return [] as T[];
      }
      if (sql.includes('FROM transaction_attachments')) {
        const [userId] = params as [string];
        return transactionAttachments
          .filter((a) => a.user_id === userId)
          .map((a) => ({ transaction_id: a.transaction_id })) as T[];
      }
      if (sql.includes('FROM transaction_tags')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return transactionTags
          .filter(
            (tt) =>
              tt.user_id === userId && inList(tt.transaction_id, ids),
          )
          .map((tt) => ({
            transaction_id: tt.transaction_id,
            tag_id: tt.tag_id,
          })) as T[];
      }
      if (sql.includes('FROM accounts')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return accounts
          .filter((a) => a.user_id === userId && inList(a.id, ids))
          .map((a) => ({
            id: a.id,
            name: a.name,
            icon: a.icon,
            type: a.type,
            is_archived: a.is_archived,
          })) as T[];
      }
      if (sql.includes('FROM categories')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return categories
          .filter((c) => c.user_id === userId && inList(c.id, ids))
          .map((c) => ({
            id: c.id,
            name: c.name,
            icon: c.icon,
            is_investment: c.is_investment,
          })) as T[];
      }
      if (sql.includes('FROM subcategories')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return subcategories
          .filter((s) => s.user_id === userId && inList(s.id, ids))
          .map((s) => ({
            id: s.id,
            name: s.name,
            icon: s.icon,
          })) as T[];
      }
      if (sql.includes('FROM payment_modes')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return paymentModes
          .filter((m) => m.user_id === userId && inList(m.id, ids))
          .map((m) => ({ id: m.id, name: m.name })) as T[];
      }
      if (sql.includes('FROM payees')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return payees
          .filter((p) => p.user_id === userId && inList(p.id, ids))
          .map((p) => ({ id: p.id, name: p.name })) as T[];
      }
      if (sql.includes('FROM tags')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return tags
          .filter((t) => t.user_id === userId && inList(t.id, ids))
          .map((t) => ({ id: t.id, name: t.name })) as T[];
      }
      throw new Error(`Unhandled getAllAsync SQL in mock: ${sql}`);
    },
  };

  return { db: db as unknown as AppDatabase };
}

describe('listAnalysisLines', () => {
  it('includes start and end days and excludes the day before and after', async () => {
    const { db } = createMemoryDb();
    const lines = await listAnalysisLines(db, 'user-1', '2026-08-10', '2026-08-20');
    expect(lines.map((l) => l.transactionId)).toEqual([
      'tx-food',
      'tx-zero-cb',
      'tx-inv',
      'tx-trf',
    ]);
  });

  it('maps transfer null cats, archived, investment, blank vs 0% cashback, and strips time', async () => {
    const { db } = createMemoryDb();
    const lines = await listAnalysisLines(db, 'user-1', '2026-08-10', '2026-08-20');
    const byId = Object.fromEntries(lines.map((l) => [l.transactionId, l]));

    const food = byId['tx-food']!;
    expect(food.categoryId).toBe('cat-food');
    expect(food.categoryName).toBe('Food');
    expect(food.subcategoryId).toBe('sub-lunch');
    expect(food.subcategoryName).toBe('Lunch');
    expect(food.categoryIsInvestment).toBe(false);
    expect(food.accountArchived).toBe(false);
    expect(food.cashbackPercentBp).toBeNull();
    expect(food.rewardPointValuePaise).toBe(25);
    expect(food.tagIds).toEqual(['tag-1']);
    expect(food.tagNames).toEqual(['Work']);
    expect(food.hasAttachment).toBe(true);
    expect(food.paymentModeName).toBe('UPI');
    expect(food.payeeName).toBe('Cafe');
    expect(food.amountMinor).toBe(25000);

    const zeroCb = byId['tx-zero-cb']!;
    expect(zeroCb.cashbackPercentBp).toBe(0);
    // No stored column on this stand-in row → neutral default.
    expect(zeroCb.rewardPointValuePaise).toBe(100);

    const inv = byId['tx-inv']!;
    expect(inv.transactionDate).toBe('2026-08-15');
    expect(inv.categoryIsInvestment).toBe(true);
    expect(inv.categoryName).toBe('Mutual funds');
    expect(inv.accountArchived).toBe(true);
    expect(inv.accountId).toBe('acc-arch');

    const trf = byId['tx-trf']!;
    expect(trf.type).toBe('transfer');
    expect(trf.categoryId).toBeNull();
    expect(trf.subcategoryId).toBeNull();
    expect(trf.categoryName).toBeNull();
    expect(trf.subcategoryName).toBeNull();
    expect(trf.categoryIsInvestment).toBe(false);
    expect(trf.amountMinor).toBe(8000);
    expect(trf.accountId).toBe('acc-live');
    expect(trf.counterAccountId).toBe('acc-in');
    expect(trf.counterAccountArchived).toBe(true);
    expect(trf.counterAccountName).toBe('Cash');
  });
});
