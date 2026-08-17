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
  deleteTransaction,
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

export type {
  AccountLedger,
  AccountLedgerLine,
  TransactionDetailRunningBalances,
} from './transactionLedger';
export {
  displayAmountForAccount,
  getAccountLedger,
  getBalanceAfterForAccountTransaction,
  getTransactionDetailRunningBalances,
} from './transactionLedger';

export type {
  GlobalRecentTransaction,
  TransactionSearchPoolPage,
} from './transactionSearch';
export {
  TRANSACTION_SEARCH_POOL_LIMIT,
  enrichTransactionsAsGlobalRecent,
  listGlobalRecentTransactions,
  listTransactionsForSearch,
  resolveSearchPoolLimit,
  searchTransactionsForLink,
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
