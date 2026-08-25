/**
 * Own table for Budget / Wayfinder — created via schema v28 + ensure helper.
 * Safe to DROP when discarding this feature.
 *
 * One table for parent cards and sub rows. Amount is integer minor units.
 * Names are not stored; paint joins live category / subcategory rows.
 */

import { BUDGET_GRAINS } from '../domain/types';

export const BUDGET_TABLES = ['budgets'] as const;

const GRAIN_CHECK = BUDGET_GRAINS.map((g) => `'${g}'`).join(', ');

export function getBudgetCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      category_id TEXT NOT NULL REFERENCES categories(id),
      subcategory_id TEXT REFERENCES subcategories(id),
      parent_budget_id TEXT REFERENCES budgets(id) ON DELETE CASCADE,
      grain TEXT NOT NULL CHECK (grain IN (${GRAIN_CHECK})),
      amount_minor INTEGER NOT NULL,
      start_iso TEXT NOT NULL,
      end_iso TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_budgets_user
      ON budgets(user_id)`,

    `CREATE INDEX IF NOT EXISTS idx_budgets_user_category
      ON budgets(user_id, category_id)`,

    `CREATE INDEX IF NOT EXISTS idx_budgets_parent
      ON budgets(parent_budget_id)`,
  ];
}
