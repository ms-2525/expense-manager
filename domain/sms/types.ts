export type SmsTypeGuess = 'expense' | 'income';

export type SmsFingerprintState = 'cancelled' | 'added';

export type SmsKeywordGroups = {
  expense: string[];
  income: string[];
  skip: string[];
  currency: string[];
  excludeAccountNumbers: string[];
};

export type SmsAccountChip = {
  accountId: string;
  accountName: string;
  keywords: string[];
  /** Stored account emoji; UI resolves via resolveAccountEmoji. */
  accountIcon?: string | null;
  /** Account type name for emoji fallback. */
  accountType?: string | null;
};

export type RawSmsMessage = {
  body: string;
  receivedAt: string;
  deviceSmsId?: string;
  originatingAddress?: string | null;
};

export type AccountMatchResult = {
  kind: 'unique' | 'multiple' | 'none';
  matchedAccountIds: string[];
};

export type SmsSkipReason =
  | 'fingerprint_cancelled'
  | 'fingerprint_added'
  | 'skip_keyword'
  | 'exclude_account_number'
  | 'no_type_match';

export type SmsCandidate = {
  fingerprint: string;
  /**
   * Pre-enrich `hash:…` id for the same SMS (`smsFingerprintHashAlias`).
   * Tray taps may still carry this after catch-up listed `dev:{_id}`.
   */
  hashAlias?: string | null;
  typeGuess: SmsTypeGuess;
  amountMinor: number | null;
  transactionDate: string;
  transactionTime: string | null;
  dateSource: 'message' | 'received';
  accountMatch: AccountMatchResult;
  body: string;
  receivedAt: string;
  possibleDuplicate: boolean;
};

export type SmsParseOutcome =
  | { kind: 'skip'; reason: SmsSkipReason; fingerprint: string }
  | { kind: 'candidate'; candidate: SmsCandidate };

export type ParseSmsInput = {
  message: RawSmsMessage;
  keywords: SmsKeywordGroups;
  accounts: SmsAccountChip[];
  fingerprintStates?: Record<string, SmsFingerprintState>;
  ledgerDuplicates?: DuplicateLedgerRow[];
  openCandidates?: DuplicateCandidateRow[];
  inboxAccountId?: string;
};

export type DuplicateLedgerRow = {
  transactionDate: string;
  /** Primary amount; signed for expense/income refunds, positive for transfer. */
  amountMinor: number;
  type: 'expense' | 'income' | 'transfer';
  /**
   * Primary account used for compare (outflow for expense/transfer-out,
   * inflow for income/transfer-in). Prefer `accountIds` when both legs exist.
   */
  accountId: string | null;
  /**
   * Every account that touches the ledger row (outflow + inflow when set).
   * Duplicate match succeeds if the candidate’s compare account is any of these.
   */
  accountIds?: readonly string[];
};

export type DuplicateCandidateRow = {
  transactionDate: string;
  amountMinor: number | null;
  typeGuess: SmsTypeGuess;
  accountMatch: AccountMatchResult;
  inboxAccountId?: string;
};
