/**
 * Link participant id set — shared by search, ledger paint, and analysis
 * without pulling the full transactions write module.
 */

import type { AppDatabase } from './db';

/**
 * Ids that participate in any link (outbound child or inbound target).
 * Search “Has link”, Home/ledger reconcile meta, analysis isLinked.
 */
export async function listLinkParticipantIds(
  db: AppDatabase,
  userId: string,
): Promise<Set<string>> {
  const rows = await db.getAllAsync<{
    id: string;
    linked_transaction_id: string;
  }>(
    `SELECT id, linked_transaction_id
     FROM transactions
     WHERE user_id = ? AND linked_transaction_id IS NOT NULL`,
    userId,
  );
  const set = new Set<string>();
  for (const r of rows) {
    set.add(r.id);
    set.add(r.linked_transaction_id);
  }
  return set;
}
