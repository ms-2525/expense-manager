/**
 * Tags storage (PRD §12.3, §27.9) — Global scope only (ticket 04).
 */

import { z } from 'zod';

import {
  applyAlphabeticalSortOrders,
  nextSortOrder,
  type SortDirection,
} from '@/domain/listOrder';

import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import { buildDenseSortOrderUpdate } from './denseSortUpdate';
import { newId, nowIso } from './ids';
import { isUniqueConstraintError } from './sqliteErrors';

export type Tag = {
  id: string;
  userId: string;
  name: string;
  accountId: string | null;
  sortOrder: number;
};

type DbRow = {
  id: string;
  user_id: string;
  name: string;
  account_id: string | null;
  sort_order: number;
};

function mapRow(row: DbRow): Tag {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    accountId: row.account_id,
    sortOrder: row.sort_order,
  };
}

export const tagInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name is too long'),
});

export type TagInput = z.infer<typeof tagInputSchema>;

export async function listTags(
  db: AppDatabase,
  userId: string,
): Promise<Tag[]> {
  const rows = await db.getAllAsync<DbRow>(
    `SELECT id, user_id, name, account_id, sort_order
     FROM tags
     WHERE user_id = ? AND account_id IS NULL
     ORDER BY sort_order ASC, lower(name) ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function getTag(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<Tag | null> {
  const row = await db.getFirstAsync<DbRow>(
    `SELECT id, user_id, name, account_id, sort_order
     FROM tags
     WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createTag(
  db: AppDatabase,
  userId: string,
  input: TagInput,
): Promise<Tag> {
  const parsed = tagInputSchema.parse(input);
  const existing = await listTags(db, userId);
  const sortOrder = nextSortOrder(existing.map((t) => t.sortOrder));
  const id = newId();
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `INSERT INTO tags (
          id, user_id, name, account_id, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, NULL, ?, ?, ?)`,
        id,
        userId,
        parsed.name,
        sortOrder,
        now,
        now,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A tag with this name already exists.');
    }
    throw error;
  }

  const created = await getTag(db, userId, id);
  if (!created) throw new Error('Tag was not saved. Please try again.');
  return created;
}

export async function updateTag(
  db: AppDatabase,
  userId: string,
  id: string,
  input: TagInput,
): Promise<Tag> {
  const existing = await getTag(db, userId, id);
  if (!existing) throw new Error('Tag not found.');

  const parsed = tagInputSchema.parse(input);
  const now = nowIso();

  try {
    await runDbWrite(async () => {
      await db.runAsync(
        `UPDATE tags SET name = ?, updated_at = ?
         WHERE user_id = ? AND id = ?`,
        parsed.name,
        now,
        userId,
        id,
      );
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new Error('A tag with this name already exists.');
    }
    throw error;
  }

  const updated = await getTag(db, userId, id);
  if (!updated) throw new Error('Tag was not updated. Please try again.');
  return updated;
}

export async function countTransactionTagsUsingTag(
  db: AppDatabase,
  userId: string,
  tagId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM transaction_tags
     WHERE user_id = ? AND tag_id = ?`,
    userId,
    tagId,
  );
  return row?.c ?? 0;
}

/** Delete tag → remove transaction_tags links. */
export async function deleteTag(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await getTag(db, userId, id);
  if (!existing) throw new Error('Tag not found.');

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `DELETE FROM transaction_tags WHERE user_id = ? AND tag_id = ?`,
        userId,
        id,
      );
      await db.runAsync(
        `DELETE FROM tags WHERE user_id = ? AND id = ?`,
        userId,
        id,
      );
    });
  });
}

export async function reorderTags(
  db: AppDatabase,
  userId: string,
  orderedIds: string[],
): Promise<void> {
  if (orderedIds.length === 0) return;
  const update = buildDenseSortOrderUpdate('tags', 'id', orderedIds, userId);
  if (!update) return;
  await runDbWrite(async () => {
    await db.runAsync(update.sql, ...update.params);
  });
}

export async function sortTagsAlphabetically(
  db: AppDatabase,
  userId: string,
  direction: SortDirection,
): Promise<Tag[]> {
  const tags = await listTags(db, userId);
  const orderedIds = applyAlphabeticalSortOrders(
    tags,
    (t) => t.id,
    (t) => t.name,
    direction,
  ).map((a) => a.id);
  await reorderTags(db, userId, orderedIds);
  return listTags(db, userId);
}
