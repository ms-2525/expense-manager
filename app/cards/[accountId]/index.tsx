/**
 * Cards detail — statement cycle list (variant A). Visualization only.
 */

import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/ui/components/AppHeader';
import { Button } from '@/ui/components/Button';
import { Screen } from '@/ui/components/Screen';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { CardsCycleCard } from '@/ui/cards/CardsCycleCard';
import { useCardsDetail } from '@/ui/cards/useCreditCardStatus';
import { accountEditHref } from '@/ui/navigation/accountRoutes';
import { MotionView } from '@/ui/motion';
import {
  colors,
  fonts,
  fontSize,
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

  const title = status
    ? `${resolveAccountEmoji(status.hub.icon, 'Credit card')} ${status.hub.name}`
    : 'Card';

  return (
    <Screen>
      <AppHeader title={title} onBack={() => router.back()} />
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centeredPad}>
          <Text style={styles.errorText}>{error}</Text>
          <Button label="Retry" onPress={reload} />
        </View>
      ) : notFound || !status ? (
        <View style={styles.centeredPad}>
          <Text style={styles.errorText}>Card not found.</Text>
          <Button label="Back to Cards" onPress={() => router.back()} />
        </View>
      ) : status.incomplete ? (
        <View style={styles.centeredPad}>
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
  errorText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
