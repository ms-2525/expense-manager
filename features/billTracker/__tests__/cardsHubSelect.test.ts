import type { CreditCardStatusResult } from '@/domain/creditCardStatus';

import {
  billTrackerSourceShowsAccounts,
  billTrackerSourceShowsTrackers,
  cardsHubFilterEmptyCopy,
  cardsHubPaintGate,
  filterTrackerTilesByPaymentStatus,
  pickHubItemsById,
  resolveHubPickerId,
} from '../ui/cardsHubSelect';

function stubStatus(
  accountId: string,
  kind: 'paid' | 'due_in' | 'overdue',
): CreditCardStatusResult {
  return {
    incomplete: false,
    outstandingMinor: 0,
    outstandingDisplayMinor: 0,
    hub: {
      accountId,
      name: accountId,
      icon: null,
      archived: false,
      incomplete: false,
      outstandingMinor: 0,
      outstandingDisplayMinor: 0,
      current: null,
      last: {
        periodStartIso: '2026-07-01',
        periodEndIso: '2026-07-31',
        statementDateIso: '2026-07-31',
        statementDays: -10,
        dueDateIso: '2026-08-20',
        dueMinor: 100,
        paidMinor: 0,
        pendingMinor: 100,
        status: { kind, days: 5 },
      },
      limit: null,
    },
    cycles: [],
  };
}

describe('Cards hub source + picker', () => {
  it('All shows both; Accounts / Trackers hide the other', () => {
    expect(billTrackerSourceShowsAccounts('all')).toBe(true);
    expect(billTrackerSourceShowsTrackers('all')).toBe(true);
    expect(billTrackerSourceShowsAccounts('accounts')).toBe(true);
    expect(billTrackerSourceShowsTrackers('accounts')).toBe(false);
    expect(billTrackerSourceShowsAccounts('trackers')).toBe(false);
    expect(billTrackerSourceShowsTrackers('trackers')).toBe(true);
  });

  it('drops a stale picker id', () => {
    expect(resolveHubPickerId('gone', ['a', 'b'])).toBeNull();
    expect(resolveHubPickerId('a', ['a', 'b'])).toBe('a');
  });

  it('narrows tiles to the picker id', () => {
    const tiles = [
      { id: 't1', status: stubStatus('t1', 'paid') },
      { id: 't2', status: stubStatus('t2', 'overdue') },
    ];
    expect(pickHubItemsById(tiles, null)).toHaveLength(2);
    expect(pickHubItemsById(tiles, 't2').map((t) => t.id)).toEqual(['t2']);
  });

  it('reuses Cards payment buckets on tracker tiles', () => {
    const tiles = [
      { id: 'paid', status: stubStatus('paid', 'paid') },
      { id: 'due', status: stubStatus('due', 'due_in') },
    ];
    expect(
      filterTrackerTilesByPaymentStatus(tiles, 'paid').map((t) => t.id),
    ).toEqual(['paid']);
    expect(filterTrackerTilesByPaymentStatus(tiles, 'all')).toHaveLength(2);
  });

  it('points an empty Trackers view at Settings, not All-cards', () => {
    expect(
      cardsHubFilterEmptyCopy({
        source: 'trackers',
        trackerCount: 0,
        pickerId: null,
      }),
    ).toBe('Add a bill tracker from Settings → Accounts.');
    expect(
      cardsHubFilterEmptyCopy({
        source: 'all',
        trackerCount: 1,
        pickerId: 'x',
      }),
    ).toBe('Try All cards, or another payment status.');
  });
});

describe('cardsHubPaintGate', () => {
  const ready = {
    cardsLoading: false,
    cardsError: null as string | null,
    hasCards: true,
    trackersLoading: false,
    trackersError: null as string | null,
    hasTrackers: false,
    sourceShowsTrackers: true,
    sourceShowsAccounts: true,
    hasFilteredItems: true,
  };

  it('does not spinner when cached cards exist and trackers are still loading', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      trackersLoading: true,
    });
    expect(gate.showSpinner).toBe(false);
    expect(gate.showEmpty).toBe(false);
    expect(gate.showFilterEmpty).toBe(false);
  });

  it('waits when there are no cards yet and trackers may still arrive', () => {
    expect(
      cardsHubPaintGate({
        ...ready,
        hasCards: false,
        hasFilteredItems: false,
        trackersLoading: true,
      }).showSpinner,
    ).toBe(true);
  });

  it('keeps cards on screen when trackers fail, with an inline retry', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      trackersError: 'disk',
    });
    expect(gate.showCardsError).toBe(false);
    expect(gate.showTrackersErrorFull).toBe(false);
    expect(gate.showTrackersErrorInline).toBe(true);
    expect(gate.showEmpty).toBe(false);
  });

  it('shows a tracker retry as the page when there are no cards', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      hasCards: false,
      hasFilteredItems: false,
      trackersError: 'disk',
    });
    expect(gate.showTrackersErrorFull).toBe(true);
    expect(gate.showEmpty).toBe(false);
    expect(gate.showTrackersErrorInline).toBe(false);
  });

  it('keeps credit-card tiles when a later cards refresh fails, with an inline retry', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      cardsError: 'disk',
    });
    expect(gate.showCardsError).toBe(false);
    expect(gate.showCardsErrorInline).toBe(true);
    expect(gate.showEmpty).toBe(false);
  });

  it('full-screen cards error only when there are no tiles', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      hasCards: false,
      hasFilteredItems: false,
      cardsError: 'disk',
    });
    expect(gate.showCardsError).toBe(true);
    expect(gate.showCardsErrorInline).toBe(false);
  });

  it('keeps loaded tracker tiles when the credit-card query fails', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      hasCards: false,
      hasTrackers: true,
      hasFilteredItems: true,
      cardsError: 'disk',
    });
    expect(gate.showCardsError).toBe(false);
    expect(gate.showCardsErrorInline).toBe(true);
    expect(gate.showEmpty).toBe(false);
    expect(gate.showTrackersErrorFull).toBe(false);
  });

  it('keeps last tracker tiles on Trackers-only when a later tracker refresh fails', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      sourceShowsAccounts: false,
      hasTrackers: true,
      trackersError: 'disk',
    });
    expect(gate.showTrackersErrorFull).toBe(false);
    expect(gate.showTrackersErrorInline).toBe(true);
  });

  it('keeps last tracker tiles on All when cards are gone and trackers fail', () => {
    const gate = cardsHubPaintGate({
      ...ready,
      hasCards: false,
      hasTrackers: true,
      trackersError: 'disk',
    });
    expect(gate.showTrackersErrorFull).toBe(false);
    expect(gate.showTrackersErrorInline).toBe(true);
  });

  it('spinners Trackers-only until tracker rows exist', () => {
    expect(
      cardsHubPaintGate({
        ...ready,
        sourceShowsAccounts: false,
        hasFilteredItems: false,
        trackersLoading: true,
      }).showSpinner,
    ).toBe(true);
  });
});
