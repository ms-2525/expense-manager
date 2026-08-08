import type { AppDatabase } from '@/storage/local/dbWrite';

import { extractSmsAutofillSignal, type SmsAutofillLabels } from '../domain';
import { upsertSmsAutofillObservation } from '../storage/store';

/** Build learn labels from a transaction form/input shape. */
export function labelsFromTxnFields(input: {
  categoryId?: string | null;
  subcategoryId?: string | null;
  payeeId?: string | null;
}): SmsAutofillLabels {
  return {
    categoryId: input.categoryId ?? null,
    subcategoryId: input.categoryId ? (input.subcategoryId ?? null) : null,
    payeeId: input.payeeId ?? null,
  };
}

/**
 * Learn from a saved/edited SMS-linked transaction.
 * Always records when a body signal + labels exist (independent of autofill toggles).
 *
 * Pass `transactionId` so later edits replace the same sample instead of
 * stacking a permanent bad label (small-N agreement deadlock).
 */
export async function recordSmsAutofillFromSave(
  db: AppDatabase,
  userId: string,
  smsBody: string | null | undefined,
  labels: SmsAutofillLabels,
  options?: { transactionId?: string | null },
): Promise<void> {
  if (!smsBody?.trim()) return;
  if (!labels.categoryId && !labels.payeeId) return;

  const signal = extractSmsAutofillSignal(smsBody);
  if (signal.kind === 'none') return;

  await upsertSmsAutofillObservation(
    db,
    userId,
    signal.key,
    {
      categoryId: labels.categoryId,
      subcategoryId: labels.categoryId ? labels.subcategoryId : null,
      payeeId: labels.payeeId,
    },
    { transactionId: options?.transactionId ?? null },
  );
}

/**
 * Best-effort learn after a successful txn save/edit.
 * Never throws — learning must not block the ledger write path.
 */
export async function tryRecordSmsAutofillFromSave(
  db: AppDatabase,
  userId: string,
  smsBody: string | null | undefined,
  input: {
    categoryId?: string | null;
    subcategoryId?: string | null;
    payeeId?: string | null;
  },
  options?: { transactionId?: string | null },
): Promise<void> {
  try {
    await recordSmsAutofillFromSave(
      db,
      userId,
      smsBody,
      labelsFromTxnFields(input),
      options,
    );
  } catch {
    // Non-fatal by design.
  }
}
