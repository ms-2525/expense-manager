import type { CreditCardStatusResult } from '@/domain/creditCardStatus';

import {
  buildCardsHubFilterChips,
  cardsHubPaymentBucket,
  filterCardsByPaymentStatus,
} from '../cardsHubFilter';

function stub(
  partial: Partial<CreditCardStatusResult['hub']> & {
    lastKind?: 'paid' | 'due_in' | 'overdue' | null;
  },
): CreditCardStatusResult {
  const { lastKind, ...hubRest } = partial;
  const last =
    lastKind == null
      ? null
      : {
          periodStartIso: '2026-01-01',
          periodEndIso: '2026-01-31',
          statementDateIso: '2026-01-31',
          statementDays: -10,
          dueDateIso: '2026-02-20',
          dueMinor: 10000,
          paidMinor: lastKind === 'paid' ? 10000 : 0,
          pendingMinor: lastKind === 'paid' ? 0 : 10000,
          status: {
            kind: lastKind,
            days: lastKind === 'paid' ? undefined : 3,
          },
        };
  return {
    incomplete: hubRest.incomplete ?? false,
    outstandingMinor: 0,
    outstandingDisplayMinor: 0,
    hub: {
      accountId: hubRest.accountId ?? 'a1',
      name: hubRest.name ?? 'Card',
      icon: null,
      archived: hubRest.archived ?? false,
      incomplete: hubRest.incomplete ?? false,
      outstandingMinor: 0,
      outstandingDisplayMinor: 0,
      current: null,
      last,
      limit: null,
    },
    cycles: [],
  };
}

describe('cardsHubPaymentBucket', () => {
  it('null when incomplete or no last statement', () => {
    expect(cardsHubPaymentBucket(stub({ incomplete: true, lastKind: 'paid' }))).toBeNull();
    expect(cardsHubPaymentBucket(stub({ lastKind: null }))).toBeNull();
  });

  it('maps last status kinds', () => {
    expect(cardsHubPaymentBucket(stub({ lastKind: 'paid' }))).toBe('paid');
    expect(cardsHubPaymentBucket(stub({ lastKind: 'due_in' }))).toBe('due_in');
    expect(cardsHubPaymentBucket(stub({ lastKind: 'overdue' }))).toBe('overdue');
  });
});

describe('filterCardsByPaymentStatus', () => {
  const list = [
    stub({ accountId: 'p', lastKind: 'paid' }),
    stub({ accountId: 'd', lastKind: 'due_in' }),
    stub({ accountId: 'o', lastKind: 'overdue' }),
    stub({ accountId: 'n', lastKind: null }),
  ];

  it('all keeps every card', () => {
    expect(filterCardsByPaymentStatus(list, 'all')).toHaveLength(4);
  });

  it('filters by bucket', () => {
    expect(filterCardsByPaymentStatus(list, 'paid').map((c) => c.hub.accountId)).toEqual([
      'p',
    ]);
    expect(filterCardsByPaymentStatus(list, 'due_in').map((c) => c.hub.accountId)).toEqual([
      'd',
    ]);
    expect(filterCardsByPaymentStatus(list, 'overdue').map((c) => c.hub.accountId)).toEqual([
      'o',
    ]);
  });
});

describe('buildCardsHubFilterChips', () => {
  it('counts buckets and total', () => {
    const chips = buildCardsHubFilterChips([
      stub({ lastKind: 'paid' }),
      stub({ lastKind: 'paid' }),
      stub({ lastKind: 'due_in' }),
      stub({ lastKind: 'overdue' }),
      stub({ lastKind: null }),
    ]);
    expect(chips).toEqual([
      { key: 'all', label: 'All', count: 5 },
      { key: 'paid', label: 'Paid', count: 2 },
      { key: 'due_in', label: 'Due soon', count: 1 },
      { key: 'overdue', label: 'Overdue', count: 1 },
    ]);
  });
});
