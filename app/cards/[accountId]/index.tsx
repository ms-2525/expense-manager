/**
 * Cards detail — statement cycle list (variant A). Visualization only.
 */

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AccountNotesIconButton } from '@/ui/accounts/AccountNotesIconButton';
import { useAccountNotesEntry } from '@/ui/accounts/useAccountNotesEntry';
import { AppHeader } from '@/ui/components/AppHeader';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { CardsCycleCard } from '@/ui/cards/CardsCycleCard';
import { useCardsDetail } from '@/ui/cards/useCreditCardStatus';
import { accountEditHref } from '@/ui/navigation/accountRoutes';
import { MotionView } from '@/ui/motion';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  colors,
  fonts,
  fontSize,
  layout,
  space,
} from '@/ui/theme/tokens';

export default function CardsDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ accountId: string }>();
  const accountId =
    typeof params.accountId === 'string' ? params.accountId : undefined;

  const {
    status,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    loading,
    error,
    notFound,
    reload,
  } = useCardsDetail(accountId);
  const { hasNotes, openNotes } = useAccountNotesEntry(accountId);

  const title = status
    ? `${resolveAccountEmoji(status.hub.icon, 'Credit card')} ${status.hub.name}`
    : 'Card';

  const paint = listRefreshPaint({
    loading: loading && !status,
    error,
    rowCount: status ? 1 : 0,
  });

  return (
    <Screen>
      <AppHeader
        title={title}
        onBack={() => router.back()}
        right={
          accountId ? (
            <AccountNotesIconButton
              hasNotes={hasNotes}
              onPress={openNotes}
            />
          ) : null
        }
      />
      {paint === 'loading' ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.centeredPad}>
          <LoadErrorState
            title="Could not load card"
            body={error ?? 'Could not load card.'}
            onRetry={reload}
          />
        </View>
      ) : notFound || !status ? (
        <View style={styles.centeredPad}>
          <EmptyState
            icon="card-outline"
            title="Card not found"
            body="This card is not on this phone."
            actionLabel="Back to Cards"
            onAction={() => router.back()}
          />
        </View>
      ) : status.incomplete ? (
        <View style={styles.centeredPad}>
          {error ? <Text style={styles.refreshError}>{error}</Text> : null}
          <Text style={styles.errorText}>
            Set billing cycle day and payment grace in account settings to see
            statements.
          </Text>
          {accountId ? (
            <Button
              label="Set billing details"
              onPress={() => router.push(accountEditHref(accountId))}
            />
          ) : null}
          <Button
            label="Back to Cards"
            variant="secondary"
            onPress={() => router.back()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {error ? <Text style={styles.refreshError}>{error}</Text> : null}
          <MotionView>
            <View style={styles.list}>
              {status.cycles.map((cycle) => (
                <CardsCycleCard
                  key={cycle.id}
                  cycle={cycle}
                  currencySymbol={currencySymbol}
                  dateDisplayFormat={dateDisplayFormat}
                  amountDisplayFormat={amountDisplayFormat}
                  onPress={
                    accountId
                      ? () =>
                          router.push(
                            `/cards/${accountId}/statement/${cycle.periodEndIso}` as Href,
                          )
                      : undefined
                  }
                />
              ))}
            </View>
          </MotionView>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: layout.screenBottomPadding,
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
  errorText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  refreshError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
