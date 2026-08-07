import {
  SMS_AUTOFILL_MIN_AGREEMENT,
  SMS_AUTOFILL_MIN_SAMPLES_STRONG,
  SMS_AUTOFILL_MIN_SAMPLES_WEAK,
} from '../config';

/** Labels learned from a past SMS-linked transaction. */
export type SmsAutofillLabels = {
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
};

export type SmsAutofillSignalKind = 'upi' | 'phrase' | 'token' | 'none';

/**
 * Stable body signal used as the learning key.
 * Originating address is intentionally ignored (usually the bank).
 */
export type SmsAutofillSignal = {
  /** Normalized lowercase key for grouping observations. */
  key: string;
  kind: SmsAutofillSignalKind;
  /** Human-ish snippet for debugging / future UI; not shown in v1. */
  displayLabel: string | null;
};

export type SmsAutofillSettings = {
  userId: string;
  categoryAutofillEnabled: boolean;
  payeeAutofillEnabled: boolean;
  updatedAt: string;
};

export type SmsAutofillObservation = {
  id: string;
  userId: string;
  signalKey: string;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
  /** When set, re-saving this SMS txn replaces the observation (corrections). */
  transactionId: string | null;
  createdAt: string;
};

/** Suggestion applied to the new-transaction SMS form seed. */
export type SmsAutofillSuggestion = {
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
  /** Signal used; null when no usable body signal. */
  signalKey: string | null;
  categoryConfidence: number | null;
  payeeConfidence: number | null;
};

export type SmsAutofillConfidenceConfig = {
  /** Minimum fraction of samples that must agree (see config.ts). */
  minAgreement: number;
  /** Minimum samples for weak (token residual) signals. */
  minSamplesWeak: number;
  /** Minimum samples for strong (UPI / phrase) signals. */
  minSamplesStrong: number;
};

/** Runtime defaults — edit `features/smsAutofill/config.ts`, not here. */
export const DEFAULT_AUTOFILL_CONFIDENCE: SmsAutofillConfidenceConfig = {
  minAgreement: SMS_AUTOFILL_MIN_AGREEMENT,
  minSamplesWeak: SMS_AUTOFILL_MIN_SAMPLES_WEAK,
  minSamplesStrong: SMS_AUTOFILL_MIN_SAMPLES_STRONG,
};
