/**
 * Bill tracker SQLite CRUD. Write path: Zod → assertWrite → INSERT/UPDATE.
 * Storage does not import UI.
 */

import { z } from 'zod';

import { assertIsoDate, DateFormatError } from '@/domain/dates';
import { nextSortOrder } from '@/domain/listOrder';
import type { AppDatabase } from '@/storage/local/dbWrite';
import { runDbWrite, withDbTransaction } from '@/storage/local/dbWrite';
import { newId, nowIso } from '@/storage/local/ids';
import { normalizeMasterIcon } from '@/storage/local/normalizeMasterIcon';
import { notifyBillTrackerBooksChanged } from '@/storage/local/paintInvalidation';
import { purgeAttachmentBytesByKeys } from '@/storage/local/attachments';
import { isUniqueConstraintError } from '@/storage/local/sqliteErrors';

import {
  assertPaymentAmountMinor,
  assertTrackerWrite,
  ledgerNameClashMessage,
  type BillTracker,
  type BillTrackerCycle,
  type BillTrackerPayment,
  type BillTrackerWriteInput,
} from '../domain';
import { trackerStatementPair } from '../domain/cycleWindows';
import { assertLedgerNameAvailable } from './nameClash';
import { listBillTrackerNoteAttachmentStorageKeysForTracker } from './notes';

const isoDateSchema = z.string().superRefine((value, ctx) => {
  try {
    assertIsoDate(value);
  } catch (e) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        e instanceof DateFormatError
          ? e.message
          : 'Date must be stored as YYYY-MM-DD',
    });
  }
});

export const billTrackerWriteSchema = z.object({
  name: z.string().min(1).max(80),
  icon: z.string().nullable(),
  billingCycleDay: z.number().int().min(1).max(31),
  paymentGraceDays: z.number().int().min(1).max(45),
});

type TrackerRow = {
  id: string;
  user_id: string;
  name: string;
  icon: string | null;
  billing_cycle_day: number;
  payment_grace_days: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type CycleRow = {
  id: string;
  user_id: string;
  tracker_id: string;
  close_iso: string;
  period_start_iso: string;
  period_end_iso: string;
  due_iso: string;
  statement_amount_minor: number | null;
  paid_ticked: number;
  paid_ticked_on_iso: string | null;
  created_at: string;
  updated_at: string;
};

type PaymentRow = {
  id: string;
  user_id: string;
  cycle_id: string;
  amount_minor: number;
  paid_on_iso: string;
  created_at: string;
  updated_at: string;
};

function mapTracker(row: TrackerRow): BillTracker {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    billingCycleDay: row.billing_cycle_day,
    paymentGraceDays: row.payment_grace_days,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapPayment(row: PaymentRow): BillTrackerPayment {
  return {
    id: row.id,
    cycleId: row.cycle_id,
    amountMinor: row.amount_minor,
    paidOnIso: row.paid_on_iso,
  };
}

function mapCycle(
  row: CycleRow,
  payments: readonly BillTrackerPayment[],
): BillTrackerCycle {
  return {
    id: row.id,
    trackerId: row.tracker_id,
    closeIso: row.close_iso,
    periodStartIso: row.period_start_iso,
    periodEndIso: row.period_end_iso,
    dueIso: row.due_iso,
    statementAmountMinor: row.statement_amount_minor,
    paidTicked: row.paid_ticked === 1,
    paidTickedOnIso: row.paid_ticked_on_iso,
    payments,
  };
}

export async function listBillTrackers(
  db: AppDatabase,
  userId: string,
): Promise<BillTracker[]> {
  const rows = await db.getAllAsync<TrackerRow>(
    `SELECT * FROM bill_trackers WHERE user_id = ? ORDER BY sort_order ASC, name ASC`,
    userId,
  );
  return rows.map(mapTracker);
}

export async function getBillTracker(
  db: AppDatabase,
  userId: string,
  trackerId: string,
): Promise<BillTracker | null> {
  const row = await db.getFirstAsync<TrackerRow>(
    `SELECT * FROM bill_trackers WHERE id = ? AND user_id = ?`,
    trackerId,
    userId,
  );
  return row ? mapTracker(row) : null;
}

export async function countBillTrackers(
  db: AppDatabase,
  userId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM bill_trackers WHERE user_id = ?`,
    userId,
  );
  return row?.c ?? 0;
}

async function listPaymentsForCycles(
  db: AppDatabase,
  userId: string,
  cycleIds: readonly string[],
): Promise<Map<string, BillTrackerPayment[]>> {
  const map = new Map<string, BillTrackerPayment[]>();
  if (cycleIds.length === 0) return map;
  const placeholders = cycleIds.map(() => '?').join(', ');
  const rows = await db.getAllAsync<PaymentRow>(
    `SELECT * FROM bill_tracker_payments
     WHERE user_id = ? AND cycle_id IN (${placeholders})
     ORDER BY paid_on_iso ASC, created_at ASC, id ASC`,
    userId,
    ...cycleIds,
  );
  for (const id of cycleIds) map.set(id, []);
  for (const row of rows) {
    const list = map.get(row.cycle_id) ?? [];
    list.push(mapPayment(row));
    map.set(row.cycle_id, list);
  }
  return map;
}

export async function listBillTrackerCycles(
  db: AppDatabase,
  userId: string,
  trackerId: string,
): Promise<BillTrackerCycle[]> {
  const rows = await db.getAllAsync<CycleRow>(
    `SELECT * FROM bill_tracker_cycles
     WHERE user_id = ? AND tracker_id = ?
     ORDER BY close_iso DESC`,
    userId,
    trackerId,
  );
  const payments = await listPaymentsForCycles(
    db,
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((row) => mapCycle(row, payments.get(row.id) ?? []));
}

export async function getBillTrackerCycleByClose(
  db: AppDatabase,
  userId: string,
  trackerId: string,
  closeIso: string,
): Promise<BillTrackerCycle | null> {
  const row = await db.getFirstAsync<CycleRow>(
    `SELECT * FROM bill_tracker_cycles
     WHERE user_id = ? AND tracker_id = ? AND close_iso = ?`,
    userId,
    trackerId,
    closeIso,
  );
  if (!row) return null;
  const payments = await listPaymentsForCycles(db, userId, [row.id]);
  return mapCycle(row, payments.get(row.id) ?? []);
}

export async function ensureLastClosedCycle(
  db: AppDatabase,
  userId: string,
  tracker: BillTracker,
  todayIso: string,
): Promise<BillTrackerCycle | null> {
  const pair = trackerStatementPair(
    todayIso,
    tracker.billingCycleDay,
    tracker.paymentGraceDays,
  );
  const last = pair.lastClosed;
  if (!last) return null;
  const existing = await getBillTrackerCycleByClose(
    db,
    userId,
    tracker.id,
    last.closeIso,
  );
  if (existing) return existing;

  const id = newId();
  const now = nowIso();
  await runDbWrite(async () => {
    await db.runAsync(
      `INSERT OR IGNORE INTO bill_tracker_cycles (
        id, user_id, tracker_id, close_iso, period_start_iso, period_end_iso,
        due_iso, statement_amount_minor, paid_ticked, paid_ticked_on_iso,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 0, NULL, ?, ?)`,
      id,
      userId,
      tracker.id,
      last.closeIso,
      last.startIso,
      last.closeIso,
      last.dueIso,
      now,
      now,
    );
  });
  notifyBillTrackerBooksChanged(userId, 'accounts');
  return getBillTrackerCycleByClose(db, userId, tracker.id, last.closeIso);
}

export async function createBillTracker(
  db: AppDatabase,
  userId: string,
  input: BillTrackerWriteInput,
): Promise<BillTracker> {
  const parsed = billTrackerWriteSchema.parse(input);
  const data = assertTrackerWrite({
    ...parsed,
    icon: normalizeMasterIcon(parsed.icon),
  });
  await assertLedgerNameAvailable(db, userId, data.name);
  const existing = await listBillTrackers(db, userId);
  const sortOrder = nextSortOrder(existing.map((t) => t.sortOrder));
  const id = newId();
  const now = nowIso();
  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `INSERT INTO bill_trackers (
          id, user_id, name, icon, billing_cycle_day, payment_grace_days,
          sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        userId,
        data.name,
        data.icon,
        data.billingCycleDay,
        data.paymentGraceDays,
        sortOrder,
        now,
        now,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error(ledgerNameClashMessage('tracker'));
    }
    throw error;
  }
  notifyBillTrackerBooksChanged(userId, 'accounts');
  const created = await getBillTracker(db, userId, id);
  if (!created) {
    throw new Error('Bill tracker was not saved. Please try again.');
  }
  return created;
}

export async function updateBillTracker(
  db: AppDatabase,
  userId: string,
  trackerId: string,
  input: BillTrackerWriteInput,
): Promise<BillTracker> {
  const existing = await getBillTracker(db, userId, trackerId);
  if (!existing) {
    throw new Error('Bill tracker not found.');
  }
  const parsed = billTrackerWriteSchema.parse(input);
  const data = assertTrackerWrite({
    ...parsed,
    icon: normalizeMasterIcon(parsed.icon),
  });
  await assertLedgerNameAvailable(db, userId, data.name, {
    trackerId,
  });
  const now = nowIso();
  try {
    await runDbWrite(async () => {
      const result = await db.runAsync(
        `UPDATE bill_trackers SET
          name = ?, icon = ?, billing_cycle_day = ?, payment_grace_days = ?,
          updated_at = ?
         WHERE id = ? AND user_id = ?`,
        data.name,
        data.icon,
        data.billingCycleDay,
        data.paymentGraceDays,
        now,
        trackerId,
        userId,
      );
      if (result.changes === 0) {
        throw new Error('Bill tracker was not updated. Please try again.');
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Bill tracker')) {
      throw error;
    }
    if (isUniqueConstraintError(error)) {
      throw new Error(ledgerNameClashMessage('tracker'));
    }
    throw error;
  }
  notifyBillTrackerBooksChanged(userId, 'accounts');
  const updated = await getBillTracker(db, userId, trackerId);
  if (!updated) {
    throw new Error('Bill tracker was not updated. Please try again.');
  }
  return updated;
}

export async function deleteBillTracker(
  db: AppDatabase,
  userId: string,
  trackerId: string,
): Promise<void> {
  const existing = await getBillTracker(db, userId, trackerId);
  if (!existing) {
    throw new Error('Bill tracker not found.');
  }
  const noteAttachmentKeys =
    await listBillTrackerNoteAttachmentStorageKeysForTracker(
      db,
      userId,
      trackerId,
    );
  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `DELETE FROM bill_trackers WHERE id = ? AND user_id = ?`,
        trackerId,
        userId,
      );
    });
  });
  await purgeAttachmentBytesByKeys(noteAttachmentKeys);
  notifyBillTrackerBooksChanged(userId, 'accounts');
}

export async function setCycleStatementAmount(
  db: AppDatabase,
  userId: string,
  cycleId: string,
  amountMinor: number | null,
): Promise<void> {
  if (amountMinor != null) {
    if (!Number.isInteger(amountMinor) || amountMinor < 0) {
      throw new Error('Statement amount must be a whole amount of 0 or more.');
    }
  }
  const now = nowIso();
  await runDbWrite(async () => {
    const result = await db.runAsync(
      `UPDATE bill_tracker_cycles
       SET statement_amount_minor = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      amountMinor,
      now,
      cycleId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Statement was not saved. Please try again.');
    }
  });
  notifyBillTrackerBooksChanged(userId, 'ledger');
}

export async function setCyclePaidTick(
  db: AppDatabase,
  userId: string,
  cycleId: string,
  ticked: boolean,
  tickedOnIso: string | null,
): Promise<void> {
  if (ticked && tickedOnIso) {
    isoDateSchema.parse(tickedOnIso);
  }
  const now = nowIso();
  await runDbWrite(async () => {
    const result = await db.runAsync(
      `UPDATE bill_tracker_cycles
       SET paid_ticked = ?, paid_ticked_on_iso = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      ticked ? 1 : 0,
      ticked ? tickedOnIso : null,
      now,
      cycleId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Paid status was not saved. Please try again.');
    }
  });
  notifyBillTrackerBooksChanged(userId, 'ledger');
}

export async function addCyclePayment(
  db: AppDatabase,
  userId: string,
  cycleId: string,
  amountMinor: number,
  paidOnIso: string,
): Promise<BillTrackerPayment> {
  assertPaymentAmountMinor(amountMinor);
  isoDateSchema.parse(paidOnIso);
  const cycle = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM bill_tracker_cycles WHERE id = ? AND user_id = ?`,
    cycleId,
    userId,
  );
  if (!cycle) {
    throw new Error('Statement not found.');
  }
  const id = newId();
  const now = nowIso();
  await runDbWrite(async () => {
    await db.runAsync(
      `INSERT INTO bill_tracker_payments (
        id, user_id, cycle_id, amount_minor, paid_on_iso, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      userId,
      cycleId,
      amountMinor,
      paidOnIso,
      now,
      now,
    );
  });
  notifyBillTrackerBooksChanged(userId, 'ledger');
  return {
    id,
    cycleId,
    amountMinor,
    paidOnIso,
  };
}

export async function updateCyclePayment(
  db: AppDatabase,
  userId: string,
  paymentId: string,
  amountMinor: number,
  paidOnIso: string,
): Promise<void> {
  assertPaymentAmountMinor(amountMinor);
  isoDateSchema.parse(paidOnIso);
  const now = nowIso();
  await runDbWrite(async () => {
    const result = await db.runAsync(
      `UPDATE bill_tracker_payments
       SET amount_minor = ?, paid_on_iso = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      amountMinor,
      paidOnIso,
      now,
      paymentId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Payment was not updated. Please try again.');
    }
  });
  notifyBillTrackerBooksChanged(userId, 'ledger');
}

export async function deleteCyclePayment(
  db: AppDatabase,
  userId: string,
  paymentId: string,
): Promise<void> {
  await runDbWrite(async () => {
    const result = await db.runAsync(
      `DELETE FROM bill_tracker_payments WHERE id = ? AND user_id = ?`,
      paymentId,
      userId,
    );
    if (result.changes === 0) {
      throw new Error('Payment was not deleted. Please try again.');
    }
  });
  notifyBillTrackerBooksChanged(userId, 'ledger');
}

export type BillTrackerHubRow = {
  tracker: BillTracker;
  lastClosed: BillTrackerCycle | null;
  current: {
    startIso: string;
    closeIso: string;
    dueIso: string;
  };
};

export async function loadBillTrackerHubRows(
  db: AppDatabase,
  userId: string,
  todayIso: string,
): Promise<BillTrackerHubRow[]> {
  const trackers = await listBillTrackers(db, userId);
  const out: BillTrackerHubRow[] = [];
  for (const tracker of trackers) {
    const lastClosed = await ensureLastClosedCycle(
      db,
      userId,
      tracker,
      todayIso,
    );
    const pair = trackerStatementPair(
      todayIso,
      tracker.billingCycleDay,
      tracker.paymentGraceDays,
    );
    out.push({
      tracker,
      lastClosed,
      current: {
        startIso: pair.current.startIso,
        closeIso: pair.current.closeIso,
        dueIso: pair.current.dueIso,
      },
    });
  }
  return out;
}
