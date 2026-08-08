import type { SQLiteBindValue } from 'expo-sqlite';

import { SYSTEM_OTHERS_ICON } from '@/domain/masters';
import type { DataMode } from '@/storage/mode/dataMode';

import { newId, nowIso } from './ids';
import {
  STARTER_CASHBACK_PERCENTS,
  STARTER_CATEGORIES,
  STARTER_PAYMENT_MODES,
} from './masterSeeds';

export const MASTER_TYPES = [
  'category',
  'subcategory',
  'payment_mode',
  'tag',
  'payee',
  'cashback_rate',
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
 * First-run seed: profile defaults, five global scopes, system Others,
 * starter categories/modes, system account types (PRD §27.16 / tickets 02–04).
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
      time_display_format, group_accounts_by_type, created_at, updated_at
    ) VALUES (?, ?, NULL, NULL, '₹', 'INR', 4, 'month', NULL, NULL, NULL, 0, 100, 'free', 1, 'DD-MM-YYYY', 'indian', '24h', 0, ?, ?)`,
    params: [userId, dataMode, createdAt, createdAt],
  });

  for (const masterType of MASTER_TYPES) {
    statements.push({
      sql: `INSERT INTO master_scope_settings (id, user_id, master_type, scope, updated_at)
            VALUES (?, ?, ?, 'global', ?)`,
      params: [newId(), userId, masterType, createdAt],
    });
  }

  // System Others first (sort_order 0 per kind), then starter categories.
  let expenseOrder = 0;
  let incomeOrder = 0;
  for (const kind of ['expense', 'income'] as const) {
    const sortOrder = kind === 'expense' ? expenseOrder++ : incomeOrder++;
    statements.push({
      sql: `INSERT INTO categories (
        id, user_id, name, kind, account_id, is_system, is_investment, icon, sort_order, created_at, updated_at
      ) VALUES (?, ?, 'Others', ?, NULL, 1, 0, ?, ?, ?, ?)`,
      params: [
        newId(),
        userId,
        kind,
        SYSTEM_OTHERS_ICON,
        sortOrder,
        createdAt,
        createdAt,
      ],
    });
  }

  for (const cat of STARTER_CATEGORIES) {
    const categoryId = newId();
    const sortOrder =
      cat.kind === 'expense' ? expenseOrder++ : incomeOrder++;
    statements.push({
      sql: `INSERT INTO categories (
        id, user_id, name, kind, account_id, is_system, is_investment, icon, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, NULL, 0, 0, ?, ?, ?, ?)`,
      params: [
        categoryId,
        userId,
        cat.name,
        cat.kind,
        cat.icon,
        sortOrder,
        createdAt,
        createdAt,
      ],
    });
    let subOrder = 0;
    for (const sub of cat.subcategories ?? []) {
      statements.push({
        sql: `INSERT INTO subcategories (
          id, user_id, category_id, name, account_id, icon, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
        params: [
          newId(),
          userId,
          categoryId,
          sub.name,
          sub.icon,
          subOrder++,
          createdAt,
          createdAt,
        ],
      });
    }
  }

  let modeOrder = 0;
  for (const mode of STARTER_PAYMENT_MODES) {
    statements.push({
      sql: `INSERT INTO payment_modes (
        id, user_id, name, account_id, icon, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?)`,
      params: [
        newId(),
        userId,
        mode.name,
        mode.icon,
        modeOrder++,
        createdAt,
        createdAt,
      ],
    });
  }

  let cashbackOrder = 0;
  for (const percent of STARTER_CASHBACK_PERCENTS) {
    statements.push({
      sql: `INSERT INTO cashback_rates (
        id, user_id, percent_bp, account_id, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, NULL, ?, ?, ?)`,
      params: [
        newId(),
        userId,
        Math.round(percent * 100),
        cashbackOrder++,
        createdAt,
        createdAt,
      ],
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
