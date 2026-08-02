/**
 * Freemium remaining-creates for transaction Accept / Save (ticket 10 / 12).
 *
 * Ticket 12 owns the real paywall. Until then: unlimited stub
 * (`remaining: null`) so Accept is never blocked by freemium.
 */

import type { CreateAllowance } from '@/domain/freemium';

import type { AppDatabase } from './db';
import { countUserTransactions } from './transactions';

/**
 * Remaining creates allowed for Accept / Save / Accept-all.
 * Stub: always unlimited. TODO ticket 12 — wire plan_tier + limits.
 */
export async function getTransactionCreateAllowance(
  _db: AppDatabase,
  _userId: string,
): Promise<CreateAllowance> {
  void countUserTransactions;
  return { remaining: null };
}
