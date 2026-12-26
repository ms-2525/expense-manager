/**
 * Settings → Accounts → Bill trackers — master list (add / edit / delete).
 */

import { useFocusEffect, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  BILL_TRACKER_NEW_PATH,
  billTrackerEditHref,
  listBillTrackers,
  type BillTracker,
} from '@/features/billTracker';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { Screen } from '@/ui/components/Screen';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function BillTrackersListScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { userId } = useDataMode();
  const [rows, setRows] = useState<BillTracker[]>([]);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    beginSoftLoad('bill-trackers');
    setError(null);
    try {
      const db = await openAppDatabase();
      setRows(await listBillTrackers(db, userId));
      markSoftPainted('bill-trackers');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load bill trackers.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <HeaderIconButton
            icon="add-outline"
            accessibilityLabel="Add bill tracker"
            onPress={() => router.push(BILL_TRACKER_NEW_PATH as Href)}
          />
        </View>
      ),
    });
  }, [navigation, router]);

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {paint === 'loading' ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load bill trackers"
            body={error ?? 'Could not load bill trackers.'}
            onRetry={() => void load()}
          />
        </View>
      ) : paint === 'empty' ? (
        <EmptyState
          icon="card-outline"
          title="No bill trackers"
          body="Track statement and due dates for a card you do not record in the ledger."
          actionLabel="Add bill tracker"
          onAction={() => router.push(BILL_TRACKER_NEW_PATH as Href)}
        />
      ) : (
        <>
          {error ? (
            <LoadErrorState
              title="Could not load bill trackers"
              body={error}
              onRetry={() => void load()}
            />
          ) : null}
          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {rows.map((row) => (
              <AppPressable
                key={row.id}
                onPress={() => router.push(billTrackerEditHref(row.id) as Href)}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${row.name}`}
              >
                <GradientSurface
                  variant="custom"
                  borderRadius={radii.md}
                  style={styles.card}
                >
                  <Text style={styles.name} numberOfLines={1}>
                    {resolveAccountEmoji(row.icon, 'Credit card')} {row.name}
                  </Text>
                  <Text style={styles.meta}>
                    Closes day {row.billingCycleDay} · {row.paymentGraceDays}{' '}
                    {row.paymentGraceDays === 1 ? 'day' : 'days'} grace
                  </Text>
                </GradientSurface>
              </AppPressable>
            ))}
          </ScrollView>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: space[10],
    paddingBottom: layout.screenBottomPadding,
  },
  card: {
    padding: space[14],
    gap: space[4],
  },
  name: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
