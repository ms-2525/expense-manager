/**
 * Shared SQLite write helpers — no imports of domain tables/seed.
 * Kept separate from `db.ts` so modules like `accountTypes` can use the
 * write queue without creating a require cycle (db → accountTypes → db).
 */

import type { SQLiteDatabase } from 'expo-sqlite';

export type AppDatabase = SQLiteDatabase;

/** Serialize writers so BEGIN/COMMIT never interleave on one connection. */
let dbWriteChain: Promise<unknown> = Promise.resolve();

/** Test helper — clear the write queue (call with resetDatabaseHandle). */
export function resetDbWriteChain(): void {
  dbWriteChain = Promise.resolve();
}

/**
 * Run a write without overlapping another write on the shared connection.
 */
export function runDbWrite<T>(task: () => Promise<T>): Promise<T> {
  const result = dbWriteChain.then(task, task);
  dbWriteChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

/**
 * Nested `runDbWrite` deadlocks (the inner task waits for the outer to finish).
 * When the caller already holds BEGIN, run `task` unqueued on this connection.
 */
export async function runDbWriteOrInTxn<T>(
  db: AppDatabase,
  task: () => Promise<T>,
): Promise<T> {
  if (typeof db.isInTransactionSync === 'function' && db.isInTransactionSync()) {
    return task();
  }
  return runDbWrite(task);
}

/**
 * Safe transaction helper.
 *
 * expo-sqlite's `withTransactionAsync` always runs `ROLLBACK` in `catch`.
 * When COMMIT already ended the txn (or BEGIN never stuck), that second
 * `execAsync('ROLLBACK')` rejects with:
 *   "cannot rollback - no transaction is active"
 */
export async function withDbTransaction(
  db: AppDatabase,
  task: () => Promise<void>,
): Promise<void> {
  await db.execAsync('BEGIN IMMEDIATE');
  try {
    await task();
    await db.execAsync('COMMIT');
  } catch (error) {
    try {
      if (db.isInTransactionSync()) {
        await db.execAsync('ROLLBACK');
      }
    } catch {
      // Ignore "cannot rollback - no transaction is active".
    }
    throw error;
  }
}

/**
 * Read several tables from one SQLite snapshot. Nested calls inside an open
 * transaction reuse it so a combined export reads one consistent ledger.
 */
export async function runDbReadSnapshot<T>(
  db: AppDatabase,
  task: () => Promise<T>,
): Promise<T> {
  if (typeof db.isInTransactionSync === 'function' && db.isInTransactionSync()) {
    return task();
  }
  return runDbWrite(async () => {
    let result: T | undefined;
    await withDbTransaction(db, async () => {
      result = await task();
    });
    return result as T;
  });
}
