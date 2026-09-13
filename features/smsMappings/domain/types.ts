/** Shared shapes for the SMS mapping engine (parse, analyse, apply). */

/** Merchant-like signal extracted from an SMS body. */
export type SmsBodySignalKind = 'upi' | 'phrase' | 'token' | 'none';

/**
 * Stable SMS body signal. Originating address is intentionally ignored
 * (usually the bank), only the message text carries the merchant.
 */
export type SmsBodySignal = {
  /** Normalized lowercase key for grouping. */
  key: string;
  kind: SmsBodySignalKind;
  /** Human-ish snippet (UPI local-part / merchant phrase); not shown raw. */
  displayLabel: string | null;
};

/** One saved live mapping. `match` is the raw owner-typed expression. */
export type SmsMapping = {
  id: string;
  match: string;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
};

/** Fields a winning mapping may fill — null means “leave to the owner”. */
export type SmsMappingFill = {
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
};

export type ParsedMatchExpression =
  | { ok: true; groups: string[][]; error: null }
  | { ok: false; groups: []; error: string };

/** One SMS-status transaction considered by Analyse. */
export type SmsMappingSourceRow = {
  transactionId: string;
  body: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
};

export type SmsMappingFieldValue = { value: string; count: number };

/**
 * How one field behaved across every SMS for a word.
 * `always` = every row has the same non-blank value (a blank breaks it).
 */
export type SmsMappingFieldAgreement = {
  status: 'empty' | 'always' | 'mixed';
  /** Set only when status is `always`. */
  value: string | null;
  filled: number;
  blank: number;
  total: number;
  /** Value counts, most-used first (ties A–Z); blanks are never entries. */
  entries: SmsMappingFieldValue[];
};

/** One analysed merchant word and what its SMS rows agreed on. */
export type SmsMappingWordSummary = {
  /** Lowercase single-token word used in the suggested match text. */
  word: string;
  count: number;
  rows: SmsMappingSourceRow[];
  /** The match text a new suggestion would save, e.g. `(swiggy)`. */
  match: string;
  category: SmsMappingFieldAgreement;
  subcategory: SmsMappingFieldAgreement;
  payee: SmsMappingFieldAgreement;
  /** Values that prefill Add mapping (subcategory only when category is always). */
  wouldFill: SmsMappingFill;
};

export type SmsMappingAlreadyMappedWord = {
  word: SmsMappingWordSummary;
  /** Live mappings whose group overlaps `(word)`. */
  mappings: SmsMapping[];
};

/** Result of one Analyse run — already mapped vs new vs below count. */
export type SmsMappingAnalysis = {
  /** Rows handed to the engine. */
  scanned: number;
  /** Rows whose body had no merchant-like word (skipped). */
  noMerchantWord: number;
  /** Words covered by a live mapping (A–Z), regardless of count. */
  alreadyMapped: SmsMappingAlreadyMappedWord[];
  /** Distinct live rules covering at least one analysed word. */
  mappedRuleCount: number;
  /** New suggestions (A–Z) with count >= minCount. */
  suggestions: SmsMappingWordSummary[];
  /** Not-yet-mapped words with count < minCount. */
  belowMinCount: SmsMappingWordSummary[];
};
