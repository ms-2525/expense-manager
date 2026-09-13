/**
 * Payee SMS aliases table — discard with `features/smsPayeeAliases`.
 */

export const PAYEE_ALIAS_TABLES = ['payee_aliases'] as const;

export function getPayeeAliasCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS payee_aliases (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      payee_id TEXT NOT NULL REFERENCES payees(id) ON DELETE CASCADE,
      alias TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_payee_aliases_user
      ON payee_aliases(user_id)`,

    `CREATE INDEX IF NOT EXISTS idx_payee_aliases_payee
      ON payee_aliases(payee_id, sort_order)`,

    `CREATE UNIQUE INDEX IF NOT EXISTS idx_payee_aliases_payee_alias
      ON payee_aliases(payee_id, lower(alias))`,
  ];
}
