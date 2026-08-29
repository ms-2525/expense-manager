/**
 * F7 — Bill tracker storage CRUD. Copy budget store.test.ts shape.
 * Fully-paid maths uses domain/paid — do not fork a second helper.
 */

import {
  isBillTrackerCyclePaid,
  mathsCoversStatement,
  paymentSumMinor,
} from '../domain/paid';
import { ledgerNameClashMessage } from '../domain/name';
import {
  addCyclePayment,
  createBillTracker,
  deleteCyclePayment,
  ensureLastClosedCycle,
  listBillTrackerCycles,
  setCycleStatementAmount,
  updateCyclePayment,
} from '../storage/store';
import type { AppDatabase } from '@/storage/local/dbWrite';

jest.mock('@/storage/local/dbWrite', () => ({
  runDbWrite: async <T>(task: () => Promise<T>) => task(),
  withDbTransaction: async (_db: unknown, task: () => Promise<void>) => {
    await task();
  },
}));

jest.mock('@/storage/local/paintInvalidation', () => ({
  notifyBillTrackerBooksChanged: jest.fn(),
}));

jest.mock('@/storage/local/attachments', () => ({
  purgeAttachmentBytesByKeys: jest.fn(async () => undefined),
}));

let mockIdSeq = 0;
jest.mock('@/storage/local/ids', () => ({
  newId: () => {
    mockIdSeq += 1;
    return `bt-${mockIdSeq}`;
  },
  nowIso: () => '2026-08-20T00:00:00.000Z',
}));

type Row = Record<string, unknown>;

function createMemoryDb() {
  const accounts: Row[] = [
    { id: 'acc-hdfc', user_id: 'user-1', name: 'HDFC Bank' },
  ];
  const trackers: Row[] = [];
  const cycles: Row[] = [];
  const payments: Row[] = [];

  const db = {
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM bill_tracker_payments')) {
        const userId = params[0] as string;
        const cycleIds = params.slice(1) as string[];
        return payments
          .filter(
            (p) =>
              p.user_id === userId && cycleIds.includes(p.cycle_id as string),
          )
          .sort(
            (a, b) =>
              String(a.paid_on_iso).localeCompare(String(b.paid_on_iso)) ||
              String(a.created_at).localeCompare(String(b.created_at)) ||
              String(a.id).localeCompare(String(b.id)),
          ) as T[];
      }
      if (sql.includes('FROM bill_tracker_cycles')) {
        const [userId, trackerId] = params as [string, string];
        return cycles
          .filter((c) => c.user_id === userId && c.tracker_id === trackerId)
          .sort((a, b) => String(b.close_iso).localeCompare(String(a.close_iso))) as T[];
      }
      if (sql.includes('FROM bill_trackers')) {
        const userId = params[0] as string;
        return trackers
          .filter((t) => t.user_id === userId)
          .sort(
            (a, b) =>
              Number(a.sort_order) - Number(b.sort_order) ||
              String(a.name).localeCompare(String(b.name)),
          ) as T[];
      }
      return [] as T[];
    },
    async getFirstAsync<T>(
      sql: string,
      ...params: unknown[]
    ): Promise<T | null> {
      if (sql.includes('FROM accounts') && sql.includes('lower(name)')) {
        const [userId, name] = params as [string, string];
        const excludeId = sql.includes('AND id != ?')
          ? (params[2] as string)
          : undefined;
        const row = accounts.find(
          (a) =>
            a.user_id === userId &&
            String(a.name).toLowerCase() === name.toLowerCase() &&
            a.id !== excludeId,
        );
        return row ? ({ id: row.id } as T) : null;
      }
      if (sql.includes('FROM bill_trackers') && sql.includes('lower(name)')) {
        const [userId, name] = params as [string, string];
        const excludeId = sql.includes('AND id != ?')
          ? (params[2] as string)
          : undefined;
        const row = trackers.find(
          (t) =>
            t.user_id === userId &&
            String(t.name).toLowerCase() === name.toLowerCase() &&
            t.id !== excludeId,
        );
        return row ? ({ id: row.id } as T) : null;
      }
      if (
        sql.includes('FROM bill_trackers') &&
        sql.includes('WHERE id = ? AND user_id = ?')
      ) {
        const [id, userId] = params as [string, string];
        return (
          (trackers.find((t) => t.id === id && t.user_id === userId) as T) ??
          null
        );
      }
      if (
        sql.includes('FROM bill_tracker_cycles') &&
        sql.includes('AND close_iso = ?')
      ) {
        const [userId, trackerId, closeIso] = params as [string, string, string];
        return (
          (cycles.find(
            (c) =>
              c.user_id === userId &&
              c.tracker_id === trackerId &&
              c.close_iso === closeIso,
          ) as T) ?? null
        );
      }
      if (
        sql.includes('FROM bill_tracker_cycles') &&
        sql.includes('WHERE id = ? AND user_id = ?')
      ) {
        const [id, userId] = params as [string, string];
        return (
          (cycles.find((c) => c.id === id && c.user_id === userId) as T) ?? null
        );
      }
      return null;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO bill_trackers')) {
        const [
          id,
          userId,
          name,
          icon,
          billingCycleDay,
          paymentGraceDays,
          sortOrder,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          string,
          string | null,
          number,
          number,
          number,
          string,
          string,
        ];
        trackers.push({
          id,
          user_id: userId,
          name,
          icon,
          billing_cycle_day: billingCycleDay,
          payment_grace_days: paymentGraceDays,
          sort_order: sortOrder,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.includes('INSERT') && sql.includes('bill_tracker_cycles')) {
        const [
          id,
          userId,
          trackerId,
          closeIso,
          periodStartIso,
          periodEndIso,
          dueIso,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          string,
          string,
          string,
          string,
          string,
          string,
          string,
        ];
        const exists = cycles.some(
          (c) =>
            c.user_id === userId &&
            c.tracker_id === trackerId &&
            c.close_iso === closeIso,
        );
        if (!exists) {
          cycles.push({
            id,
            user_id: userId,
            tracker_id: trackerId,
            close_iso: closeIso,
            period_start_iso: periodStartIso,
            period_end_iso: periodEndIso,
            due_iso: dueIso,
            statement_amount_minor: null,
            paid_ticked: 0,
            paid_ticked_on_iso: null,
            created_at: createdAt,
            updated_at: updatedAt,
          });
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO bill_tracker_payments')) {
        const [
          id,
          userId,
          cycleId,
          amountMinor,
          paidOnIso,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          string,
          number,
          string,
          string,
          string,
        ];
        payments.push({
          id,
          user_id: userId,
          cycle_id: cycleId,
          amount_minor: amountMinor,
          paid_on_iso: paidOnIso,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE bill_tracker_cycles') && sql.includes('statement_amount_minor')) {
        const [amountMinor, updatedAt, cycleId, userId] = params as [
          number | null,
          string,
          string,
          string,
        ];
        const row = cycles.find((c) => c.id === cycleId && c.user_id === userId);
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.statement_amount_minor = amountMinor;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE bill_tracker_payments')) {
        const [amountMinor, paidOnIso, updatedAt, paymentId, userId] = params as [
          number,
          string,
          string,
          string,
          string,
        ];
        const row = payments.find(
          (p) => p.id === paymentId && p.user_id === userId,
        );
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.amount_minor = amountMinor;
        row.paid_on_iso = paidOnIso;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM bill_tracker_payments')) {
        const [paymentId, userId] = params as [string, string];
        const idx = payments.findIndex(
          (p) => p.id === paymentId && p.user_id === userId,
        );
        if (idx < 0) return { changes: 0, lastInsertRowId: 0 };
        payments.splice(idx, 1);
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    },
  };

  return { db: db as unknown as AppDatabase };
}

const trackerInput = {
  name: 'Electricity',
  icon: null,
  billingCycleDay: 13,
  paymentGraceDays: 20,
};

describe('bill tracker storage CRUD', () => {
  beforeEach(() => {
    mockIdSeq = 0;
  });

  it('creates a tracker and rejects a name that clashes with an account', async () => {
    const { db } = createMemoryDb();
    const created = await createBillTracker(db, 'user-1', trackerInput);
    expect(created.name).toBe('Electricity');
    expect(created.billingCycleDay).toBe(13);
    expect(created.id).toBe('bt-1');

    await expect(
      createBillTracker(db, 'user-1', {
        ...trackerInput,
        name: 'HDFC Bank',
      }),
    ).rejects.toThrow(ledgerNameClashMessage('account'));
  });

  it('add / update / delete cycle payment; fully-paid maths matches domain', async () => {
    const { db } = createMemoryDb();
    const tracker = await createBillTracker(db, 'user-1', trackerInput);
    const cycle = await ensureLastClosedCycle(
      db,
      'user-1',
      tracker,
      '2026-08-14',
    );
    expect(cycle).not.toBeNull();
    expect(cycle!.closeIso).toBe('2026-08-13');

    await setCycleStatementAmount(db, 'user-1', cycle!.id, 10_000_00);
    const first = await addCyclePayment(
      db,
      'user-1',
      cycle!.id,
      4_000_00,
      '2026-08-20',
    );

    let loaded = await listBillTrackerCycles(db, 'user-1', tracker.id);
    let row = loaded.find((c) => c.id === cycle!.id)!;
    const partialSum = paymentSumMinor(row.payments);
    expect(partialSum).toBe(4_000_00);
    expect(
      mathsCoversStatement({
        statementAmountMinor: row.statementAmountMinor,
        paymentSumMinor: partialSum,
        paymentCount: row.payments.length,
      }),
    ).toBe(false);
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: row.statementAmountMinor,
        paymentSumMinor: partialSum,
        paymentCount: row.payments.length,
        ticked: row.paidTicked,
      }),
    ).toBe(false);

    await updateCyclePayment(db, 'user-1', first.id, 10_000_00, '2026-08-21');
    loaded = await listBillTrackerCycles(db, 'user-1', tracker.id);
    row = loaded.find((c) => c.id === cycle!.id)!;
    const coveredSum = paymentSumMinor(row.payments);
    expect(coveredSum).toBe(10_000_00);
    expect(
      mathsCoversStatement({
        statementAmountMinor: row.statementAmountMinor,
        paymentSumMinor: coveredSum,
        paymentCount: row.payments.length,
      }),
    ).toBe(true);
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: row.statementAmountMinor,
        paymentSumMinor: coveredSum,
        paymentCount: row.payments.length,
        ticked: false,
      }),
    ).toBe(true);

    await deleteCyclePayment(db, 'user-1', first.id);
    loaded = await listBillTrackerCycles(db, 'user-1', tracker.id);
    row = loaded.find((c) => c.id === cycle!.id)!;
    expect(row.payments).toHaveLength(0);
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: row.statementAmountMinor,
        paymentSumMinor: paymentSumMinor(row.payments),
        paymentCount: row.payments.length,
        ticked: false,
      }),
    ).toBe(false);
  });
});
