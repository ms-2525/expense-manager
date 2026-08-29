/**
 * Cards hub: which tiles show for All / Accounts / Trackers + picker + Paid chips.
 * Pure — screen only maps results onto CardsHubCard.
 */

import type { CreditCardStatusResult } from '@/domain/creditCardStatus';
import {
  filterCardsByPaymentStatus,
  type CardsHubFilterKey,
} from '@/ui/cards/cardsHubFilter';

import type { BillTrackerSourceFilter } from '../domain';

export function billTrackerSourceShowsAccounts(
  source: BillTrackerSourceFilter,
): boolean {
  return source !== 'trackers';
}

export function billTrackerSourceShowsTrackers(
  source: BillTrackerSourceFilter,
): boolean {
  return source !== 'accounts';
}

export function pickHubItemsById<T extends { id: string }>(
  items: readonly T[],
  selectedId: string | null,
): T[] {
  if (selectedId == null) return [...items];
  return items.filter((item) => item.id === selectedId);
}

export function resolveHubPickerId(
  selectedId: string | null,
  optionIds: readonly string[],
): string | null {
  if (selectedId == null) return null;
  return optionIds.includes(selectedId) ? selectedId : null;
}

export function filterTrackerTilesByPaymentStatus<
  T extends { id: string; status: CreditCardStatusResult },
>(tiles: readonly T[], key: CardsHubFilterKey): T[] {
  const allowed = new Set(
    filterCardsByPaymentStatus(
      tiles.map((t) => t.status),
      key,
    ).map((s) => s.hub.accountId),
  );
  return tiles.filter((t) => allowed.has(t.id));
}

export function cardsHubFilterEmptyCopy(input: {
  source: BillTrackerSourceFilter;
  trackerCount: number;
  pickerId: string | null;
}): string {
  if (input.source === 'trackers' && input.trackerCount === 0) {
    return 'Add a bill tracker from Settings → Accounts.';
  }
  if (input.pickerId != null) {
    return 'Try All cards, or another payment status.';
  }
  return 'Try All, or another payment status.';
}

export type CardsHubPaintGateInput = {
  cardsLoading: boolean;
  cardsError: string | null;
  hasCards: boolean;
  trackersLoading: boolean;
  trackersError: string | null;
  hasTrackers: boolean;
  sourceShowsTrackers: boolean;
  sourceShowsAccounts: boolean;
  hasFilteredItems: boolean;
};

export type CardsHubPaintGate = {
  showSpinner: boolean;
  showCardsError: boolean;
  showCardsErrorInline: boolean;
  showTrackersErrorFull: boolean;
  showEmpty: boolean;
  showTrackersErrorInline: boolean;
  showFilterEmpty: boolean;
};

/**
 * Cards hub paint: ledger tiles can show while trackers still load.
 * Tracker failure must not blank cached cards. A later cards refresh fail
 * keeps last tiles and shows inline Try again (`listRefreshPaint` rule).
 * A cards-query fail with no ledger tiles still keeps loaded tracker tiles
 * (same inline Try again). Full-screen cards error only when there are no
 * cards and no trackers.
 */
export function cardsHubPaintGate(
  input: CardsHubPaintGateInput,
): CardsHubPaintGate {
  const sourceShowsOnlyTrackers =
    input.sourceShowsTrackers && !input.sourceShowsAccounts;

  const showSpinner =
    !input.cardsError &&
    ((input.cardsLoading && !input.hasCards) ||
      (!input.hasCards &&
        input.trackersLoading &&
        !input.hasTrackers) ||
      (sourceShowsOnlyTrackers &&
        input.trackersLoading &&
        !input.hasTrackers &&
        !input.trackersError));

  const showCardsError =
    Boolean(input.cardsError) && !input.hasCards && !input.hasTrackers;
  const showCardsErrorInline =
    !showSpinner &&
    Boolean(input.cardsError) &&
    (input.hasCards || input.hasTrackers);

  const showTrackersErrorFull =
    !showSpinner &&
    !showCardsError &&
    Boolean(input.trackersError) &&
    !input.hasTrackers &&
    (!input.hasCards || sourceShowsOnlyTrackers);

  const showEmpty =
    !showSpinner &&
    !showCardsError &&
    !showTrackersErrorFull &&
    !input.hasCards &&
    !input.hasTrackers;

  const showTrackersErrorInline =
    !showSpinner &&
    !showCardsError &&
    !showTrackersErrorFull &&
    Boolean(input.trackersError) &&
    (input.hasCards || input.hasTrackers);

  const waitingOnTrackers =
    input.sourceShowsTrackers &&
    input.trackersLoading &&
    !input.trackersError;

  const showFilterEmpty =
    !showSpinner &&
    !showCardsError &&
    !showTrackersErrorFull &&
    !showEmpty &&
    !waitingOnTrackers &&
    (input.hasCards || input.hasTrackers) &&
    !input.hasFilteredItems;

  return {
    showSpinner,
    showCardsError,
    showCardsErrorInline,
    showTrackersErrorFull,
    showEmpty,
    showTrackersErrorInline,
    showFilterEmpty,
  };
}
