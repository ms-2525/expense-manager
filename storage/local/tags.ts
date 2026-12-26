/**
 * Tags storage (PRD §12.3, §27.9).
 * CRUD / reorder / A→Z via shared simple-master path (04a).
 * Scope: Global by default; pass accountId for Account-wise (ticket 06).
 */

import { z } from 'zod';

import type { SortDirection } from '@/domain/listOrder';
import {
  TAG_NAME_SEPARATOR_ERROR,
  tagNameForStorage,
  tagNameHasSeparator,
} from '@/domain/tags';

import { runDbWrite, withDbTransaction, type AppDatabase } from './dbWrite';
import {
  createSimpleMasterApi,
  type MasterListOpts,
  type SimpleMasterEntityBase,
} from './simpleMasters';

export type Tag = SimpleMasterEntityBase;

/** Persist bare name only — `#` is UI display, never stored. */
export const tagInputSchema = z.object({
  name: z
    .string()
    .transform(tagNameForStorage)
    .pipe(
      z
        .string()
        .min(1, 'Name is required')
        .max(40, 'Name is too long')
        .refine((n) => !tagNameHasSeparator(n), {
          message: TAG_NAME_SEPARATOR_ERROR,
        }),
    ),
});

export type TagInput = z.infer<typeof tagInputSchema>;

const api = createSimpleMasterApi<Tag>({
  table: 'tags',
  hasIcon: false,
  mapRow: (row) => ({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    accountId: row.account_id,
    sortOrder: row.sort_order,
  }),
  uniqueNameMessage: 'A tag with this name already exists.',
  notFoundMessage: 'Tag not found.',
  notSavedMessage: 'Tag was not saved. Please try again.',
  notUpdatedMessage: 'Tag was not updated. Please try again.',
});

export const listTags = api.list;
export const getTag = api.get;
export const reorderTags = api.reorder;
export const sortTagsAlphabetically = api.sortAlphabetically;

export async function createTag(
  db: AppDatabase,
  userId: string,
  input: TagInput,
  opts?: { accountId?: string | null },
): Promise<Tag> {
  const parsed = tagInputSchema.parse(input);
  return api.create(db, userId, parsed, opts);
}

export async function updateTag(
  db: AppDatabase,
  userId: string,
  id: string,
  input: TagInput,
): Promise<Tag> {
  const parsed = tagInputSchema.parse(input);
  return api.update(db, userId, id, parsed);
}

export async function countTransactionTagsUsingTag(
  db: AppDatabase,
  userId: string,
  tagId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT
       (SELECT COUNT(*) FROM transaction_tags
        WHERE user_id = ? AND tag_id = ?)
     + (SELECT COUNT(*) FROM recurring_template_tags
        WHERE user_id = ? AND tag_id = ?) AS c`,
    userId,
    tagId,
    userId,
    tagId,
  );
  return row?.c ?? 0;
}

/** Delete tag → remove transaction and recurring-rule links. */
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
        `DELETE FROM recurring_template_tags WHERE user_id = ? AND tag_id = ?`,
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

export type { MasterListOpts, SortDirection };
