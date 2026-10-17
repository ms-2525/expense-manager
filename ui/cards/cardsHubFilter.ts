/**
 * Cards hub list filters + urgency sort — last closed-statement only.
 *
 * Paint order: overdue → due soon → paid → no last / incomplete,
 * then earliest last due date, then name.
 */

import type { CreditCardStatusResult } from '@/domain/creditCardStatus';

export type CardsHubFilterKey = 'all' | 'paid' | 'due_in' | 'overdue';

export type CardsHubFilterChip = {
  key: CardsHubFilterKey;
  label: string;
  count: number;
};

const PAYMENT_URGENCY_RANK: Record<
  Exclude<CardsHubFilterKey, 'all'>,
  number
> = {
  overdue: 0,
  due_in: 1,
  paid: 2,
};

/** Incomplete / no last statement — after Paid. */
const MISSING_LAST_RANK = 3;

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

export function cardsHubPaymentSortRank(status: CreditCardStatusResult): number {
  const bucket = cardsHubPaymentBucket(status);
  return bucket == null ? MISSING_LAST_RANK : PAYMENT_URGENCY_RANK[bucket];
}

/**
 * Overdue, then due soon, then paid, then incomplete.
 * Within a bucket: earliest last due date first, then name, then id.
 */
export function compareCardsHubByPaymentUrgency(
  a: CreditCardStatusResult,
  b: CreditCardStatusResult,
): number {
  const byRank = cardsHubPaymentSortRank(a) - cardsHubPaymentSortRank(b);
  if (byRank !== 0) return byRank;
  const dueA = a.hub.last?.dueDateIso ?? null;
  const dueB = b.hub.last?.dueDateIso ?? null;
  if (dueA != null && dueB != null) {
    const byDue = dueA.localeCompare(dueB);
    if (byDue !== 0) return byDue;
  } else if (dueA != null) {
    return -1;
  } else if (dueB != null) {
    return 1;
  }
  const byName = a.hub.name.localeCompare(b.hub.name);
  if (byName !== 0) return byName;
  return a.hub.accountId.localeCompare(b.hub.accountId);
}

export function sortCardsHubItemsByPaymentUrgency<T>(
  items: readonly T[],
  statusOf: (item: T) => CreditCardStatusResult,
): T[] {
  return [...items].sort((left, right) =>
    compareCardsHubByPaymentUrgency(statusOf(left), statusOf(right)),
  );
}

export function sortCardsByPaymentUrgency(
  cards: readonly CreditCardStatusResult[],
): CreditCardStatusResult[] {
  return sortCardsHubItemsByPaymentUrgency(cards, (card) => card);
}

export function filterCardsByPaymentStatus(
  cards: readonly CreditCardStatusResult[],
  key: CardsHubFilterKey,
): CreditCardStatusResult[] {
  if (key === 'all') return [...cards];
  return cards.filter((c) => cardsHubPaymentBucket(c) === key);
}

/**
 * Last statements still to pay: Due soon + Overdue.
 * Paid, incomplete, and cards with no closed statement are not pending.
 */
export function countCardsHubPendingPayments(
  cards: readonly CreditCardStatusResult[],
): number {
  let count = 0;
  for (const card of cards) {
    const bucket = cardsHubPaymentBucket(card);
    if (bucket === 'due_in' || bucket === 'overdue') count += 1;
  }
  return count;
}

/**
 * Cards-tab badge pool. Matches the hub chips when All sources and All cards
 * are selected: live ledger cards plus bill trackers. Archived ledger cards
 * stay in the collapsed archive, so they are not counted.
 */
export function countCardsTabPendingPayments(input: {
  ledgerCards: readonly CreditCardStatusResult[];
  trackerStatuses: readonly CreditCardStatusResult[];
}): number {
  const live = input.ledgerCards.filter((card) => !card.hub.archived);
  return countCardsHubPendingPayments([...live, ...input.trackerStatuses]);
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
