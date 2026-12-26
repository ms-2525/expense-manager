/**
 * Cards tab — hub (compact C). Visualization only.
 * Title-line cycle All / Accounts / Trackers with counts; All-cards + Paid filters stay put.
 * Tiles: last-statement Overdue → Due soon → Paid, then earliest due date.
 */

import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { CreditCardStatusResult } from '@/domain/creditCardStatus';
import {
  billTrackerDetailHref,
  billTrackerHubCardPaint,
  billTrackerHubPickerOption,
  billTrackerSourceShowsAccounts,
  billTrackerSourceShowsTrackers,
  BillTrackerSourceCycle,
  cardsHubFilterEmptyCopy,
  cardsHubPaintGate,
  filterTrackerTilesByPaymentStatus,
  pickHubItemsById,
  resolveHubPickerId,
  useBillTrackersHub,
  type BillTrackerSourceFilter,
} from '@/features/billTracker';
import { AppHeader } from '@/ui/components/AppHeader';
import { tabBarAccent } from '@/ui/components/tabBarPaint';
import { CollapsedArchiveSection } from '@/ui/components/CollapsedArchiveSection';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { MotionView, SwapFadeView } from '@/ui/motion';
import { CardsHubCard } from '@/ui/cards/CardsHubCard';
import { CardsHubFilterChips } from '@/ui/cards/CardsHubFilterChips';
import {
  buildCardsHubFilterChips,
  filterCardsByPaymentStatus,
  sortCardsByPaymentUrgency,
  sortCardsHubItemsByPaymentUrgency,
  type CardsHubFilterKey,
} from '@/ui/cards/cardsHubFilter';
import { useCardsHub } from '@/ui/cards/useCreditCardStatus';
import { colors, space } from '@/ui/theme/tokens';

type TrackerHubTile = {
  kind: 'tracker';
  id: string;
  status: CreditCardStatusResult;
  paint: ReturnType<typeof billTrackerHubCardPaint>;
};

type HubListItem =
  | { kind: 'account'; status: CreditCardStatusResult }
  | { kind: 'tracker'; tile: TrackerHubTile };

export default function CardsHubScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [filterKey, setFilterKey] = useState<CardsHubFilterKey>('all');
  const [sourceKey, setSourceKey] = useState<BillTrackerSourceFilter>('all');
  /** null = all cards (trial account dropdown). */
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const {
    active,
    archived,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    loading,
    error,
    reload,
  } = useCardsHub();
  const trackersHub = useBillTrackersHub();

  const trackerTiles = useMemo((): TrackerHubTile[] => {
    const today = trackersHub.todayIso;
    if (!today) return [];
    return trackersHub.rows.map((row) => {
      const paint = billTrackerHubCardPaint(row, today);
      return {
        kind: 'tracker' as const,
        id: row.tracker.id,
        status: paint.status,
        paint,
      };
    });
  }, [trackersHub.rows, trackersHub.todayIso]);

  const showAccounts = billTrackerSourceShowsAccounts(sourceKey);
  const showTrackers = billTrackerSourceShowsTrackers(sourceKey);

  const accountOptions = useMemo((): SelectOption[] => {
    const opts: SelectOption[] = [];
    if (showAccounts) {
      for (const status of active) {
        opts.push({
          value: status.hub.accountId,
          label: status.hub.name,
          isCreditCard: true,
        });
      }
      for (const status of archived) {
        opts.push({
          value: status.hub.accountId,
          label: `${status.hub.name} (archived)`,
          isCreditCard: true,
        });
      }
    }
    if (showTrackers) {
      for (const tile of trackerTiles) {
        opts.push(
          billTrackerHubPickerOption(tile.id, tile.status.hub.name),
        );
      }
    }
    return opts;
  }, [active, archived, showAccounts, showTrackers, trackerTiles]);

  const accountId = resolveHubPickerId(
    selectedAccountId,
    accountOptions.map((o) => o.value),
  );

  const activeByAccount = useMemo(() => {
    if (!showAccounts) return [];
    if (accountId == null) return active;
    return active.filter((c) => c.hub.accountId === accountId);
  }, [active, accountId, showAccounts]);

  const archivedByAccount = useMemo(() => {
    if (!showAccounts) return [];
    if (accountId == null) return archived;
    return archived.filter((c) => c.hub.accountId === accountId);
  }, [archived, accountId, showAccounts]);

  const trackersByPicker = useMemo(() => {
    if (!showTrackers) return [];
    return pickHubItemsById(trackerTiles, accountId);
  }, [showTrackers, trackerTiles, accountId]);

  const paymentPool = useMemo(() => {
    const statuses: CreditCardStatusResult[] = [
      ...activeByAccount,
      ...trackersByPicker.map((t) => t.status),
    ];
    return statuses;
  }, [activeByAccount, trackersByPicker]);

  const filterChips = useMemo(
    () => buildCardsHubFilterChips(paymentPool),
    [paymentPool],
  );
  const filteredActive = useMemo(
    () => filterCardsByPaymentStatus(activeByAccount, filterKey),
    [activeByAccount, filterKey],
  );
  const filteredArchived = useMemo(
    () => filterCardsByPaymentStatus(archivedByAccount, filterKey),
    [archivedByAccount, filterKey],
  );
  const filteredTrackers = useMemo(
    () => filterTrackerTilesByPaymentStatus(trackersByPicker, filterKey),
    [trackersByPicker, filterKey],
  );
  const hubList = useMemo(
    () =>
      sortCardsHubItemsByPaymentUrgency(
        [
          ...filteredActive.map(
            (status): HubListItem => ({ kind: 'account', status }),
          ),
          ...filteredTrackers.map(
            (tile): HubListItem => ({ kind: 'tracker', tile }),
          ),
        ],
        (item) => (item.kind === 'account' ? item.status : item.tile.status),
      ),
    [filteredActive, filteredTrackers],
  );
  const archivedList = useMemo(
    () => sortCardsByPaymentUrgency(filteredArchived),
    [filteredArchived],
  );

  const hasCards = active.length > 0 || archived.length > 0;
  const paintGate = cardsHubPaintGate({
    cardsLoading: loading,
    cardsError: error,
    hasCards,
    trackersLoading: trackersHub.loading,
    trackersError: trackersHub.error,
    hasTrackers: trackerTiles.length > 0,
    sourceShowsTrackers: showTrackers,
    sourceShowsAccounts: showAccounts,
    hasFilteredItems:
      filteredActive.length > 0 ||
      filteredArchived.length > 0 ||
      filteredTrackers.length > 0,
  });

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader
        title="Cards"
        titleColor={tabBarAccent('cards')}
        titleRight={
          <BillTrackerSourceCycle
            selectedKey={sourceKey}
            accountCount={active.length + archived.length}
            trackerCount={trackerTiles.length}
            onSelect={setSourceKey}
          />
        }
      />
      {paintGate.showSpinner ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paintGate.showCardsError ? (
        <View style={styles.empty}>
          <LoadErrorState
            title="Could not load cards"
            body={error ?? 'Could not load credit cards.'}
            onRetry={() => {
              reload();
              trackersHub.reload();
            }}
          />
        </View>
      ) : paintGate.showTrackersErrorFull ? (
        <View style={styles.empty}>
          <LoadErrorState
            title="Could not load bill trackers"
            body={trackersHub.error ?? 'Could not load bill trackers.'}
            onRetry={trackersHub.reload}
          />
        </View>
      ) : (
        <>
          {paintGate.showEmpty ? (
            // Top of content band (not screen-center) — floating tab bar would
            // otherwise pull a flex-centered empty state too low.
            <View style={styles.empty}>
              <EmptyState
                icon="card-outline"
                title="No credit cards"
                body="Add a credit-card account in Settings to see statement status here."
              />
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={[
                styles.scroll,
                { paddingBottom: tabBarScrollPad },
              ]}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
            >
          <MotionView>
            {accountOptions.length > 1 ? (
              <View style={styles.cardSelect}>
                <SelectField
                  sheetTitle="Select card"
                  placeholder="All cards"
                  allowNone
                  noneLabel="All cards"
                  options={accountOptions}
                  value={accountId}
                  onChange={setSelectedAccountId}
                  dense
                  searchThreshold={6}
                />
              </View>
            ) : null}

            <CardsHubFilterChips
              chips={filterChips}
              selectedKey={filterKey}
              onSelect={setFilterKey}
            />

            {paintGate.showCardsErrorInline ? (
              <LoadErrorState
                title="Could not load cards"
                body={error ?? 'Could not load credit cards.'}
                onRetry={() => {
                  reload();
                  trackersHub.reload();
                }}
              />
            ) : null}

            {paintGate.showTrackersErrorInline ? (
              <LoadErrorState
                title="Could not load bill trackers"
                body={trackersHub.error ?? 'Could not load bill trackers.'}
                onRetry={trackersHub.reload}
              />
            ) : null}

            <SwapFadeView
              swapKey={`${sourceKey}|${filterKey}|${accountId ?? ''}`}
            >
              {paintGate.showFilterEmpty ? (
                <EmptyState
                  icon="filter-outline"
                  title="No cards in this filter"
                  body={cardsHubFilterEmptyCopy({
                    source: sourceKey,
                    trackerCount: trackersHub.rows.length,
                    pickerId: accountId,
                  })}
                />
              ) : (
                <View style={styles.list}>
                  {hubList.map((item) =>
                    item.kind === 'account' ? (
                      <CardsHubCard
                        key={`account:${item.status.hub.accountId}`}
                        status={item.status}
                        currencySymbol={currencySymbol}
                        dateDisplayFormat={dateDisplayFormat}
                        amountDisplayFormat={amountDisplayFormat}
                        onPress={
                          item.status.incomplete
                            ? undefined
                            : () =>
                                router.push(
                                  `/cards/${item.status.hub.accountId}` as Href,
                                )
                        }
                      />
                    ) : (
                      <CardsHubCard
                        key={`tracker:${item.tile.id}`}
                        status={item.tile.paint.status}
                        currencySymbol={currencySymbol}
                        dateDisplayFormat={dateDisplayFormat}
                        amountDisplayFormat={amountDisplayFormat}
                        cornerRibbon={item.tile.paint.cornerRibbon}
                        lastDueMinor={item.tile.paint.lastDueMinor}
                        lastPaidMinor={item.tile.paint.lastPaidMinor}
                        lastPendingMinor={item.tile.paint.lastPendingMinor}
                        hideLastMoney={item.tile.paint.hideLastMoney}
                        lastPaidViaLabel={item.tile.paint.lastPaidViaLabel}
                        onPress={() =>
                          router.push(
                            billTrackerDetailHref(item.tile.id) as Href,
                          )
                        }
                      />
                    ),
                  )}
                </View>
              )}
            </SwapFadeView>

            <CollapsedArchiveSection
              count={archivedList.length}
              open={archiveOpen}
              onToggle={() => setArchiveOpen((o) => !o)}
            >
              {archivedList.map((status) => (
                <View key={status.hub.accountId} style={styles.dim}>
                  <CardsHubCard
                    status={status}
                    currencySymbol={currencySymbol}
                    dateDisplayFormat={dateDisplayFormat}
                    amountDisplayFormat={amountDisplayFormat}
                    onPress={
                      status.incomplete
                        ? undefined
                        : () =>
                            router.push(
                              `/cards/${status.hub.accountId}` as Href,
                            )
                    }
                  />
                </View>
              ))}
            </CollapsedArchiveSection>
          </MotionView>
            </ScrollView>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 0,
    gap: space[12],
  },
  /** Extra gap under card picker before payment chips. */
  cardSelect: {
    marginBottom: space[10],
  },
  list: {
    gap: space[12],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Match Home / Transactions list empties: sit under the header, not mid-screen. */
  empty: {
    flex: 1,
    paddingTop: space[16],
  },
  dim: {
    opacity: 0.72,
  },
});
