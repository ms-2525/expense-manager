/**
 * Transactions storage public surface (PRD §10, §27.11).
 * Implementation split for AI maintainability — same export names as before:
 *   transactionTypes · transactionCrud · transactionLedger ·
 *   transactionSearch · transactionHomeMoney
 * Callers should keep importing from `@/storage/local` or this module.
 */

export type {
  Transaction,
  TransactionInput,
  TransactionStatus,
  TransactionType,
  TransactionLinkSearchRow,
} from './transactionTypes';
export {
  formatDisplayTxnId,
  transactionInputSchema,
  transactionStatusLabel,
  transactionToLedgerDelta,
} from './transactionTypes';

export type { CreateTransactionOptions } from './transactionCrud';
export {
  countUserTransactions,
  createTransaction,
  createTransactionInWrite,
  deleteTransaction,
  detachSmsFromTransaction,
  getTransaction,
  getTransactionIdByDisplayId,
  listAllTransactions,
  listDistinctRemarksForAccountAndCategory,
  listLinkedChildren,
  listTransactionsForAccount,
  listTransactionsForSmsDuplicateCheck,
  peekNextDisplayTxnId,
  setTransactionReconciled,
  updateTransaction,
} from './transactionCrud';
export { updateTransactionsCashbackPercentBp } from './transactionCashbackApply';

export type {
  AccountLedger,
  AccountLedgerLine,
  TransactionDetailRunningBalances,
} from './transactionLedger';
export {
  displayAmountForAccount,
  getAccountBalanceMinorOnDate,
  getAccountBalancesThroughDates,
  getAccountLedger,
  getBalanceAfterForAccountTransaction,
  getTransactionDetailRunningBalances,
} from './transactionLedger';

export type { GlobalRecentTransaction } from './transactionSearch';
export {
  enrichTransactionsAsGlobalRecent,
  listGlobalDayTotalsForIsoDates,
  listGlobalRecentTransactions,
  listTransactionsForSearch,
} from './transactionSearch';

export type {
  AccountPeriodStatLine,
  HomeAccountMoneyData,
} from './transactionHomeMoney';
export {
  listAccountBalancesAndLastDates,
  listAccountCurrentBalances,
  listAccountPeriodStatLines,
  listHomeAccountMoneyData,
} from './transactionHomeMoney';
