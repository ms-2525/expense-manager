export {
  applySchema,
  ensureSeeded,
  initializeLocalDatabase,
  listTables,
  openAppDatabase,
  resetDatabaseHandle,
  runDbWrite,
  runDbWriteOrInTxn,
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
  listAccountsIncludingArchived,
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
  updateGroupAccountsByType,
  updateCardPaymentReminderPrefs,
  updateHomePeriod,
  updateTimeDisplayFormat,
  type CardPaymentReminderPrefs,
  type UserProfile,
} from './profile';
export {
  clearAppPin,
  getPinHash,
  hashAppPin,
  isAppPinEnabled,
  setAppPin,
  verifyAppPin,
  verifyAppPinHash,
} from './pin';
export { wipeAllLocalUserData } from './wipeLocalData';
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
export { loadTagNameMap } from './masterLookups';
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
  DEFAULT_SMS_KEYWORDS,
  addSmsAccountKeyword,
  clearCancelledSmsFingerprints,
  clearSmsFingerprintAdded,
  clearSmsFingerprintsForAccountTransactions,
  clearSmsFingerprintsForTransaction,
  ensureSmsHelperStore,
  getSmsFingerprint,
  getSmsHelperSettings,
  getSmsSyncState,
  listSmsAccountKeywords,
  listSmsFingerprints,
  migrateSmsFingerprintState,
  removeSmsAccountKeyword,
  clearSmsAccountKeywords,
  updateSmsHelperSettings,
  updateSmsHelperFeatureToggles,
  updateSmsSyncWatermark,
  upsertSmsFingerprintAdded,
  upsertSmsFingerprintCancelled,
  type SmsAccountKeyword,
  type SmsFingerprintRow,
  type SmsFingerprintState,
  type SmsHelperSettings,
  type SmsHelperFeatureToggles,
  type SmsSyncState,
} from './smsHelper';
export type { SmsKeywordGroups } from './smsKeywordDefaults';
export {
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
  writeAccountLedgerPresentationCache,
  readAccountLedgerPresentationCache,
  invalidateAccountLedgerMemoryCache,
  clearAccountLedgerMemoryCache,
  type AccountLedgerPaintCache,
} from './accountLedgerMemoryCache';
export {
  readHomeMoneyPaintCache,
  writeHomeMoneyPaintCache,
  invalidateHomeMoneyPaintCache,
  clearHomeMoneyPaintCache,
  type HomeMoneyPaintCache,
} from './homeMoneyPaintCache';
export {
  readCardsHubPaintCache,
  writeCardsHubPaintCache,
  invalidateCardsHubPaintCache,
  clearCardsHubPaintCache,
  type CardsHubPaintCache,
} from './cardsHubPaintCache';
export {
  readGlobalRecentPaintCache,
  writeGlobalRecentPaintCache,
  invalidateGlobalRecentPaintCache,
  clearGlobalRecentPaintCache,
  type GlobalRecentPaintCache,
} from './globalRecentPaintCache';
export {
  getPaintEpoch,
  bumpPaintEpoch,
  isPaintEpochCurrent,
  resetPaintEpochForTests,
} from './paintEpoch';
export {
  setPaintLoadTimingEnabled,
  isPaintLoadTimingEnabled,
  withPaintLoadTiming,
} from './paintLoadTiming';
export {
  ACCOUNT_BOOKS_INVALIDATION_ALL_USERS,
  invalidatePaintsForAccounts,
  invalidatePaintsForAttachmentChange,
  clearAllPaints,
  subscribeAccountBooksInvalidation,
  resetAccountBooksInvalidationListenersForTests,
  type AccountBooksInvalidationKind,
} from './paintInvalidation';
export {
  countUserTransactions,
  createTransaction,
  createTransactionInWrite,
  deleteTransaction,
  detachSmsFromTransaction,
  displayAmountForAccount,
  formatDisplayTxnId,
  getAccountLedger,
  getAccountBalanceMinorOnDate,
  getAccountBalancesThroughDates,
  getBalanceAfterForAccountTransaction,
  getTransactionDetailRunningBalances,
  getTransaction,
  getTransactionIdByDisplayId,
  peekNextDisplayTxnId,
  listAccountCurrentBalances,
  listAccountBalancesAndLastDates,
  listAccountPeriodStatLines,
  listHomeAccountMoneyData,
  listAllTransactions,
  listDistinctRemarksForAccountAndCategory,
  listGlobalDayTotalsForIsoDates,
  listGlobalRecentTransactions,
  listTransactionsForSearch,
  enrichTransactionsAsGlobalRecent,
  listTransactionsForAccount,
  listTransactionsForSmsDuplicateCheck,
  listLinkedChildren,
  transactionInputSchema,
  transactionStatusLabel,
  transactionToLedgerDelta,
  updateTransaction,
  setTransactionReconciled,
  updateTransactionsCashbackPercentBp,
  type AccountLedger,
  type AccountLedgerLine,
  type AccountPeriodStatLine,
  type HomeAccountMoneyData,
  type TransactionDetailRunningBalances,
  type CreateTransactionOptions,
  type GlobalRecentTransaction,
  type Transaction,
  type TransactionInput,
  type TransactionLinkSearchRow,
  type TransactionStatus,
  type TransactionType,
} from './transactions';
export {
  listCashbackSuggestSpends,
  mapCashbackSuggestSpends,
} from './cashbackSuggestSpends';
export { listLinkParticipantIds } from './linkParticipants';
export {
  listCreditCardAccounts,
  loadCreditCardStatusForAccount,
  loadCreditCardStatusList,
  loadCreditCardStatementContext,
  mapAccountToStatusInput,
  mapTxToStatusInput,
  type CreditCardStatusLoadResult,
  type CreditCardStatementContext,
} from './creditCardStatus';
export {
  ATTACHMENTS_DIR,
  absoluteAttachmentUri,
  attachmentBytesExist,
  attachmentCreateInputSchema,
  createAttachment,
  deleteAttachment,
  deleteAttachmentBytes,
  ensureAttachmentsDirectory,
  getAttachment,
  listAllAttachments,
  listAttachmentStorageKeysForAccountTransactions,
  listAttachmentStorageKeysForTransaction,
  listAttachmentsForTransaction,
  listTransactionAttachmentLabels,
  listTransactionIdsWithAttachments,
  purgeAttachmentBytesByKeys,
  purgeAttachmentBytesForTransaction,
  relativeStorageKey,
  updateAttachmentOriginalFilename,
  withAttachmentPresence,
  type AttachmentCreateInput,
  type TransactionAttachment,
  type TransactionAttachmentLabel,
  type TransactionAttachmentWithPresence,
} from './attachments';
export {
  accountNoteAttachmentCreateInputSchema,
  accountNoteHasContent,
  createAccountNoteAttachment,
  deleteAccountNoteAttachment,
  deleteAccountNoteForAccount,
  getAccountNote,
  getAccountNoteAttachment,
  getAccountNoteById,
  listAccountIdsWithNotes,
  listAccountNoteAttachmentLabels,
  listAccountNoteAttachmentStorageKeysForAccount,
  listAllAccountNotes,
  listAllAccountNoteAttachments,
  listAttachmentsForAccountNote,
  saveAccountNoteBody,
  updateAccountNoteAttachmentOriginalFilename,
  withAccountNoteAttachmentPresence,
  type AccountNote,
  type AccountNoteAttachment,
  type AccountNoteAttachmentCreateInput,
  type AccountNoteAttachmentLabel,
  type AccountNoteAttachmentWithPresence,
} from './accountNotes';
export {
  countRecurringTemplates,
  createRecurringTemplate,
  deleteRecurringTemplate,
  getRecurringTemplate,
  listRecurringTemplates,
  recurringTemplateInputSchema,
  updateRecurringTemplate,
  type RecurringTemplate,
  type RecurringTemplateInput,
} from './recurringTemplates';
export {
  acceptRecurringCandidate,
  cancelRecurringCandidate,
  FreemiumLimitError,
  isFreemiumLimitError,
  listCatchUpCandidates,
  templateToSchedule,
  type AcceptRecurringResult,
} from './recurringCatchUp';
export { getTransactionCreateAllowance } from './freemium';
export { getAttachmentMutatePlanTier } from './attachmentFreemium';
export {
  commitAttachmentDraft,
  discardAttachmentDraftTemps,
} from './commitAttachmentDraft';
export { commitAccountNoteAttachmentDraft } from './commitAccountNoteAttachmentDraft';
export {
  clearPermanentAttachmentFiles,
  copyUriToAttachmentTemp,
  discardTempAttachment,
  discardTempAttachments,
  ensureAttachmentTempDirectory,
  getLocalFileByteSize,
  promoteTempAttachmentToPermanent,
  relativeTempStorageKey,
  sweepOrphanAttachmentFiles,
} from './attachmentFiles';
export { listAnalysisLines } from './analysis';
export {
  BANK_CHECK_DUPLICATE_MESSAGE,
  deleteBankCheckDay,
  insertBankCheckDay,
  listBankCheckDays,
  listBankCheckDaysForUser,
  saveBankCheckDay,
  type BankCheckDay,
} from './bankCheckDays';
export type { CatchUpCandidate } from '@/domain/recurring';
