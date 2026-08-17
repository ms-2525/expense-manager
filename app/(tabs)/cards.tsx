/**
 * Cards tab — hub (compact C). Visualization only.
 */

import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/ui/components/AppHeader';
import { CollapsedArchiveSection } from '@/ui/components/CollapsedArchiveSection';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { MotionView } from '@/ui/motion';
import { CardsHubCard } from '@/ui/cards/CardsHubCard';
import { CardsHubFilterChips } from '@/ui/cards/CardsHubFilterChips';
import {
  buildCardsHubFilterChips,
  filterCardsByPaymentStatus,
  type CardsHubFilterKey,
} from '@/ui/cards/cardsHubFilter';
import { useCardsHub } from '@/ui/cards/useCreditCardStatus';
import { colors, space } from '@/ui/theme/tokens';

export default function CardsHubScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [filterKey, setFilterKey] = useState<CardsHubFilterKey>('all');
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

  const accountOptions = useMemo((): SelectOption[] => {
    const opts: SelectOption[] = [];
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
    return opts;
  }, [active, archived]);

  // Drop stale selection if the card was removed.
  const accountId =
    selectedAccountId != null &&
    accountOptions.some((o) => o.value === selectedAccountId)
      ? selectedAccountId
      : null;

  const activeByAccount = useMemo(() => {
    if (accountId == null) return active;
    return active.filter((c) => c.hub.accountId === accountId);
  }, [active, accountId]);

  const archivedByAccount = useMemo(() => {
    if (accountId == null) return archived;
    return archived.filter((c) => c.hub.accountId === accountId);
  }, [archived, accountId]);

  const filterChips = useMemo(
    () => buildCardsHubFilterChips(activeByAccount),
    [activeByAccount],
  );
  const filteredActive = useMemo(
    () => filterCardsByPaymentStatus(activeByAccount, filterKey),
    [activeByAccount, filterKey],
  );
  const filteredArchived = useMemo(
    () => filterCardsByPaymentStatus(archivedByAccount, filterKey),
    [archivedByAccount, filterKey],
  );

  const empty = !loading && !error && active.length === 0 && archived.length === 0;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader title="Cards" />
      {loading ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <LoadErrorState
            title="Could not load cards"
            body={error}
            onRetry={reload}
          />
        </View>
      ) : empty ? (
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

            {filteredActive.length === 0 &&
            (filterKey !== 'all' || accountId != null) ? (
              <EmptyState
                icon="filter-outline"
                title="No cards in this filter"
                body={
                  accountId != null
                    ? 'Try All cards, or another payment status.'
                    : 'Try All, or another payment status.'
                }
              />
            ) : (
              <View style={styles.list}>
                {filteredActive.map((status) => (
                  <CardsHubCard
                    key={status.hub.accountId}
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
                ))}
              </View>
            )}

            <CollapsedArchiveSection
              count={filteredArchived.length}
              open={archiveOpen}
              onToggle={() => setArchiveOpen((o) => !o)}
            >
              {filteredArchived.map((status) => (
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
