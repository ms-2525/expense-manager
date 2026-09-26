/**
 * Map SQLite / driver errors to product language at the storage boundary.
 */

/**
 * True when a UNIQUE or PRIMARY KEY constraint failed (duplicate name, etc.).
 * Deliberately tight: bare "constraint" / FK / CHECK must not look like
 * “name already exists” (ticket 04d).
 */
export function isUniqueConstraintError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);

  // Standard SQLite wording: "UNIQUE constraint failed: table.column"
  if (/unique\s+constraint\s+failed/i.test(message)) return true;

  // Driver / extended result codes
  if (/SQLITE_CONSTRAINT_UNIQUE/i.test(message)) return true;
  if (/SQLITE_CONSTRAINT_PRIMARYKEY/i.test(message)) return true;

  // PRIMARY KEY is a uniqueness failure (duplicate id)
  if (/PRIMARY KEY/i.test(message) && /constraint/i.test(message)) return true;
  if (message.includes('PRIMARY KEY must be unique')) return true;

  // Named unique indexes used by this app (when the message only names the index)
  if (message.includes('idx_accounts_user_name')) return true;
  if (message.includes('idx_account_types_user_name')) return true;
  if (message.includes('idx_transactions_recurring_occurrence')) return true;
  if (message.includes('idx_bank_check_days_account_date')) return true;

  // "constraint failed" without UNIQUE/PRIMARY is FK/CHECK/NOT NULL — not a name clash
  return false;
}

/** User-visible message from unknown throwables. */
export function userFacingErrorMessage(
  error: unknown,
  fallback: string,
): string {
  return error instanceof Error && error.message.trim()
    ? error.message
    : fallback;
}
