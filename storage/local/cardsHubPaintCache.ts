/**
 * In-memory Cards hub paint cache (soft re-open).
 * UI seeds last good status rows; always revalidates on focus.
 * Invalidated via shared paintInvalidation when a card account is touched.
 */

import type { CreditCardStatusResult } from '@/domain/creditCardStatus';
import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';

export type CardsHubPaintCache = {
  active: CreditCardStatusResult[];
  archived: CreditCardStatusResult[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  todayIso: string;
};

const paintByUser = new Map<string, CardsHubPaintCache>();

export function readCardsHubPaintCache(
  userId: string,
): CardsHubPaintCache | null {
  return paintByUser.get(userId) ?? null;
}

export function writeCardsHubPaintCache(
  userId: string,
  paint: CardsHubPaintCache,
): void {
  if (!userId.trim()) return;
  paintByUser.set(userId, paint);
}

/**
 * Drop hub paint when any touched account appears in the cached cards list,
 * or always drop when we cannot know (empty paint → no-op; any money write
 * on a card account clears so hub cannot stick wrong forever).
 *
 * Home-style: any account touch invalidates the whole hub snapshot (cheap;
 * avoids missing transfer-to-card edge cases if paint is partial).
 */
export function invalidateCardsHubPaintCache(
  userId: string,
  _accountIds: readonly string[],
): void {
  if (!userId.trim()) return;
  paintByUser.delete(userId);
}

export function clearCardsHubPaintCache(): void {
  paintByUser.clear();
}

/** Test / debug only. */
export function cardsHubPaintCacheSizeForTests(): number {
  return paintByUser.size;
}
