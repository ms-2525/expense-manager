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
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export default function BillTrackersListScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();
  const [rows, setRows] = useState<BillTracker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    setError(null);
    try {
      const db = await openAppDatabase();
      setRows(await listBillTrackers(db, userId));
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not load bill trackers.';
      setError(message);
      showError('Could not load bill trackers', e, message);
    } finally {
      setLoading(false);
    }
  }, [userId, showError]);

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

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {loading ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : error && rows.length === 0 ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load bill trackers"
            body={error}
            onRetry={() => {
              setLoading(true);
              void load();
            }}
          />
        </View>
      ) : rows.length === 0 ? (
        <EmptyState
          icon="card-outline"
          title="No bill trackers"
          body="Track statement and due dates for a card you do not record in the ledger."
          actionLabel="Add bill tracker"
          onAction={() => router.push(BILL_TRACKER_NEW_PATH as Href)}
        />
      ) : (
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
      )}
      {noticeDialog}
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
    paddingBottom: space[24],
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
