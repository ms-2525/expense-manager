/**
 * Build a form seed from an existing transaction for "Copy as new".
 * Pure — no storage, no navigation.
 *
 * Keeps money/master fields; drops side channels that must not follow into a
 * new draft (link, reconcile, SMS body).
 */

/** Fields cleared when opening New from an existing row. */
export type TransactionCopyStripFields = {
  linkedTransactionId: string | null;
  isReconciled: boolean;
  smsBody: string | null;
};

/**
 * Returns a same-shaped seed for the new-transaction form.
 * Does not create a saved row; callers open New and pass this as `initial`.
 */
export function asTransactionCopySeed<T extends TransactionCopyStripFields>(
  source: T,
): T {
  return {
    ...source,
    linkedTransactionId: null,
    isReconciled: false,
    smsBody: null,
  };
}
