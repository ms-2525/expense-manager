/**
 * Scope-aware master row counts (Settings tiles, account picker).
 */

import type { MasterType } from '@/domain/masters';

import type { AppDatabase } from './dbWrite';
import { masterListWhere, type MasterListOpts } from './masterListWhere';

const MASTER_TABLE: Record<MasterType, string> = {
  category: 'categories',
  subcategory: 'subcategories',
  payment_mode: 'payment_modes',
  tag: 'tags',
  payee: 'payees',
  cashback_rate: 'cashback_rates',
};

/** Count master rows for the given scope filter (global / one account / all). */
export async function countMasterRows(
  db: AppDatabase,
  userId: string,
  masterType: MasterType,
  opts?: MasterListOpts,
): Promise<number> {
  const where = masterListWhere(opts);
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM ${MASTER_TABLE[masterType]}
     WHERE ${where.sql}`,
    userId,
    ...where.params,
  );
  return row?.c ?? 0;
}
