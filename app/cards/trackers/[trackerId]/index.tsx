/**
 * Bill tracker detail — same cycle cards as the account credit-card page.
 */

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AccountNotesIconButton } from '@/ui/accounts/AccountNotesIconButton';
import {
  billTrackerCycleHref,
  buildTrackerDetailCycles,
  fullyPaidViaCompactLabel,
  useBillTrackerDetail,
  useBillTrackerNotesEntry,
} from '@/features/billTracker';
import { AppHeader } from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { CardsCycleCard } from '@/ui/cards/CardsCycleCard';
import { MotionView } from '@/ui/motion';
import { space } from '@/ui/theme/tokens';

export default function BillTrackerDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ trackerId: string }>();
  const trackerId =
    typeof params.trackerId === 'string' ? params.trackerId : undefined;
  const data = useBillTrackerDetail(trackerId);
  const { hasNotes, openNotes } = useBillTrackerNotesEntry(trackerId);

  const title = data.tracker
    ? `${resolveAccountEmoji(data.tracker.icon, 'Credit card')} ${data.tracker.name}`
    : 'Bill tracker';

  const paints =
    data.tracker && data.current && data.todayIso
      ? buildTrackerDetailCycles(data.current, data.cycles, data.todayIso)
      : [];

  return (
    <Screen>
      <AppHeader
        title={title}
        onBack={() => router.back()}
        right={
          trackerId ? (
            <AccountNotesIconButton
              hasNotes={hasNotes}
              onPress={openNotes}
            />
          ) : null
        }
      />
      {data.loading ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : data.error ? (
        <View style={styles.centeredPad}>
          <LoadErrorState
            title="Could not load tracker"
            body={data.error}
            onRetry={data.reload}
          />
        </View>
      ) : data.notFound || !data.tracker ? (
        <View style={styles.centeredPad}>
          <EmptyState
            icon="card-outline"
            title="Tracker not found"
            body="This bill tracker is not on this phone."
            actionLabel="Back to Cards"
            onAction={() => router.back()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <MotionView>
            <View style={styles.list}>
              {paints.map((paint) => {
                const closeIso = paint.closeIso;
                return (
                  <CardsCycleCard
                    key={paint.snapshot.id}
                    cycle={paint.snapshot}
                    currencySymbol={data.currencySymbol}
                    dateDisplayFormat={data.dateDisplayFormat}
                    amountDisplayFormat={data.amountDisplayFormat}
                    hideLedgerExtras
                    unspecifiedDue={paint.unspecifiedDue}
                    paidViaLabel={fullyPaidViaCompactLabel(paint.paidVia)}
                    accessibilityLabel="View statement"
                    onPress={
                      trackerId && closeIso
                        ? () =>
                            router.push(
                              billTrackerCycleHref(
                                trackerId,
                                closeIso,
                              ) as Href,
                            )
                        : undefined
                    }
                  />
                );
              })}
            </View>
          </MotionView>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: space[32],
    gap: space[12],
  },
  list: {
    gap: space[12],
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredPad: {
    flex: 1,
    paddingTop: space[24],
    gap: space[16],
  },
});
