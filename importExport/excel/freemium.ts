/**
 * Freemium remaining-creates for Excel import (ticket 09 / 12).
 *
 * Ticket 12 owns the real paywall. Until then: unlimited stub
 * (`remaining: null`) so import is never blocked by freemium.
 * When freemium ships, replace the body — keep the return shape.
 */

import type { AppDatabase } from '@/storage/local';
import { countUserTransactions } from '@/storage/local';

export type ImportCreateAllowance = {
  /**
   * How many new transaction rows may still be created.
   * `null` = unlimited (stub / subscribed / limits disabled).
   */
  remaining: number | null;
};

/**
 * Remaining creates allowed for this import.
 * Stub: always unlimited. TODO ticket 12 — wire plan_tier + limits.
 */
export async function getImportCreateAllowance(
  _db: AppDatabase,
  _userId: string,
): Promise<ImportCreateAllowance> {
  // Ticket 12: e.g. free tier → max(0, limit - countUserTransactions(...))
  // Keep count helper import so the real path is one hop away.
  void countUserTransactions;
  return { remaining: null };
}

/** Pure check used by validateImport (no I/O). */
export function freemiumBlocksImport(
  rowCount: number,
  remaining: number | null,
): boolean {
  if (remaining == null) return false;
  return rowCount > remaining;
}
