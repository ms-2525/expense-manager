/**
 * Archive = closed pot. Pure helpers — no SQLite / React.
 */

export const ARCHIVED_ACCOUNT_CLOSED_MESSAGE =
  'This account is archived. Unarchive it before adding or changing transactions.';

export const EXCEL_ARCHIVED_ACCOUNT_MESSAGE =
  'This account is archived. Unarchive it before importing onto it, or use Full backup to migrate.';

export function partitionAccountsByArchived<T extends { isArchived: boolean }>(
  accounts: readonly T[],
): { active: T[]; archived: T[] } {
  const active: T[] = [];
  const archived: T[] = [];
  for (const account of accounts) {
    if (account.isArchived) archived.push(account);
    else active.push(account);
  }
  return { active, archived };
}

export function transactionTouchesArchivedAccount(
  outflowIsArchived: boolean,
  inflowIsArchived: boolean,
): boolean {
  return outflowIsArchived || inflowIsArchived;
}
