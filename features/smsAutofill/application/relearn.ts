import type { AppDatabase } from '@/storage/local/dbWrite';

import { extractSmsAutofillSignal } from '../domain';
import { replaceSmsAutofillObservations } from '../storage/store';

type SmsTxnRow = {
  id: string;
  sms_body: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  payee_id: string | null;
};

/**
 * Rebuild memory from all existing SMS-status transactions for this user.
 * Replaces previous observations entirely. Uses extractSmsAutofillSignal
 * (footer-stripped) so DB bodies match the live prefill path.
 */
export async function relearnSmsAutofillFromTransactions(
  db: AppDatabase,
  userId: string,
): Promise<{ scanned: number; learned: number; skippedNoSignal: number }> {
  const rows = await db.getAllAsync<SmsTxnRow>(
    `SELECT id, sms_body, category_id, subcategory_id, payee_id
     FROM transactions
     WHERE user_id = ?
       AND status = 'sms'
       AND sms_body IS NOT NULL
       AND (category_id IS NOT NULL OR payee_id IS NOT NULL)
     ORDER BY created_at DESC`,
    userId,
  );

  let skippedNoSignal = 0;
  const batch: Array<{
    signalKey: string;
    labels: {
      categoryId: string | null;
      subcategoryId: string | null;
      payeeId: string | null;
    };
    transactionId: string;
  }> = [];

  for (const row of rows) {
    const signal = extractSmsAutofillSignal(row.sms_body);
    if (signal.kind === 'none') {
      skippedNoSignal += 1;
      continue;
    }
    batch.push({
      signalKey: signal.key,
      labels: {
        categoryId: row.category_id,
        subcategoryId: row.category_id ? row.subcategory_id : null,
        payeeId: row.payee_id,
      },
      transactionId: row.id,
    });
  }

  const learned = await replaceSmsAutofillObservations(db, userId, batch);
  return {
    scanned: rows.length,
    learned,
    skippedNoSignal,
  };
}
