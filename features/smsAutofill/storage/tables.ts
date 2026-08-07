/**
 * Own tables for SMS autofill — created via schema v23+ + ensure helper.
 * Safe to DROP when discarding this feature.
 */

export const SMS_AUTOFILL_TABLES = [
  'sms_autofill_settings',
  'sms_autofill_observations',
] as const;

export function getSmsAutofillCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS sms_autofill_settings (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES user_profile(id),
      category_autofill_enabled INTEGER NOT NULL DEFAULT 0,
      payee_autofill_enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`,

    `CREATE TABLE IF NOT EXISTS sms_autofill_observations (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      signal_key TEXT NOT NULL,
      category_id TEXT,
      subcategory_id TEXT,
      payee_id TEXT,
      transaction_id TEXT,
      created_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_sms_autofill_obs_user_signal
      ON sms_autofill_observations(user_id, signal_key)`,

    `CREATE INDEX IF NOT EXISTS idx_sms_autofill_obs_user
      ON sms_autofill_observations(user_id)`,

    `CREATE INDEX IF NOT EXISTS idx_sms_autofill_obs_user_txn
      ON sms_autofill_observations(user_id, transaction_id)`,
  ];
}
