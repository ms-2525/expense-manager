/**
 * Which ledger stack header actions to show.
 * Read-only CC statement: Cashback rates instead of Search; hide create.
 */

export type AccountLedgerHeaderActionFlags = {
  showAdd: boolean;
  showSms: boolean;
  showSearch: boolean;
  /** CC statement: Cashback rates report instead of Search. */
  showCashbackRates: boolean;
};

export function accountLedgerHeaderActionFlags(options: {
  allowAddTransaction: boolean;
  cashbackRatesInsteadOfSearch?: boolean;
}): AccountLedgerHeaderActionFlags {
  const allowCreate = options.allowAddTransaction;
  const rates = options.cashbackRatesInsteadOfSearch === true;
  return {
    showAdd: allowCreate,
    showSms: allowCreate,
    showSearch: !rates,
    showCashbackRates: rates,
  };
}
