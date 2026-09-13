/**
 * SMS mappings table — discard with `features/smsMappings`.
 */

export const SMS_MAPPING_TABLES = ['sms_mappings'] as const;

export function getSmsMappingCreateStatements(): string[] {
  return [
    `CREATE TABLE IF NOT EXISTS sms_mappings (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL REFERENCES user_profile(id),
      match TEXT NOT NULL,
      category_id TEXT REFERENCES categories(id),
      subcategory_id TEXT REFERENCES subcategories(id),
      payee_id TEXT REFERENCES payees(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_sms_mappings_user
      ON sms_mappings(user_id)`,
  ];
}
