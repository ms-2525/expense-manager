import {
  listCashbackSuggestSpends,
  mapCashbackSuggestSpends,
} from '../cashbackSuggestSpends';
import type { AppDatabase } from '../db';

type Row = {
  type: string;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  payee_id: string | null;
  cashback_percent_bp: number;
  cashback_rate_set: number;
  user_id?: string;
};

function row(over: Partial<Row> = {}): Row {
  return {
    type: 'expense',
    outflow_account_id: 'hdfc',
    inflow_account_id: null,
    category_id: 'dining',
    subcategory_id: null,
    payee_id: null,
    cashback_percent_bp: 500,
    cashback_rate_set: 1,
    user_id: 'user-1',
    ...over,
  };
}

describe('mapCashbackSuggestSpends', () => {
  it('keeps this account’s expense/income and maps blank vs 0%', () => {
    const mapped = mapCashbackSuggestSpends(
      [
        row({ cashback_percent_bp: 100, cashback_rate_set: 1 }),
        row({ cashback_percent_bp: 0, cashback_rate_set: 1 }),
        row({ cashback_percent_bp: 0, cashback_rate_set: 0 }),
        row({ type: 'income', outflow_account_id: null, inflow_account_id: 'hdfc' }),
      ],
      'hdfc',
    );
    expect(mapped).toEqual([
      {
        accountId: 'hdfc',
        categoryId: 'dining',
        subcategoryId: null,
        payeeId: null,
        percentBp: 100,
      },
      {
        accountId: 'hdfc',
        categoryId: 'dining',
        subcategoryId: null,
        payeeId: null,
        percentBp: 0,
      },
      {
        accountId: 'hdfc',
        categoryId: 'dining',
        subcategoryId: null,
        payeeId: null,
        percentBp: null,
      },
      {
        accountId: 'hdfc',
        categoryId: 'dining',
        subcategoryId: null,
        payeeId: null,
        percentBp: 500,
      },
    ]);
  });

  it('drops other accounts and transfers', () => {
    const mapped = mapCashbackSuggestSpends(
      [
        row({ outflow_account_id: 'sbi' }),
        row({
          type: 'transfer',
          outflow_account_id: 'hdfc',
          inflow_account_id: 'sbi',
        }),
        row({ type: 'income', inflow_account_id: 'sbi', outflow_account_id: 'hdfc' }),
      ],
      'hdfc',
    );
    expect(mapped).toEqual([]);
  });
});

describe('listCashbackSuggestSpends', () => {
  it('queries this user/account and excludes transfers at SQL', async () => {
    const rows = [
      row(),
      row({ user_id: 'other', cashback_percent_bp: 100 }),
      row({ type: 'transfer', inflow_account_id: 'sbi' }),
      row({ outflow_account_id: 'sbi' }),
    ];
    const db = {
      getAllAsync: async (sql: string, ...params: unknown[]) => {
        expect(sql).toContain("type IN ('expense', 'income')");
        const [userId, accountA, accountB] = params as [string, string, string];
        expect(accountA).toBe(accountB);
        return rows.filter((r) => {
          if (r.user_id !== userId) return false;
          if (r.type === 'transfer') return false;
          if (r.type === 'expense' && r.outflow_account_id !== accountA) {
            return false;
          }
          if (r.type === 'income' && r.inflow_account_id !== accountA) {
            return false;
          }
          return r.type === 'expense' || r.type === 'income';
        });
      },
    } as unknown as AppDatabase;

    const result = await listCashbackSuggestSpends(db, 'user-1', 'hdfc');
    expect(result).toEqual([
      {
        accountId: 'hdfc',
        categoryId: 'dining',
        subcategoryId: null,
        payeeId: null,
        percentBp: 500,
      },
    ]);
  });
});
