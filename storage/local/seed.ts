import type { SQLiteBindValue } from 'expo-sqlite';

import type { DataMode } from '@/storage/mode/dataMode';

import { newId, nowIso } from './ids';

export const MASTER_TYPES = [
  'category',
  'subcategory',
  'payment_mode',
  'tag',
  'payee',
] as const;

export type SeedStatement = {
  sql: string;
  params: SQLiteBindValue[];
};

export type SeedPlan = {
  userId: string;
  dataMode: DataMode;
  createdAt: string;
  statements: SeedStatement[];
};

/**
 * First-run seed: profile defaults, five global scopes, system Others (income + expense).
 * PRD §27.16 / ticket 02.
 */
export function buildSeedPlan(dataMode: DataMode, userId = newId()): SeedPlan {
  const createdAt = nowIso();
  const statements: SeedPlan['statements'] = [];

  statements.push({
    sql: `INSERT INTO user_profile (
      id, data_mode, email, display_name,
      currency_symbol, currency_code, fy_start_month,
      home_period_type, home_period_custom_start, home_period_custom_end,
      pin_hash, lifetime_creates_used, lifetime_creates_limit, plan_tier,
      next_display_txn_seq, date_display_format, amount_display_format,
      created_at, updated_at
    ) VALUES (?, ?, NULL, NULL, '₹', 'INR', 4, 'month', NULL, NULL, NULL, 0, 100, 'free', 1, 'DD-MM-YYYY', 'indian', ?, ?)`,
    params: [userId, dataMode, createdAt, createdAt],
  });

  for (const masterType of MASTER_TYPES) {
    statements.push({
      sql: `INSERT INTO master_scope_settings (id, user_id, master_type, scope, updated_at)
            VALUES (?, ?, ?, 'global', ?)`,
      params: [newId(), userId, masterType, createdAt],
    });
  }

  for (const kind of ['income', 'expense'] as const) {
    statements.push({
      sql: `INSERT INTO categories (
        id, user_id, name, kind, account_id, is_system, icon, created_at, updated_at
      ) VALUES (?, ?, 'Others', ?, NULL, 1, NULL, ?, ?)`,
      params: [newId(), userId, kind, createdAt, createdAt],
    });
  }

  // System account types (PRD §27.3b) — name is natural key; Credit card is card-kind.
  const systemTypes: {
    name: string;
    isCreditCard: number;
    sortOrder: number;
  }[] = [
    { name: 'Bank', isCreditCard: 0, sortOrder: 0 },
    { name: 'Cash', isCreditCard: 0, sortOrder: 1 },
    { name: 'Wallet', isCreditCard: 0, sortOrder: 2 },
    { name: 'Credit card', isCreditCard: 1, sortOrder: 3 },
  ];
  for (const t of systemTypes) {
    statements.push({
      sql: `INSERT INTO account_types (
        user_id, name, is_system, is_credit_card, sort_order, created_at, updated_at
      ) VALUES (?, ?, 1, ?, ?, ?, ?)`,
      params: [
        userId,
        t.name,
        t.isCreditCard,
        t.sortOrder,
        createdAt,
        createdAt,
      ],
    });
  }

  return { userId, dataMode, createdAt, statements };
}
