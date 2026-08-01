export {
  applySchema,
  ensureSeeded,
  initializeLocalDatabase,
  listTables,
  openAppDatabase,
  resetDatabaseHandle,
  runDbWrite,
  tableColumns,
  withDbTransaction,
  type AppDatabase,
} from './db';
export {
  ACCOUNT_TYPES,
  accountInputSchema,
  countAccountTransactions,
  createAccount,
  deleteAccount,
  getAccount,
  getAccountDeleteImpact,
  listAccounts,
  listLastTransactionDates,
  reorderAccounts,
  sortAccountsAlphabetically,
  updateAccount,
  type Account,
  type AccountInput,
  type AccountType,
} from './accounts';
export {
  SYSTEM_ACCOUNT_TYPE_NAMES,
  LEGACY_ACCOUNT_TYPE_CODES,
  accountTypeInputSchema,
  countAccountsUsingType,
  createAccountType,
  deleteAccountType,
  ensureSystemAccountTypes,
  getAccountType,
  isCreditCardType,
  listAccountTypes,
  reorderAccountTypes,
  sortAccountTypesAlphabetically,
  updateAccountType,
  type AccountTypeInput,
  type AccountTypeRow,
} from './accountTypes';
export {
  encodeHomePeriodForRow,
  getUserProfile,
  mapHomePeriodFromRow,
  updateAmountDisplayFormat,
  updateCurrency,
  updateDateDisplayFormat,
  updateFyStartMonth,
  updateHomePeriod,
  updateTimeDisplayFormat,
  type UserProfile,
} from './profile';
export {
  DATABASE_NAME,
  PHASE_A_PRODUCT_TABLES,
  PHASE_A_TABLES,
  SCHEMA_VERSION,
} from './schema';
export { buildSeedPlan, MASTER_TYPES } from './seed';
export {
  STARTER_CASHBACK_PERCENTS,
  STARTER_CATEGORIES,
  STARTER_PAYMENT_MODES,
} from './masterSeeds';
export { ensureStarterMasters } from './ensureMasters';
export {
  categoryInputSchema,
  countSubcategoriesByCategory,
  countSubcategoriesForCategory,
  countTransactionsUsingCategory,
  createCategory,
  deleteCategory,
  ensureSystemOthersCategories,
  ensureSystemOthersForAccount,
  getCategory,
  getOthersCategory,
  listCategories,
  reorderCategories,
  sortCategoriesAlphabetically,
  updateCategory,
  type Category,
  type CategoryInput,
  type CategoryListOpts,
} from './categories';
export {
  countTransactionsUsingSubcategory,
  createSubcategory,
  deleteSubcategory,
  getSubcategory,
  listAllSubcategories,
  listSubcategories,
  reorderSubcategories,
  sortSubcategoriesAlphabetically,
  subcategoryInputSchema,
  updateSubcategory,
  type Subcategory,
  type SubcategoryInput,
  type SubcategoryUpdateInput,
} from './subcategories';
export {
  countTransactionsUsingPaymentMode,
  createPaymentMode,
  deletePaymentMode,
  getPaymentMode,
  listPaymentModes,
  paymentModeInputSchema,
  reorderPaymentModes,
  sortPaymentModesAlphabetically,
  updatePaymentMode,
  type PaymentMode,
  type PaymentModeInput,
} from './paymentModes';
export {
  countTransactionTagsUsingTag,
  createTag,
  deleteTag,
  getTag,
  listTags,
  reorderTags,
  sortTagsAlphabetically,
  tagInputSchema,
  updateTag,
  type Tag,
  type TagInput,
} from './tags';
export {
  countTransactionsUsingPayee,
  createPayee,
  deletePayee,
  getPayee,
  listPayees,
  payeeInputSchema,
  reorderPayees,
  sortPayeesAlphabetically,
  updatePayee,
  type Payee,
  type PayeeInput,
} from './payees';
export {
  cashbackRateInputSchema,
  countTransactionsUsingCashbackRate,
  createCashbackRate,
  deleteCashbackRate,
  getCashbackRate,
  listCashbackRates,
  reorderCashbackRates,
  sortCashbackRatesByPercent,
  updateCashbackRate,
  type CashbackRate,
  type CashbackRateInput,
} from './cashbackRates';
export {
  getMasterScope,
  getMasterScopeMap,
  listMasterScopes,
  setMasterScopeRow,
  type MasterScopeSetting,
} from './masterScope';
export {
  convertMasterScope,
  getScopeConversionPreview,
  type ScopeConversionPreview,
} from './masterScopeConversion';
export { countMasterRows } from './masterCounts';
export type { MasterListOpts } from './masterListWhere';
export type { MasterScope, MasterType } from '@/domain/masters';
export { newId, nowIso } from './ids';
export {
  isUniqueConstraintError,
  userFacingErrorMessage,
} from './sqliteErrors';
export {
  buildDenseSortOrderUpdate,
  type DenseSortTable,
} from './denseSortUpdate';
export { normalizeOptionalText } from './normalizeOptionalText';
export { normalizeMasterIcon } from './normalizeMasterIcon';
export {
  createTransaction,
  deleteTransaction,
  displayAmountForAccount,
  formatDisplayTxnId,
  getAccountLedger,
  getTransaction,
  peekNextDisplayTxnId,
  listAccountCurrentBalances,
  listAccountPeriodStatLines,
  listGlobalRecentTransactions,
  listTransactionsForAccount,
  listLinkedChildren,
  listLinkParticipantIds,
  searchTransactionsForLink,
  transactionInputSchema,
  transactionToLedgerDelta,
  updateTransaction,
  type AccountLedger,
  type AccountLedgerLine,
  type AccountPeriodStatLine,
  type GlobalRecentTransaction,
  type Transaction,
  type TransactionInput,
  type TransactionLinkSearchRow,
  type TransactionStatus,
  type TransactionType,
} from './transactions';
