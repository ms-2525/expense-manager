/**
 * Shared WHERE clause for scoped master list queries (Global vs Account-wise).
 */

/** Filter for list / sort / next sort_order. */
export type MasterListOpts = {
  /**
   * null/undefined = Global rows (`account_id IS NULL`).
   * string = Account-wise rows for that account.
   */
  accountId?: string | null;
  /** When true, return every row for the user (any account_id). */
  allAccounts?: boolean;
};

export type SqlWhereClause = {
  sql: string;
  params: (string | number)[];
};

/**
 * `user_id = ?` plus account scope: all accounts, one account, or Global (null).
 * Caller binds `userId` as the first query param before `params`.
 */
export function masterListWhere(opts?: MasterListOpts): SqlWhereClause {
  if (opts?.allAccounts) {
    return { sql: 'user_id = ?', params: [] };
  }
  if (opts?.accountId != null && opts.accountId !== '') {
    return {
      sql: 'user_id = ? AND account_id = ?',
      params: [opts.accountId],
    };
  }
  return { sql: 'user_id = ? AND account_id IS NULL', params: [] };
}
