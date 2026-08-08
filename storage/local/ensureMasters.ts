/**
 * Ensure starter masters exist for existing profiles (migration / upgrade path).
 * Fresh installs get the full pack from `buildSeedPlan`.
 */

import type { AppDatabase } from './dbWrite';
import { ensureSystemOthersCategories } from './categories';
import { newId, nowIso } from './ids';
import {
  STARTER_CASHBACK_PERCENTS,
  STARTER_CATEGORIES,
  STARTER_PAYMENT_MODES,
} from './masterSeeds';

/**
 * Backfill sort_order columns and seed missing starters for one user.
 * Idempotent: only inserts when the global list for that master type is empty
 * (aside from system Others for categories).
 */
export async function ensureStarterMasters(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  await ensureSystemOthersCategories(db, userId);

  const catCount = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM categories
     WHERE user_id = ? AND is_system = 0 AND account_id IS NULL`,
    userId,
  );
  if ((catCount?.c ?? 0) === 0) {
    await seedStarterCategories(db, userId);
  }

  const modeCount = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM payment_modes
     WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );
  if ((modeCount?.c ?? 0) === 0) {
    await seedStarterPaymentModes(db, userId);
  }

  const cashbackCount = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM cashback_rates
     WHERE user_id = ? AND account_id IS NULL`,
    userId,
  );
  if ((cashbackCount?.c ?? 0) === 0) {
    await seedStarterCashbackRates(db, userId);
  }
}

async function seedStarterCashbackRates(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();
  let order = 0;
  for (const percent of STARTER_CASHBACK_PERCENTS) {
    await db.runAsync(
      `INSERT INTO cashback_rates (
        id, user_id, percent_bp, account_id, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, NULL, ?, ?, ?)`,
      newId(),
      userId,
      Math.round(percent * 100),
      order++,
      now,
      now,
    );
  }
}

async function seedStarterCategories(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();
  // Keep Others at sort_order 0; append starters after max per kind.
  for (const kind of ['expense', 'income'] as const) {
    const maxRow = await db.getFirstAsync<{ m: number | null }>(
      `SELECT MAX(sort_order) AS m FROM categories
       WHERE user_id = ? AND kind = ? AND account_id IS NULL`,
      userId,
      kind,
    );
    let next = (maxRow?.m ?? -1) + 1;
    for (const cat of STARTER_CATEGORIES.filter((c) => c.kind === kind)) {
      const categoryId = newId();
      await db.runAsync(
        `INSERT INTO categories (
          id, user_id, name, kind, account_id, is_system, is_investment, icon, sort_order,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, NULL, 0, 0, ?, ?, ?, ?)`,
        categoryId,
        userId,
        cat.name,
        cat.kind,
        cat.icon,
        next++,
        now,
        now,
      );
      let subOrder = 0;
      for (const sub of cat.subcategories ?? []) {
        await db.runAsync(
          `INSERT INTO subcategories (
            id, user_id, category_id, name, account_id, icon, sort_order,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
          newId(),
          userId,
          categoryId,
          sub.name,
          sub.icon,
          subOrder++,
          now,
          now,
        );
      }
    }
  }
}

async function seedStarterPaymentModes(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const now = nowIso();
  let order = 0;
  for (const mode of STARTER_PAYMENT_MODES) {
    await db.runAsync(
      `INSERT INTO payment_modes (
        id, user_id, name, account_id, icon, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?)`,
      newId(),
      userId,
      mode.name,
      mode.icon,
      order++,
      now,
      now,
    );
  }
}
