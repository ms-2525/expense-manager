/**
 * Cards tab — hub (compact C). Visualization only.
 */

import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { AppHeader } from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { useTabBarScrollPadding } from '@/ui/components/FloatingTabBar';
import { Screen } from '@/ui/components/Screen';
import { Button } from '@/ui/components/Button';
import { MotionView } from '@/ui/motion';
import { CardsHubCard } from '@/ui/cards/CardsHubCard';
import { useCardsHub } from '@/ui/cards/useCreditCardStatus';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function CardsHubScreen() {
  const tabBarScrollPad = useTabBarScrollPadding();
  const router = useRouter();
  const [archiveOpen, setArchiveOpen] = useState(false);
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

  const empty = !loading && !error && active.length === 0 && archived.length === 0;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AppHeader title="Cards" />
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centeredPad}>
          <Text style={styles.errorText}>{error}</Text>
          <Button label="Retry" onPress={reload} />
        </View>
      ) : empty ? (
        <View style={styles.centeredPad}>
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
            <View style={styles.list}>
              {active.map((status) => (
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

            {archived.length > 0 ? (
              <View style={styles.archiveSection}>
                <AppPressable
                  onPress={() => setArchiveOpen((o) => !o)}
                  style={styles.archiveToggle}
                  accessibilityRole="button"
                  accessibilityLabel={
                    archiveOpen ? 'Hide archive' : 'Show archive'
                  }
                >
                  <Text style={styles.archiveLabel}>
                    Archive{' '}
                    <Text style={styles.archiveCount}>
                      · {archived.length}
                    </Text>
                  </Text>
                  <Text style={styles.archiveChev}>
                    {archiveOpen ? '▾ Hide' : '▸ Show'}
                  </Text>
                </AppPressable>
                {archiveOpen ? (
                  <View style={styles.list}>
                    {archived.map((status) => (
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
                  </View>
                ) : null}
              </View>
            ) : null}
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
    justifyContent: 'flex-start',
  },
  errorText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.moneyNegative,
    textAlign: 'center',
    marginBottom: space[16],
  },
  archiveSection: {
    marginTop: space[8],
    gap: space[10],
  },
  archiveToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space[10],
    paddingHorizontal: space[12],
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.stroke,
  },
  archiveLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textSoft,
  },
  archiveCount: {
    fontFamily: fonts.semibold,
    color: colors.textMuted,
  },
  archiveChev: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  dim: {
    opacity: 0.72,
  },
});
