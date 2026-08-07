/**
 * Guided “auto-open next field” chain for Add Transaction.
 * Pure rules only — open/close orchestration lives in useGuidedTransactionEntry.
 */

import type { TransactionType } from '@/storage/local';

export type GuidedEntryMode = 'blank' | 'sms';

export type GuidedEntryStep =
  | 'type'
  | 'account'
  | 'transferTo'
  | 'amount'
  | 'category'
  | 'subcategory'
  | 'done';

export type GuidedEntryFields = {
  type: TransactionType;
  accountId: string | null;
  transferToAccountId: string | null;
  /** Display amount string; empty means still needed. */
  amount: string;
  categoryId: string | null;
  subcategoryId: string | null;
};

export type GuidedEntrySnapshot = GuidedEntryFields & {
  /** Selected category has at least one subcategory. */
  categoryHasSubs: boolean;
  /**
   * Blank add: true until the user explicitly picks type (even if default is Expense).
   * SMS / known type: false.
   */
  typeNeedsPick: boolean;
};

/** First incomplete step for the guided chain (or `done`). */
export function nextGuidedEntryStep(
  snapshot: GuidedEntrySnapshot,
): GuidedEntryStep {
  if (snapshot.typeNeedsPick) return 'type';

  if (snapshot.accountId == null) return 'account';

  if (snapshot.type === 'transfer') {
    if (snapshot.transferToAccountId == null) return 'transferTo';
    if (!snapshot.amount.trim()) return 'amount';
    return 'done';
  }

  if (!snapshot.amount.trim()) return 'amount';
  if (snapshot.categoryId == null) return 'category';
  if (snapshot.categoryHasSubs && snapshot.subcategoryId == null) {
    return 'subcategory';
  }
  return 'done';
}

/** Merge live form fields with guided flags (and optional post-pick overrides). */
export function buildGuidedEntrySnapshot(
  fields: GuidedEntryFields,
  typeNeedsPick: boolean,
  categoryHasSubs: boolean,
  overrides?: Partial<GuidedEntrySnapshot>,
): GuidedEntrySnapshot {
  return {
    type: fields.type,
    accountId: fields.accountId,
    transferToAccountId: fields.transferToAccountId,
    amount: fields.amount,
    categoryId: fields.categoryId,
    subcategoryId: fields.subcategoryId,
    categoryHasSubs,
    typeNeedsPick,
    ...overrides,
  };
}

/**
 * When the new-transaction screen should run the guided chain.
 * Edit / copy / catch-up / refund-link stay manual.
 */
export function resolveGuidedEntryMode(input: {
  isSmsAdd: boolean;
  isCopy: boolean;
  isCatchUpEdit: boolean;
  hasLinkedTo: boolean;
}): GuidedEntryMode | null {
  if (input.isSmsAdd) return 'sms';
  if (input.isCopy || input.isCatchUpEdit || input.hasLinkedTo) return null;
  return 'blank';
}
