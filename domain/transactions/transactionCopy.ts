/**
 * Build a form seed from an existing transaction for "Copy as new".
 * Pure — no storage, no navigation.
 *
 * Keeps money/master fields; drops side channels that must not follow into a
 * new draft (identity, link, reconcile, SMS body).
 *
 * Clearing `id` / `displayId` is required: the form uses `initial.id` as
 * "this row" for link-search exclude. A copy is a new draft — the source must
 * stay pickable as a link target (refund / related pair).
 */

/** Fields cleared when opening New from an existing row. */
export type TransactionCopyStripFields = {
  id: string;
  displayId: string;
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
    id: '',
    displayId: '',
    linkedTransactionId: null,
    isReconciled: false,
    smsBody: null,
  };
}
