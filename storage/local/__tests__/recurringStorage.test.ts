/**
 * F2 — Recurring storage: create + Accept (idempotent) + Cancel skip_dates +
 * template Save keeps a still-valid earlier next_due (not lastPostedDate).
 */

import {
  candidateKey,
  datesStillOpenForTemplate,
  listCatchUpCandidatesForTemplate,
  type CatchUpCandidate,
} from '@/domain/recurring';

import type { AppDatabase } from '../db';
import {
  acceptRecurringCandidate,
  cancelRecurringCandidate,
  templateToSchedule,
} from '../recurringCatchUp';
import {
  createRecurringTemplate,
  getRecurringTemplate,
  updateRecurringTemplate,
  type RecurringTemplate,
  type RecurringTemplateInput,
} from '../recurringTemplates';
import type { Transaction } from '../transactionTypes';

type Row = Record<string, unknown>;

const mockLive = {
  transactions: [] as Row[],
};

const mockIds = { seq: 0 };

jest.mock('../ids', () => ({
  newId: () => {
    mockIds.seq += 1;
    return `tpl-${mockIds.seq}`;
  },
  nowIso: () => '2026-08-20T00:00:00.000Z',
}));

jest.mock('../dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

function mockMapPostedTxn(row: Row): Transaction {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    displayId: `T-${row.id}`,
    transactionDate: String(row.transaction_date),
    transactionTime: (row.transaction_time as string | null) ?? null,
    sortKey: 0,
    type: row.type as Transaction['type'],
    incomeAmountMinor: Number(row.income_amount_minor),
    expenseAmountMinor: Number(row.expense_amount_minor),
    transferAmountMinor: Number(row.transfer_amount_minor),
    outflowAccountId: (row.outflow_account_id as string | null) ?? null,
    inflowAccountId: (row.inflow_account_id as string | null) ?? null,
    categoryId: (row.category_id as string | null) ?? null,
    subcategoryId: (row.subcategory_id as string | null) ?? null,
    paymentModeId: null,
    payeeId: null,
    remarks: (row.remarks as string | null) ?? null,
    cashbackPercentBp: null,
    rewardPointValuePaise: 100,
    linkedTransactionId: null,
    isReconciled: false,
    status: (row.status as Transaction['status']) ?? 'manual',
    smsBody: null,
    recurringTemplateId: (row.recurring_template_id as string | null) ?? null,
    createdAt: 't',
    updatedAt: 't',
    tagIds: Array.isArray(row.tag_ids) ? (row.tag_ids as string[]) : [],
  };
}

jest.mock('../transactions', () => ({
  createTransactionInWrite: jest.fn(
    async (
      _db: unknown,
      userId: string,
      input: {
        type: Transaction['type'];
        transactionDate: string;
        transactionTime?: string | null;
        incomeAmountMinor: number;
        expenseAmountMinor: number;
        transferAmountMinor: number;
        outflowAccountId?: string | null;
        inflowAccountId?: string | null;
        categoryId?: string | null;
        subcategoryId?: string | null;
        remarks?: string | null;
        tagIds?: string[];
      },
      options?: { status?: Transaction['status']; recurringTemplateId?: string | null },
    ) => {
      const id = `occ-${mockLive.transactions.length + 1}`;
      const row: Row = {
        id,
        user_id: userId,
        transaction_date: input.transactionDate,
        transaction_time: input.transactionTime ?? null,
        type: input.type,
        income_amount_minor: input.incomeAmountMinor,
        expense_amount_minor: input.expenseAmountMinor,
        transfer_amount_minor: input.transferAmountMinor,
        outflow_account_id: input.outflowAccountId ?? null,
        inflow_account_id: input.inflowAccountId ?? null,
        category_id: input.categoryId ?? null,
        subcategory_id: input.subcategoryId ?? null,
        remarks: input.remarks ?? null,
        status: options?.status ?? 'manual',
        recurring_template_id: options?.recurringTemplateId ?? null,
        tag_ids: input.tagIds ?? [],
      };
      mockLive.transactions.push(row);
      return mockMapPostedTxn(row);
    },
  ),
  getTransaction: jest.fn(async (_db: unknown, userId: string, id: string) => {
    const row = mockLive.transactions.find(
      (t) => t.id === id && t.user_id === userId,
    );
    return row ? mockMapPostedTxn(row) : null;
  }),
}));

import { createTransactionInWrite } from '../transactions';

const createTransactionInWriteMock =
  createTransactionInWrite as jest.MockedFunction<
    typeof createTransactionInWrite
  >;

function createMemoryDb() {
  const tags: Row[] = [
    { id: 'tag-rent', user_id: 'user-1', name: 'Home', sort_order: 0 },
  ];
  const templates: Row[] = [];
  const templateTags: Row[] = [];
  mockLive.transactions = [];

  const db = {
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM tags')) {
        const [tagId, userId] = params as [string, string];
        const row = tags.find((t) => t.id === tagId && t.user_id === userId);
        return row ? ({ id: row.id } as T) : null;
      }
      if (sql.includes('FROM recurring_templates')) {
        const [userId, id] = params as [string, string];
        const row = templates.find((t) => t.user_id === userId && t.id === id);
        return (row as T) ?? null;
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('recurring_template_id') &&
        sql.includes('transaction_date')
      ) {
        const [userId, templateId, date] = params as [string, string, string];
        const row = mockLive.transactions.find(
          (t) =>
            t.user_id === userId &&
            t.recurring_template_id === templateId &&
            t.transaction_date === date,
        );
        return row ? ({ id: row.id } as T) : null;
      }
      throw new Error(`Unhandled getFirstAsync SQL in mock: ${sql}`);
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM recurring_template_tags')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        const joined = templateTags
          .filter(
            (tt) =>
              tt.user_id === userId && ids.includes(tt.template_id as string),
          )
          .map((tt) => {
            const tag = tags.find(
              (t) => t.id === tt.tag_id && t.user_id === userId,
            );
            return { tt, tag };
          })
          .filter((x) => x.tag)
          .sort((a, b) => Number(a.tag!.sort_order) - Number(b.tag!.sort_order));
        return joined.map((x) => ({
          template_id: x.tt.template_id,
          tag_id: x.tt.tag_id,
        })) as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('recurring_template_id')
      ) {
        const [userId, templateId] = params as [string, string];
        return mockLive.transactions
          .filter(
            (t) =>
              t.user_id === userId && t.recurring_template_id === templateId,
          )
          .map((t) => ({ transaction_date: t.transaction_date })) as T[];
      }
      throw new Error(`Unhandled getAllAsync SQL in mock: ${sql}`);
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.includes('INSERT INTO recurring_templates')) {
        templates.push({
          id: params[0],
          user_id: params[1],
          name: params[2],
          is_active: params[3],
          type: params[4],
          income_amount_minor: params[5],
          expense_amount_minor: params[6],
          transfer_amount_minor: params[7],
          outflow_account_id: params[8],
          inflow_account_id: params[9],
          category_id: params[10],
          subcategory_id: params[11],
          payment_mode_id: params[12],
          payee_id: params[13],
          remarks: params[14],
          cashback_percent_bp: params[15],
          cashback_rate_set: params[16],
          pattern: params[17],
          weekly_weekday: params[18],
          weekly_days_mask: params[19],
          month_day: params[20],
          annual_month: params[21],
          annual_day: params[22],
          start_date: params[23],
          transaction_time: params[24],
          end_date: params[25],
          last_posted_date: null,
          next_due_date: params[26],
          skip_dates: null,
          created_at: params[27],
          updated_at: params[28],
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('DELETE FROM recurring_template_tags')) {
        const [templateId, userId] = params as [string, string];
        for (let i = templateTags.length - 1; i >= 0; i -= 1) {
          const row = templateTags[i]!;
          if (row.template_id === templateId && row.user_id === userId) {
            templateTags.splice(i, 1);
          }
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('INSERT INTO recurring_template_tags')) {
        templateTags.push({
          template_id: params[0],
          tag_id: params[1],
          user_id: params[2],
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (
        sql.includes('UPDATE recurring_templates') &&
        sql.includes('last_posted_date')
      ) {
        const [nextDue, lastPosted, skipDates, , id, userId] = params as [
          string | null,
          string | null,
          string | null,
          string,
          string,
          string,
        ];
        const row = templates.find((t) => t.id === id && t.user_id === userId);
        if (row) {
          row.next_due_date = nextDue;
          row.last_posted_date = lastPosted;
          row.skip_dates = skipDates;
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (
        sql.includes('UPDATE recurring_templates') &&
        sql.includes('income_amount_minor')
      ) {
        const row = templates.find(
          (t) => t.id === params[26] && t.user_id === params[27],
        );
        if (row) {
          row.name = params[0];
          row.is_active = params[1];
          row.type = params[2];
          row.income_amount_minor = params[3];
          row.expense_amount_minor = params[4];
          row.transfer_amount_minor = params[5];
          row.outflow_account_id = params[6];
          row.inflow_account_id = params[7];
          row.category_id = params[8];
          row.subcategory_id = params[9];
          row.payment_mode_id = params[10];
          row.payee_id = params[11];
          row.remarks = params[12];
          row.cashback_percent_bp = params[13];
          row.cashback_rate_set = params[14];
          row.pattern = params[15];
          row.weekly_weekday = params[16];
          row.weekly_days_mask = params[17];
          row.month_day = params[18];
          row.annual_month = params[19];
          row.annual_day = params[20];
          row.start_date = params[21];
          row.transaction_time = params[22];
          row.end_date = params[23];
          row.next_due_date = params[24];
          row.updated_at = params[25];
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      throw new Error(`Unhandled runAsync SQL in mock: ${sql}`);
    },
  };

  return { db: db as unknown as AppDatabase, templates };
}

const rentInput: RecurringTemplateInput = {
  name: 'Rent',
  type: 'expense',
  incomeAmountMinor: 0,
  expenseAmountMinor: 15_000_00,
  transferAmountMinor: 0,
  outflowAccountId: 'acct-a',
  inflowAccountId: null,
  categoryId: 'cat-exp',
  subcategoryId: null,
  pattern: 'monthly_once',
  monthDay: 1,
  startDate: '2026-01-01',
  tagIds: ['tag-rent'],
};

function candidateFrom(
  template: RecurringTemplate,
  scheduledDate: string,
): CatchUpCandidate {
  return {
    key: candidateKey(template.id, scheduledDate),
    templateId: template.id,
    templateName: template.name,
    scheduledDate,
    type: template.type,
    incomeAmountMinor: template.incomeAmountMinor,
    expenseAmountMinor: template.expenseAmountMinor,
    transferAmountMinor: template.transferAmountMinor,
    outflowAccountId: template.outflowAccountId,
    inflowAccountId: template.inflowAccountId,
    categoryId: template.categoryId,
    subcategoryId: template.subcategoryId,
    paymentModeId: template.paymentModeId,
    payeeId: template.payeeId,
    remarks: template.remarks,
    cashbackPercentBp: template.cashbackPercentBp,
    pattern: template.pattern,
    transactionTime: template.transactionTime,
    tagIds: template.tagIds,
  };
}

describe('recurring storage', () => {
  beforeEach(() => {
    mockIds.seq = 0;
    mockLive.transactions = [];
    createTransactionInWriteMock.mockClear();
  });

  it('createRecurringTemplate stores tags and initial next_due', async () => {
    const { db } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    expect(created.tagIds).toEqual(['tag-rent']);
    expect(created.nextDueDate).toBe('2026-01-01');
    expect(created.lastPostedDate).toBeNull();
    expect(created.expenseAmountMinor).toBe(15_000_00);
  });

  it('acceptRecurringCandidate posts one recurring txn and advances next_due; second Accept is idempotent', async () => {
    const { db } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    const candidate = candidateFrom(created, '2026-01-01');

    const first = await acceptRecurringCandidate(db, 'user-1', candidate, [
      '2026-02-01',
    ]);
    expect(first.transaction.status).toBe('recurring');
    expect(first.transaction.recurringTemplateId).toBe(created.id);
    expect(first.transaction.transactionDate).toBe('2026-01-01');
    expect(first.transaction.tagIds).toEqual(['tag-rent']);
    expect(mockLive.transactions).toHaveLength(1);

    const afterAccept = await getRecurringTemplate(db, 'user-1', created.id);
    expect(afterAccept?.nextDueDate).toBe('2026-02-01');
    expect(afterAccept?.lastPostedDate).toBe('2026-01-01');

    const second = await acceptRecurringCandidate(db, 'user-1', candidate, [
      '2026-02-01',
    ]);
    expect(second.transaction.id).toBe(first.transaction.id);
    expect(mockLive.transactions).toHaveLength(1);
    expect(createTransactionInWriteMock).toHaveBeenCalledTimes(1);
  });

  it('accepts the earlier of two open dates and leaves next_due on the later one', async () => {
    const { db } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    const today = '2026-02-15';
    const open = listCatchUpCandidatesForTemplate(
      templateToSchedule(created, []),
      today,
    );
    expect(open.map((c) => c.scheduledDate)).toEqual([
      '2026-01-01',
      '2026-02-01',
    ]);
    const earlier = open[0]!;

    await acceptRecurringCandidate(
      db,
      'user-1',
      earlier,
      datesStillOpenForTemplate(open, earlier.templateId, earlier.key),
    );

    expect(mockLive.transactions.map((t) => t.transaction_date)).toEqual([
      '2026-01-01',
    ]);
    const after = await getRecurringTemplate(db, 'user-1', created.id);
    expect(after?.nextDueDate).toBe('2026-02-01');
    expect(after?.lastPostedDate).toBe('2026-01-01');
    const stillOpen = listCatchUpCandidatesForTemplate(
      templateToSchedule(after!, ['2026-01-01']),
      today,
    );
    expect(stillOpen.map((c) => c.scheduledDate)).toEqual(['2026-02-01']);
  });

  it('accept all posts one row per open date', async () => {
    const { db } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    const open = listCatchUpCandidatesForTemplate(
      templateToSchedule(created, []),
      '2026-02-15',
    );
    const ordered = [...open].sort((a, b) =>
      a.scheduledDate < b.scheduledDate
        ? -1
        : a.scheduledDate > b.scheduledDate
          ? 1
          : 0,
    );
    let remaining = [...ordered];
    for (const c of ordered) {
      await acceptRecurringCandidate(
        db,
        'user-1',
        c,
        datesStillOpenForTemplate(remaining, c.templateId, c.key),
      );
      remaining = remaining.filter((x) => x.key !== c.key);
    }

    expect(mockLive.transactions).toHaveLength(open.length);
    expect(mockLive.transactions.map((t) => t.transaction_date)).toEqual([
      '2026-01-01',
      '2026-02-01',
    ]);
    const after = await getRecurringTemplate(db, 'user-1', created.id);
    expect(after?.nextDueDate).toBe('2026-03-01');
    expect(after?.lastPostedDate).toBe('2026-02-01');
  });

  it('a skipped date stays out of the open list and is not posted', async () => {
    const { db, templates } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    const row = templates.find((t) => t.id === created.id);
    expect(row).toBeDefined();
    row!.skip_dates = JSON.stringify(['2026-02-01']);

    const reloaded = await getRecurringTemplate(db, 'user-1', created.id);
    expect(reloaded?.skipDates).toEqual(['2026-02-01']);
    const open = listCatchUpCandidatesForTemplate(
      templateToSchedule(reloaded!, []),
      '2026-03-15',
    );
    expect(open.map((c) => c.scheduledDate)).toEqual([
      '2026-01-01',
      '2026-03-01',
    ]);
    const earlier = open[0]!;
    const remaining = datesStillOpenForTemplate(
      open,
      earlier.templateId,
      earlier.key,
    );
    expect(remaining).toEqual(['2026-03-01']);

    await acceptRecurringCandidate(db, 'user-1', earlier, remaining);

    expect(mockLive.transactions.map((t) => t.transaction_date)).toEqual([
      '2026-01-01',
    ]);
    const after = await getRecurringTemplate(db, 'user-1', created.id);
    expect(after?.nextDueDate).toBe('2026-03-01');
    expect(after?.skipDates).toEqual([]);
  });

  it('unique constraint on Accept maps to the already-posted occurrence', async () => {
    const { db } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    const candidate = candidateFrom(created, '2026-01-01');

    const first = await acceptRecurringCandidate(db, 'user-1', candidate, [
      '2026-02-01',
    ]);

    let missFirstLookup = true;
    const innerGetFirst = db.getFirstAsync.bind(db);
    db.getFirstAsync = (async <T>(sql: string, ...params: unknown[]) => {
      if (
        missFirstLookup &&
        sql.includes('FROM transactions') &&
        sql.includes('recurring_template_id') &&
        sql.includes('transaction_date')
      ) {
        missFirstLookup = false;
        return null;
      }
      return (
        innerGetFirst as (sql: string, ...args: unknown[]) => Promise<T | null>
      )(sql, ...params);
    }) as typeof db.getFirstAsync;

    createTransactionInWriteMock.mockRejectedValueOnce(
      new Error(
        'UNIQUE constraint failed: idx_transactions_recurring_occurrence',
      ),
    );

    const raced = await acceptRecurringCandidate(db, 'user-1', candidate, [
      '2026-02-01',
    ]);
    expect(raced.transaction.id).toBe(first.transaction.id);
    expect(mockLive.transactions).toHaveLength(1);
  });

  it('cancelRecurringCandidate writes skip_dates for a later cancelled date', async () => {
    const { db } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    const candidate = candidateFrom(created, '2026-03-01');

    await cancelRecurringCandidate(db, 'user-1', candidate, [
      '2026-01-01',
      '2026-02-01',
    ]);

    const after = await getRecurringTemplate(db, 'user-1', created.id);
    expect(after?.skipDates).toEqual(['2026-03-01']);
    expect(after?.nextDueDate).toBe('2026-01-01');
    expect(after?.lastPostedDate).toBeNull();
    expect(mockLive.transactions).toHaveLength(0);
  });

  it('updateRecurringTemplate amount/name keeps a still-valid earlier next_due (not lastPostedDate)', async () => {
    const { db, templates } = createMemoryDb();
    const created = await createRecurringTemplate(db, 'user-1', rentInput);
    const row = templates.find((t) => t.id === created.id);
    expect(row).toBeDefined();
    // Later-first Accept: March posted, January still unpaid.
    row!.last_posted_date = '2026-03-01';
    row!.next_due_date = '2026-01-01';

    const updated = await updateRecurringTemplate(db, 'user-1', created.id, {
      ...rentInput,
      name: 'Rent updated',
      expenseAmountMinor: 16_000_00,
    });

    expect(updated.name).toBe('Rent updated');
    expect(updated.expenseAmountMinor).toBe(16_000_00);
    expect(updated.nextDueDate).toBe('2026-01-01');
    expect(updated.lastPostedDate).toBe('2026-03-01');
  });
});
