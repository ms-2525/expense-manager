/**
 * SMS mappings — SQLite CRUD.
 *
 * Match text is validated by the ticket-01 engine (`parseMatchExpression`)
 * and overlap is rejected with the engine's short form error. Subcategory
 * requires a category, same as the editor.
 */

import { z } from 'zod';

import type { AppDatabase } from '@/storage/local/dbWrite';
import { runDbWrite, withDbTransaction } from '@/storage/local/dbWrite';
import { newId, nowIso } from '@/storage/local/ids';

import {
  MATCH_FORMAT_ERROR,
  findOverlappingMapping,
  overlapErrorMessage,
  parseMatchExpression,
  type SmsMapping,
  type SmsMappingSourceRow,
} from '../domain';

export class SmsMappingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SmsMappingError';
  }
}

const optionalMasterId = z.string().trim().min(1).nullable().optional();

const smsMappingWriteSchema = z
  .object({
    match: z.string().trim().min(1, MATCH_FORMAT_ERROR),
    categoryId: optionalMasterId,
    subcategoryId: optionalMasterId,
    payeeId: optionalMasterId,
  })
  .refine((value) => !value.subcategoryId || Boolean(value.categoryId), {
    message: 'Pick a category before a subcategory.',
    path: ['subcategoryId'],
  });

export type SmsMappingWriteInput = z.input<typeof smsMappingWriteSchema>;

type MappingRow = {
  id: string;
  user_id: string;
  match: string;
  category_id: string | null;
  subcategory_id: string | null;
  payee_id: string | null;
  created_at: string;
  updated_at: string;
};

const MAPPING_COLS =
  'id, user_id, match, category_id, subcategory_id, payee_id, created_at, updated_at';

function mapMapping(row: MappingRow): SmsMapping {
  return {
    id: row.id,
    match: row.match,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    payeeId: row.payee_id,
  };
}

/** Newest last — first-in-list wins a tie in the winning rule. */
export async function listSmsMappings(
  db: AppDatabase,
  userId: string,
): Promise<SmsMapping[]> {
  const rows = await db.getAllAsync<MappingRow>(
    `SELECT ${MAPPING_COLS} FROM sms_mappings
     WHERE user_id = ?
     ORDER BY created_at ASC, id ASC`,
    userId,
  );
  return rows.map(mapMapping);
}

type AnalysisRow = {
  id: string;
  sms_body: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  payee_id: string | null;
};

/**
 * Analyse input rows: SMS-status transactions with a body and at least a
 * category or payee set. Pure engine consumes these.
 */
export async function listSmsMappingAnalysisRows(
  db: AppDatabase,
  userId: string,
): Promise<SmsMappingSourceRow[]> {
  const rows = await db.getAllAsync<AnalysisRow>(
    `SELECT id, sms_body, category_id, subcategory_id, payee_id
     FROM transactions
     WHERE user_id = ?
       AND status = 'sms'
       AND sms_body IS NOT NULL
       AND (category_id IS NOT NULL OR payee_id IS NOT NULL)
     ORDER BY created_at DESC`,
    userId,
  );
  return rows.map((row) => ({
    transactionId: row.id,
    body: row.sms_body,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    payeeId: row.payee_id,
  }));
}

async function findMappingRow(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<MappingRow | null> {
  return db.getFirstAsync<MappingRow>(
    `SELECT ${MAPPING_COLS} FROM sms_mappings WHERE id = ? AND user_id = ?`,
    id,
    userId,
  );
}

export async function getSmsMapping(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<SmsMapping | null> {
  const row = await findMappingRow(db, userId, id);
  return row ? mapMapping(row) : null;
}

function assertParsableMatch(match: string): void {
  if (!parseMatchExpression(match).ok) {
    throw new SmsMappingError(MATCH_FORMAT_ERROR);
  }
}

async function assertNoOverlap(
  db: AppDatabase,
  userId: string,
  match: string,
  exceptId?: string,
): Promise<void> {
  const mappings = await listSmsMappings(db, userId);
  const conflict = findOverlappingMapping(match, mappings, exceptId);
  if (conflict) throw new SmsMappingError(overlapErrorMessage(conflict));
}

export async function createSmsMapping(
  db: AppDatabase,
  userId: string,
  input: SmsMappingWriteInput,
): Promise<SmsMapping> {
  const parsed = smsMappingWriteSchema.parse(input);
  assertParsableMatch(parsed.match);

  const id = newId();
  const now = nowIso();
  let created!: SmsMapping;
  await runDbWrite(async () =>
    withDbTransaction(db, async () => {
      await assertNoOverlap(db, userId, parsed.match);
      await db.runAsync(
        `INSERT INTO sms_mappings
          (id, user_id, match, category_id, subcategory_id, payee_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        userId,
        parsed.match,
        parsed.categoryId ?? null,
        parsed.subcategoryId ?? null,
        parsed.payeeId ?? null,
        now,
        now,
      );
      created = {
        id,
        match: parsed.match,
        categoryId: parsed.categoryId ?? null,
        subcategoryId: parsed.subcategoryId ?? null,
        payeeId: parsed.payeeId ?? null,
      };
    }),
  );
  return created;
}

export async function updateSmsMapping(
  db: AppDatabase,
  userId: string,
  id: string,
  input: SmsMappingWriteInput,
): Promise<SmsMapping> {
  const parsed = smsMappingWriteSchema.parse(input);
  assertParsableMatch(parsed.match);

  const now = nowIso();
  let updated!: SmsMapping;
  await runDbWrite(async () =>
    withDbTransaction(db, async () => {
      const existing = await findMappingRow(db, userId, id);
      if (!existing) throw new SmsMappingError('Mapping not found.');
      await assertNoOverlap(db, userId, parsed.match, id);
      const next = {
        match: parsed.match,
        category_id: parsed.categoryId ?? null,
        subcategory_id: parsed.subcategoryId ?? null,
        payee_id: parsed.payeeId ?? null,
      };
      await db.runAsync(
        `UPDATE sms_mappings
         SET match = ?, category_id = ?, subcategory_id = ?, payee_id = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
        next.match,
        next.category_id,
        next.subcategory_id,
        next.payee_id,
        now,
        id,
        userId,
      );
      updated = mapMapping({ ...existing, ...next, updated_at: now });
    }),
  );
  return updated;
}

export async function deleteSmsMapping(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  await runDbWrite(async () =>
    withDbTransaction(db, async () => {
      await db.runAsync(
        `DELETE FROM sms_mappings WHERE id = ? AND user_id = ?`,
        id,
        userId,
      );
    }),
  );
}

/**
 * Master-delete cleanup — called inside the master's own transaction
 * (same pattern as `deleteBudgetsForCategory`). A deleted master clears
 * the mapping field instead of deleting the owner's rule.
 */
export async function clearSmsMappingCategoryRefs(
  db: AppDatabase,
  userId: string,
  categoryId: string,
): Promise<void> {
  const now = nowIso();
  await db.runAsync(
    `UPDATE sms_mappings SET subcategory_id = NULL, updated_at = ?
     WHERE user_id = ? AND subcategory_id IN (
       SELECT id FROM subcategories WHERE category_id = ? AND user_id = ?
     )`,
    now,
    userId,
    categoryId,
    userId,
  );
  await db.runAsync(
    `UPDATE sms_mappings SET category_id = NULL, updated_at = ?
     WHERE user_id = ? AND category_id = ?`,
    now,
    userId,
    categoryId,
  );
}

export async function clearSmsMappingSubcategoryRefs(
  db: AppDatabase,
  userId: string,
  subcategoryId: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE sms_mappings SET subcategory_id = NULL, updated_at = ?
     WHERE user_id = ? AND subcategory_id = ?`,
    nowIso(),
    userId,
    subcategoryId,
  );
}

export async function clearSmsMappingPayeeRefs(
  db: AppDatabase,
  userId: string,
  payeeId: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE sms_mappings SET payee_id = NULL, updated_at = ?
     WHERE user_id = ? AND payee_id = ?`,
    nowIso(),
    userId,
    payeeId,
  );
}
