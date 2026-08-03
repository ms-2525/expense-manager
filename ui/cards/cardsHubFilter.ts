/**
 * Cards hub list filters — closed-statement payment status only.
 */

import type { CreditCardStatusResult } from '@/domain/creditCardStatus';

export type CardsHubFilterKey = 'all' | 'paid' | 'due_in' | 'overdue';

export type CardsHubFilterChip = {
  key: CardsHubFilterKey;
  label: string;
  count: number;
};

/**
 * Bucket for a card’s last closed statement.
 * Incomplete / no closed statement → null (only visible under All).
 */
export function cardsHubPaymentBucket(
  status: CreditCardStatusResult,
): Exclude<CardsHubFilterKey, 'all'> | null {
  const { hub } = status;
  if (hub.incomplete || !hub.last) return null;
  const kind = hub.last.status.kind;
  if (kind === 'paid') return 'paid';
  if (kind === 'due_in') return 'due_in';
  if (kind === 'overdue') return 'overdue';
  return null;
}

export function filterCardsByPaymentStatus(
  cards: readonly CreditCardStatusResult[],
  key: CardsHubFilterKey,
): CreditCardStatusResult[] {
  if (key === 'all') return [...cards];
  return cards.filter((c) => cardsHubPaymentBucket(c) === key);
}

export function buildCardsHubFilterChips(
  cards: readonly CreditCardStatusResult[],
): CardsHubFilterChip[] {
  let paid = 0;
  let dueIn = 0;
  let overdue = 0;
  for (const c of cards) {
    const b = cardsHubPaymentBucket(c);
    if (b === 'paid') paid += 1;
    else if (b === 'due_in') dueIn += 1;
    else if (b === 'overdue') overdue += 1;
  }
  return [
    { key: 'all', label: 'All', count: cards.length },
    { key: 'paid', label: 'Paid', count: paid },
    { key: 'due_in', label: 'Due soon', count: dueIn },
    { key: 'overdue', label: 'Overdue', count: overdue },
  ];
}
