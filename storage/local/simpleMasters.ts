/**
 * Shared storage path for simple masters: tags, payees, payment modes.
 * Entity modules keep table-specific types, max lengths, and delete cascades;
 * list/get/create/update/reorder/A→Z + unique-name mapping live here once.
 *
 * Scope (ticket 06): default list/create is Global (`account_id` null).
 * Pass `accountId` for Account-wise manage / create for one account.
 */

import { z } from 'zod';

import {
  nextSortOrder,
  planAlphabeticalListOrder,
  type SortDirection,
} from '@/domain/listOrder';

import { runDbWrite, runDbWriteOrInTxn, type AppDatabase } from './dbWrite';
import {
  buildDenseSortOrderUpdate,
  type DenseSortTable,
} from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { masterListWhere, type MasterListOpts } from './masterListWhere';
import { normalizeMasterIcon } from './normalizeMasterIcon';
import { isUniqueConstraintError } from './sqliteErrors';

export type { MasterListOpts } from './masterListWhere';

export type SimpleMasterTable = Extract<
  DenseSortTable,
  'tags' | 'payees' | 'payment_modes'
>;

type DbRowBase = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  sort_order: number;
  icon?: string | null;
};

export type SimpleMasterEntityBase = {
  id: string;
  userId: string;
  name: string;
  accountId: string | null;
  sortOrder: number;
};

export type SimpleMasterWithIcon = SimpleMasterEntityBase & {
  icon: string | null;
};

export type SimpleMasterConfig<TEntity extends SimpleMasterEntityBase> = {
  table: SimpleMasterTable;
  /** When true, SELECT/INSERT/UPDATE include icon and normalize on write. */
  hasIcon: boolean;
  mapRow: (row: DbRowBase) => TEntity;
  uniqueNameMessage: string;
  notFoundMessage: string;
  notSavedMessage: string;
  notUpdatedMessage: string;
};

export function nameInputSchema(maxLen: number) {
  return z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(maxLen, 'Name is too long');
}

/**
 * Accept raw paste / legacy Ionicons keys (up to ~40 chars); write path
 * always reduces to one grapheme or null via normalizeMasterIcon.
 */
export function iconInputSchema() {
  return z.string().trim().max(40).nullable().optional();
}

const SELECT_WITH_ICON =
  'id, user_id, name, account_id, icon, sort_order' as const;
const SELECT_NO_ICON = 'id, user_id, name, account_id, sort_order' as const;

export function createSimpleMasterApi<TEntity extends SimpleMasterEntityBase>(
  config: SimpleMasterConfig<TEntity>,
) {
  const selectCols = config.hasIcon ? SELECT_WITH_ICON : SELECT_NO_ICON;

  async function list(
    db: AppDatabase,
    userId: string,
    opts?: MasterListOpts,
  ): Promise<TEntity[]> {
    const where = masterListWhere(opts);
    const rows = await db.getAllAsync<DbRowBase>(
      `SELECT ${selectCols}
       FROM ${config.table}
       WHERE ${where.sql}
       ORDER BY sort_order ASC, lower(name) ASC`,
      userId,
      ...where.params,
    );
    return rows.map(config.mapRow);
  }

  async function get(
    db: AppDatabase,
    userId: string,
    id: string,
  ): Promise<TEntity | null> {
    const row = await db.getFirstAsync<DbRowBase>(
      `SELECT ${selectCols}
       FROM ${config.table}
       WHERE user_id = ? AND id = ?`,
      userId,
      id,
    );
    return row ? config.mapRow(row) : null;
  }

  type WriteInput = {
    name: string;
    icon?: string | null;
  };

  async function create(
    db: AppDatabase,
    userId: string,
    input: WriteInput,
    opts?: { accountId?: string | null },
  ): Promise<TEntity> {
    const name = input.name;
    const icon = config.hasIcon ? normalizeMasterIcon(input.icon) : undefined;
    const accountId =
      opts?.accountId != null && opts.accountId !== ''
        ? opts.accountId
        : null;
    const existing = await list(db, userId, {
      accountId: accountId ?? undefined,
    });
    const sortOrder = nextSortOrder(existing.map((r) => r.sortOrder));
    const id = newId();
    const now = nowIso();

    try {
      await runDbWriteOrInTxn(db, async () => {
        if (config.hasIcon) {
          await db.runAsync(
            `INSERT INTO ${config.table} (
              id, user_id, name, account_id, icon, sort_order, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            id,
            userId,
            name,
            accountId,
            icon ?? null,
            sortOrder,
            now,
            now,
          );
        } else {
          await db.runAsync(
            `INSERT INTO ${config.table} (
              id, user_id, name, account_id, sort_order, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            id,
            userId,
            name,
            accountId,
            sortOrder,
            now,
            now,
          );
        }
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new Error(config.uniqueNameMessage);
      }
      throw error;
    }

    const created = await get(db, userId, id);
    if (!created) throw new Error(config.notSavedMessage);
    return created;
  }

  async function update(
    db: AppDatabase,
    userId: string,
    id: string,
    input: WriteInput,
  ): Promise<TEntity> {
    const existing = await get(db, userId, id);
    if (!existing) throw new Error(config.notFoundMessage);

    const name = input.name;
    const now = nowIso();
    let icon: string | null | undefined;
    if (config.hasIcon) {
      if (input.icon !== undefined) {
        icon = normalizeMasterIcon(input.icon);
      } else {
        icon =
          'icon' in existing
            ? ((existing as SimpleMasterWithIcon).icon ?? null)
            : null;
      }
    }

    try {
      await runDbWrite(async () => {
        if (config.hasIcon) {
          await db.runAsync(
            `UPDATE ${config.table} SET name = ?, icon = ?, updated_at = ?
             WHERE user_id = ? AND id = ?`,
            name,
            icon ?? null,
            now,
            userId,
            id,
          );
        } else {
          await db.runAsync(
            `UPDATE ${config.table} SET name = ?, updated_at = ?
             WHERE user_id = ? AND id = ?`,
            name,
            now,
            userId,
            id,
          );
        }
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new Error(config.uniqueNameMessage);
      }
      throw error;
    }

    const updated = await get(db, userId, id);
    if (!updated) throw new Error(config.notUpdatedMessage);
    return updated;
  }

  async function reorder(
    db: AppDatabase,
    userId: string,
    orderedIds: string[],
  ): Promise<void> {
    if (orderedIds.length === 0) return;
    const dense = buildDenseSortOrderUpdate(
      config.table,
      'id',
      orderedIds,
      userId,
    );
    if (!dense) return;
    await runDbWrite(async () => {
      await db.runAsync(dense.sql, ...dense.params);
    });
  }

  async function sortAlphabetically(
    db: AppDatabase,
    userId: string,
    direction: SortDirection,
    opts?: MasterListOpts,
  ): Promise<TEntity[]> {
    const rows = await list(db, userId, opts);
    const plan = planAlphabeticalListOrder(rows, {
      getId: (r) => r.id,
      getSortKey: (r) => r.name,
      direction,
    });
    for (const ids of plan.orderedIdGroups) {
      await reorder(db, userId, ids);
    }
    return plan.rows;
  }

  return {
    list,
    get,
    create,
    update,
    reorder,
    sortAlphabetically,
  };
}
