/**
 * Build a single UPDATE that rewrites dense sort_order (0..n-1) for a list.
 * Used by accounts, account types, and future masters — no delete/recreate.
 */

import { assignDenseSortOrders } from '@/domain/listOrder';

export type DenseSortUpdateSql = {
  sql: string;
  params: (string | number)[];
};

/**
 * @param table - SQLite table name (trusted constant, not user input)
 * @param idColumn - primary key / name column used in CASE / IN
 * @param orderedIds - top → bottom order after drag or A→Z
 * @param userId - scopes the update
 */
export type DenseSortTable =
  | 'accounts'
  | 'account_types'
  | 'categories'
  | 'subcategories'
  | 'payment_modes'
  | 'tags'
  | 'payees'
  | 'cashback_rates';

export function buildDenseSortOrderUpdate(
  table: DenseSortTable,
  idColumn: 'id' | 'name',
  orderedIds: string[],
  userId: string,
): DenseSortUpdateSql | null {
  if (orderedIds.length === 0) return null;

  const assignments = assignDenseSortOrders(orderedIds);
  const whenClauses = assignments.map(() => 'WHEN ? THEN ?').join(' ');
  const params: (string | number)[] = [];
  for (const { id, sortOrder } of assignments) {
    params.push(id, sortOrder);
  }
  params.push(userId);
  for (const { id } of assignments) {
    params.push(id);
  }
  const inList = assignments.map(() => '?').join(', ');

  return {
    sql: `UPDATE ${table}
       SET sort_order = CASE ${idColumn} ${whenClauses} ELSE sort_order END
       WHERE user_id = ? AND ${idColumn} IN (${inList})`,
    params,
  };
}
