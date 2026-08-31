/**
 * Cashback cap tables — discard with `features/cashbackCap`.
 */

import { CASHBACK_CAP_PERIOD_KINDS } from '../domain/types';

export const CASHBACK_CAP_TABLES = [
  'cashback_cap_rules',
  'cashback_cap_rule_rates',
  'cashback_cap_period_overrides',
] as const;

const PERIOD_KIND_CHECK = CASHBACK_CAP_PERIOD_KINDS.map((k) => `'${k}'`).join(
  ', ',
);

export function getCashbackCapCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS cashback_cap_rules (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      period_kind TEXT NOT NULL CHECK (period_kind IN (${PERIOD_KIND_CHECK})),
      cap_minor INTEGER NOT NULL CHECK (cap_minor >= 0),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_cashback_cap_rules_user
      ON cashback_cap_rules(user_id)`,

    `CREATE INDEX IF NOT EXISTS idx_cashback_cap_rules_user_account
      ON cashback_cap_rules(user_id, account_id)`,

    `CREATE TABLE IF NOT EXISTS cashback_cap_rule_rates (
      rule_id TEXT NOT NULL REFERENCES cashback_cap_rules(id) ON DELETE CASCADE,
      percent_bp INTEGER NOT NULL
        CHECK (percent_bp >= 0 AND percent_bp <= 100000),
      PRIMARY KEY (rule_id, percent_bp)
    )`,

    `CREATE TABLE IF NOT EXISTS cashback_cap_period_overrides (
      rule_id TEXT NOT NULL REFERENCES cashback_cap_rules(id) ON DELETE CASCADE,
      period_start_iso TEXT NOT NULL,
      reversal_override_minor INTEGER
        CHECK (reversal_override_minor IS NULL OR reversal_override_minor >= 0),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (rule_id, period_start_iso)
    )`,
  ];
}
