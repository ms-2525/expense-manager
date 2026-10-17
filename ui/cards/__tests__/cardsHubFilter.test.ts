import type { CreditCardStatusResult } from '@/domain/creditCardStatus';

import {
  buildCardsHubFilterChips,
  cardsHubPaymentBucket,
  compareCardsHubByPaymentUrgency,
  countCardsHubPendingPayments,
  countCardsTabPendingPayments,
  filterCardsByPaymentStatus,
  sortCardsByPaymentUrgency,
} from '../cardsHubFilter';

function stub(
  partial: Partial<CreditCardStatusResult['hub']> & {
    lastKind?: 'paid' | 'due_in' | 'overdue' | null;
    dueDateIso?: string;
  },
): CreditCardStatusResult {
  const { lastKind, dueDateIso, ...hubRest } = partial;
  const last =
    lastKind == null
      ? null
      : {
          periodStartIso: '2026-01-01',
          periodEndIso: '2026-01-31',
          statementDateIso: '2026-01-31',
          statementDays: -10,
          dueDateIso: dueDateIso ?? '2026-02-20',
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

describe('countCardsHubPendingPayments', () => {
  it.each([
    ['empty', [], 0],
    ['paid only', [stub({ lastKind: 'paid' })], 0],
    ['no last statement', [stub({ lastKind: null })], 0],
    [
      'incomplete even if the last kind is overdue',
      [stub({ incomplete: true, lastKind: 'overdue' })],
      0,
    ],
    ['one due soon', [stub({ lastKind: 'due_in' })], 1],
    ['one overdue', [stub({ lastKind: 'overdue' })], 1],
  ] as const)('%s → %i', (_name, cards, expected) => {
    expect(countCardsHubPendingPayments([...cards])).toBe(expected);
  });

  it('adds due soon and overdue and skips paid', () => {
    expect(
      countCardsHubPendingPayments([
        stub({ lastKind: 'paid' }),
        stub({ lastKind: 'due_in' }),
        stub({ lastKind: 'overdue' }),
        stub({ lastKind: 'due_in' }),
        stub({ lastKind: null }),
      ]),
    ).toBe(3);
  });
});

describe('countCardsTabPendingPayments', () => {
  it('drops archived ledger cards and keeps tracker rows', () => {
    expect(
      countCardsTabPendingPayments({
        ledgerCards: [
          stub({ accountId: 'live', lastKind: 'due_in' }),
          stub({ accountId: 'old', lastKind: 'overdue', archived: true }),
          stub({ accountId: 'paid', lastKind: 'paid' }),
        ],
        trackerStatuses: [stub({ accountId: 'tracker', lastKind: 'overdue' })],
      }),
    ).toBe(2);
  });

  it('is zero when nothing is pending', () => {
    expect(
      countCardsTabPendingPayments({
        ledgerCards: [],
        trackerStatuses: [stub({ lastKind: 'paid' })],
      }),
    ).toBe(0);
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

describe('sortCardsByPaymentUrgency', () => {
  it('overdue then due soon then paid then no last', () => {
    const paid = stub({ accountId: 'p', lastKind: 'paid', dueDateIso: '2026-02-01' });
    const due = stub({ accountId: 'd', lastKind: 'due_in', dueDateIso: '2026-02-10' });
    const overdue = stub({
      accountId: 'o',
      lastKind: 'overdue',
      dueDateIso: '2026-02-05',
    });
    const none = stub({ accountId: 'n', lastKind: null });
    expect(
      sortCardsByPaymentUrgency([paid, none, due, overdue]).map((c) => c.hub.accountId),
    ).toEqual(['o', 'd', 'p', 'n']);
  });

  it('within a bucket, earliest last due date first', () => {
    const later = stub({
      accountId: 'later',
      lastKind: 'overdue',
      dueDateIso: '2026-03-10',
    });
    const earlier = stub({
      accountId: 'earlier',
      lastKind: 'overdue',
      dueDateIso: '2026-03-01',
    });
    expect(
      sortCardsByPaymentUrgency([later, earlier]).map((c) => c.hub.accountId),
    ).toEqual(['earlier', 'later']);
  });

  it('same status and due date: name then id', () => {
    const b = stub({
      accountId: 'b',
      name: 'Beta',
      lastKind: 'due_in',
      dueDateIso: '2026-04-01',
    });
    const a = stub({
      accountId: 'a',
      name: 'Alpha',
      lastKind: 'due_in',
      dueDateIso: '2026-04-01',
    });
    expect(compareCardsHubByPaymentUrgency(b, a)).toBeGreaterThan(0);
    expect(
      sortCardsByPaymentUrgency([b, a]).map((c) => c.hub.accountId),
    ).toEqual(['a', 'b']);
  });

  it('does not mutate the input list', () => {
    const paid = stub({ accountId: 'p', lastKind: 'paid' });
    const overdue = stub({ accountId: 'o', lastKind: 'overdue' });
    const input = [paid, overdue];
    sortCardsByPaymentUrgency(input);
    expect(input.map((c) => c.hub.accountId)).toEqual(['p', 'o']);
  });
});
