/**
 * Guided “auto-open next field” chain for Add Transaction.
 * Pure rules only — open/close orchestration lives in useGuidedTransactionEntry.
 *
 * Blank add: date and time always sit after amount even when the form already
 * shows today / now — those seeds are not “already picked.”
 * SMS add: date and time come from the message (or receivedAt) — skip those
 * sheets. The user can still change them by tapping the field.
 * Last step is remarks (focus notes + keyboard after the picker Modal has
 * released the window), not payment / payee / tags.
 * Cancel on a sheet still stops the chain. Time Clear (empty time) continues.
 */

import type { TransactionType } from '@/storage/local';

export type GuidedEntryMode = 'blank' | 'sms';

export type GuidedEntryStep =
  | 'type'
  | 'account'
  | 'transferTo'
  | 'amount'
  | 'date'
  | 'time'
  | 'category'
  | 'subcategory'
  | 'remarks'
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
  /**
   * Blank add: true until the user confirms the date sheet (today seed is not a pick).
   * SMS add: false — timestamp already comes from the SMS.
   */
  dateNeedsPick: boolean;
  /**
   * Blank add: true until the user confirms the time sheet (now seed is not a pick).
   * SMS add: false — timestamp already comes from the SMS.
   */
  timeNeedsPick: boolean;
};

/** Starting pick flags for a guided mode (before any sheet confirm). */
export function initialGuidedPickFlags(
  mode: GuidedEntryMode,
): Pick<
  GuidedEntrySnapshot,
  'typeNeedsPick' | 'dateNeedsPick' | 'timeNeedsPick'
> {
  if (mode === 'sms') {
    return {
      typeNeedsPick: false,
      dateNeedsPick: false,
      timeNeedsPick: false,
    };
  }
  return {
    typeNeedsPick: true,
    dateNeedsPick: true,
    timeNeedsPick: true,
  };
}

/** First incomplete step for the guided chain (or `done`). */
export function nextGuidedEntryStep(
  snapshot: GuidedEntrySnapshot,
): GuidedEntryStep {
  if (snapshot.typeNeedsPick) return 'type';

  if (snapshot.accountId == null) return 'account';

  if (snapshot.type === 'transfer' && snapshot.transferToAccountId == null) {
    return 'transferTo';
  }

  if (!snapshot.amount.trim()) return 'amount';
  if (snapshot.dateNeedsPick) return 'date';
  if (snapshot.timeNeedsPick) return 'time';

  if (snapshot.type === 'transfer') return 'remarks';

  if (snapshot.categoryId == null) return 'category';
  if (snapshot.categoryHasSubs && snapshot.subcategoryId == null) {
    return 'subcategory';
  }
  return 'remarks';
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
    dateNeedsPick: true,
    timeNeedsPick: true,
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
