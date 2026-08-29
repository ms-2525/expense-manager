/**
 * Cashback rates master — percent_bp is identity; txs store the number, not a FK.
 * Scope: Global by default; pass accountId for Account-wise (ticket 06).
 */

import { z } from 'zod';

import {
  nextSortOrder,
  planAlphabeticalListOrder,
  type SortDirection,
} from '@/domain/listOrder';
import {
  CASHBACK_PERCENT_BP_MAX,
  formatBpAsPercent,
  parsePercentToBp,
} from '@/domain/money';

import { runDbWrite, runDbWriteOrInTxn, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { masterListWhere, type MasterListOpts } from './masterListWhere';
import { isUniqueConstraintError } from './sqliteErrors';

export type CashbackRate = {
  id: string;
  userId: string;
  percentBp: number;
  accountId: string | null;
  sortOrder: number;
};

type DbRow = {
  id: string;
  user_id: string;
  percent_bp: number;
  account_id: string | null;
  sort_order: number;
};

function mapRow(row: DbRow): CashbackRate {
  return {
    id: row.id,
    userId: row.user_id,
    percentBp: row.percent_bp,
    accountId: row.account_id,
    sortOrder: row.sort_order,
  };
}

const SELECT_COLS =
  'id, user_id, percent_bp, account_id, sort_order' as const;

/** Accept display percent string or already-parsed bp. */
export const cashbackRateInputSchema = z
  .object({
    percentBp: z
      .number()
      .int()
      .min(0)
      .max(CASHBACK_PERCENT_BP_MAX)
      .optional(),
    /** Display e.g. "1.75" — used when percentBp omitted. */
    percent: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.percentBp == null && (val.percent == null || !val.percent.trim())) {
      ctx.addIssue({
        code: 'custom',
        message: 'Percentage is required.',
        path: ['percent'],
      });
    }
  });

export type CashbackRateInput = z.input<typeof cashbackRateInputSchema>;

function resolvePercentBp(input: CashbackRateInput): number {
  if (input.percentBp != null) {
    const n = input.percentBp;
    if (!Number.isInteger(n) || n < 0 || n > CASHBACK_PERCENT_BP_MAX) {
      throw new Error('Cashback % out of range.');
    }
    if (n === 0) {
      throw new Error('Cashback % must be greater than 0.');
    }
    return n;
  }
  const bp = parsePercentToBp(input.percent ?? '');
  if (bp === 0) {
    throw new Error('Cashback % must be greater than 0.');
  }
  return bp;
}

export async function listCashbackRates(
  db: AppDatabase,
  userId: string,
  opts?: MasterListOpts,
): Promise<CashbackRate[]> {
  const where = masterListWhere(opts);
  const rows = await db.getAllAsync<DbRow>(
    `SELECT ${SELECT_COLS}
     FROM cashback_rates
     WHERE ${where.sql}
     ORDER BY sort_order ASC, percent_bp ASC`,
    userId,
    ...where.params,
  );
  return rows.map(mapRow);
}

export async function getCashbackRate(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<CashbackRate | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT ${SELECT_COLS}
     FROM cashback_rates
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createCashbackRate(
  db: AppDatabase,
  userId: string,
  input: CashbackRateInput,
  opts?: { accountId?: string | null },
): Promise<CashbackRate> {
  cashbackRateInputSchema.parse(input);
  const percentBp = resolvePercentBp(input);
  const accountId =
    opts?.accountId != null && opts.accountId !== '' ? opts.accountId : null;
  const existing = await listCashbackRates(db, userId, {
    accountId: accountId ?? undefined,
  });
  const sortOrder = nextSortOrder(existing.map((r) => r.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWriteOrInTxn(db, async () => {
      await db.runAsync(
        `INSERT INTO cashback_rates (
          id, user_id, percent_bp, account_id, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        id,
        userId,
        percentBp,
        accountId,
        sortOrder,
        now,
        now,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error(
        `A cashback rate of ${formatBpAsPercent(percentBp)}% already exists.`,
      );
    }
    throw error;
  }

  const created = await getCashbackRate(db, userId, id);
  if (!created) throw new Error('Cashback rate was not saved. Please try again.');
  return created;
}

export async function updateCashbackRate(
  db: AppDatabase,
  userId: string,
  id: string,
  input: CashbackRateInput,
): Promise<CashbackRate> {
  cashbackRateInputSchema.parse(input);
  const existing = await getCashbackRate(db, userId, id);
  if (!existing) throw new Error('Cashback rate not found.');

  const percentBp = resolvePercentBp(input);
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE cashback_rates SET percent_bp = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        percentBp,
        now,
        userId,
        id,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error(
        `A cashback rate of ${formatBpAsPercent(percentBp)}% already exists.`,
      );
    }
    throw error;
  }

  const updated = await getCashbackRate(db, userId, id);
  if (!updated) {
    throw new Error('Cashback rate was not updated. Please try again.');
  }
  return updated;
}

export async function reorderCashbackRates(
  db: AppDatabase,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  if (orderedIds.length === 0) return;
  const dense = buildDenseSortOrderUpdate(
    'cashback_rates',
    'id',
    orderedIds,
    userId,
  );
  if (!dense) return;
  await runDbWrite(async () => {
    await db.runAsync(dense.sql, ...dense.params);
  });
}

/** Sort by percent value (toolbar A→Z = low→high, Z→A = high→low). */
export async function sortCashbackRatesByPercent(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
  opts?: MasterListOpts,
): Promise<CashbackRate[]> {
  const rows = await listCashbackRates(db, userId, opts);
  const plan = planAlphabeticalListOrder(rows, {
    getId: (r) => r.id,
    // Zero-pad so string sort matches numeric order for up to 1000.00%.
    getSortKey: (r) => String(r.percentBp).padStart(6, '0'),
    direction,
  });
  for (const ids of plan.orderedIdGroups) {
    await reorderCashbackRates(db, userId, ids);
  }
  return plan.rows;
}

/**
 * Rates are not FKs on transactions — impact is always none.
 * Kept for SimpleMasterManageScreen symmetry.
 */
export async function countTransactionsUsingCashbackRate(
  _db: AppDatabase,
  _userId: string,
  _id: string,
): Promise<number> {
  return 0;
}

export async function deleteCashbackRate(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await getCashbackRate(db, userId, id);
  if (!existing) throw new Error('Cashback rate not found.');

  await runDbWrite(async () => {
    await db.runAsync(
      `DELETE FROM cashback_rates WHERE user_id = ? AND id = ?`,
      userId,
      id,
    );
  });
}

export type { MasterListOpts, SortDirection };
