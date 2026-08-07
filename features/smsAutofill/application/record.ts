import type { AppDatabase } from '@/storage/local/dbWrite';

import { extractSmsAutofillSignal, type SmsAutofillLabels } from '../domain';
import { upsertSmsAutofillObservation } from '../storage/store';

/**
 * Learn from a saved/edited SMS-linked transaction.
 * Always records when a body signal + labels exist (independent of autofill toggles).
 *
 * Pass `transactionId` so later edits replace the same sample instead of
 * stacking a permanent bad label (95% deadlock).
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

  await upsertSmsAutofillObservation(db, userId, signal.key, {
    categoryId: labels.categoryId,
    subcategoryId: labels.categoryId ? labels.subcategoryId : null,
    payeeId: labels.payeeId,
  }, { transactionId: options?.transactionId ?? null });
}
