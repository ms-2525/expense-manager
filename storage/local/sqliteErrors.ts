/**
 * Map SQLite / driver errors to product language at the storage boundary.
 */

/** True when a UNIQUE / PK constraint failed (duplicate name, etc.). */
export function isUniqueConstraintError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    /unique/i.test(message) ||
    /constraint/i.test(message) ||
    message.includes('PRIMARY KEY') ||
    message.includes('idx_accounts_user_name') ||
    message.includes('idx_account_types_user_name')
  );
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
