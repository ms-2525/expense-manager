import type { AppDatabase } from '@/storage/local/dbWrite';

import {
  EMPTY_AUTOFILL_SUGGESTION,
  extractSmsAutofillSignal,
  predictFromObservations,
  type SmsAutofillSuggestion,
} from '../domain';
import {
  ensureSmsAutofillSettings,
  listObservationsForSignal,
} from '../storage/store';

async function existingIdsInTable(
  db: AppDatabase,
  table: 'categories' | 'subcategories' | 'payees',
  userId: string,
  ids: ReadonlySet<string>,
): Promise<Set<string>> {
  if (ids.size === 0) return new Set();
  const list = [...ids];
  const placeholders = list.map(() => '?').join(',');
  const rows = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM ${table} WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...list,
  );
  return new Set(rows.map((r) => r.id));
}

/**
 * Suggest category / subcategory / payee for an SMS body.
 * Empty when disabled, transfer, no signal, or low confidence.
 */
export async function predictSmsAutofill(
  db: AppDatabase,
  userId: string,
  smsBody: string,
  options?: { isTransfer?: boolean },
): Promise<SmsAutofillSuggestion> {
  if (options?.isTransfer) return EMPTY_AUTOFILL_SUGGESTION;

  const settings = await ensureSmsAutofillSettings(db, userId);
  if (!settings.categoryAutofillEnabled && !settings.payeeAutofillEnabled) {
    return EMPTY_AUTOFILL_SUGGESTION;
  }

  const signal = extractSmsAutofillSignal(smsBody);
  if (signal.kind === 'none') return EMPTY_AUTOFILL_SUGGESTION;

  const observations = await listObservationsForSignal(
    db,
    userId,
    signal.key,
  );
  if (observations.length === 0) return EMPTY_AUTOFILL_SUGGESTION;

  const catIds = new Set<string>();
  const subIds = new Set<string>();
  const payeeIds = new Set<string>();
  for (const o of observations) {
    if (o.categoryId) catIds.add(o.categoryId);
    if (o.subcategoryId) subIds.add(o.subcategoryId);
    if (o.payeeId) payeeIds.add(o.payeeId);
  }

  const [validCategoryIds, validSubcategoryIds, validPayeeIds] =
    await Promise.all([
      existingIdsInTable(db, 'categories', userId, catIds),
      existingIdsInTable(db, 'subcategories', userId, subIds),
      existingIdsInTable(db, 'payees', userId, payeeIds),
    ]);

  return predictFromObservations(
    signal,
    observations.map((o) => ({
      categoryId: o.categoryId,
      subcategoryId: o.subcategoryId,
      payeeId: o.payeeId,
    })),
    {
      categoryEnabled: settings.categoryAutofillEnabled,
      payeeEnabled: settings.payeeAutofillEnabled,
      validCategoryIds,
      validSubcategoryIds,
      validPayeeIds,
    },
  );
}
