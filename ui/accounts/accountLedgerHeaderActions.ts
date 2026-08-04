/**
 * Which ledger stack header actions to show.
 * Read-only surfaces (e.g. CC statement) keep search; hide create affordances.
 */

export type AccountLedgerHeaderActionFlags = {
  showAdd: boolean;
  showSms: boolean;
  showSearch: boolean;
  showCards: boolean;
};

export function accountLedgerHeaderActionFlags(options: {
  allowAddTransaction: boolean;
  isCreditCard?: boolean;
}): AccountLedgerHeaderActionFlags {
  const allowCreate = options.allowAddTransaction;
  return {
    showAdd: allowCreate,
    showSms: allowCreate,
    showSearch: true,
    // Cards doorway is for editable account ledger chrome, not read-only statement.
    showCards: allowCreate && options.isCreditCard === true,
  };
}
