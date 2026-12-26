/**
 * Full-page card statement drill list (All / Paid / Category / Subcategory).
 * Rebuilds the same cycle partition from route params on its own latest load.
 */

import { useNavigation, useRouter, type Href } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { todayIsoLocal } from '@/domain/dates';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import { TransactionDrillPage } from '@/ui/analysis/TransactionDrillPage';
import { EmptyState } from '@/ui/components/EmptyState';
import { Screen } from '@/ui/components/Screen';

import { CardStatementFallback } from './CardStatementFallback';
import {
  buildCardStatementDrillList,
  parseCardStatementDrillParams,
} from './cardStatementDrill';
import { partitionStatementForCycle } from './cardStatementCycle';
import { cardStatementLandingPaint } from './cardStatementLandingPaint';
import { formatPeriodRangeLabel } from './cardsCopy';
import { useCardStatementData } from './useCardStatementData';

type Props = {
  raw: Record<string, string | string[] | undefined>;
};

export function CardStatementDrillTransactionsScreen({ raw }: Props) {
  const navigation = useNavigation();
  const router = useRouter();
  const parsed = useMemo(() => parseCardStatementDrillParams(raw), [raw]);
  const data = useCardStatementData(parsed?.accountId);
  const todayIso = data.todayIso || todayIsoLocal();

  const cycle = useMemo(() => {
    if (!parsed || !data.status) return null;
    return (
      data.status.cycles.find((c) => c.periodEndIso === parsed.closeIso) ?? null
    );
  }, [data.status, parsed]);

  const landing = cardStatementLandingPaint({
    loading: data.loading,
    error: data.error,
    hasLedger: data.ledger != null,
    hasStatus: data.status != null,
    notFound: data.notFound,
    hasCycle: cycle != null,
  });

  const partitioned = useMemo(() => {
    if (!parsed || !cycle || !data.status) {
      return { charges: [], paid: [] };
    }
    return partitionStatementForCycle({
      allLinesNewest: data.allLinesNewest,
      accountId: parsed.accountId,
      cycle,
      cycles: data.status.cycles,
      todayIso,
    });
  }, [cycle, data.allLinesNewest, data.status, parsed, todayIso]);

  const drill = useMemo(() => {
    if (!parsed || !data.ledger) {
      return { transactions: [], lineGroups: undefined };
    }
    return buildCardStatementDrillList({
      kind: parsed.kind,
      categoryId: parsed.categoryId,
      subcategoryId: parsed.subcategoryId,
      charges: partitioned.charges,
      paid: partitioned.paid,
      account: data.ledger.account,
    });
  }, [data.ledger, parsed, partitioned]);

  const headerTitle = useMemo(() => {
    if (!parsed) return 'Transactions';
    const emoji = resolveMasterEmoji(parsed.titleIcon);
    return emoji ? `${emoji} ${parsed.title}` : parsed.title;
  }, [parsed]);

  useLayoutEffect(() => {
    navigation.setOptions({ title: headerTitle });
  }, [headerTitle, navigation]);

  if (!parsed) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="receipt-outline"
            title="Transactions not found"
            body="Open the statement again."
            actionLabel="Back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  if (landing !== 'ready') {
    return (
      <CardStatementFallback
        landing={landing}
        error={data.error}
        onRetry={data.reload}
        onBack={() => router.back()}
      />
    );
  }

  const periodSubtitle =
    cycle && data.dateDisplayFormat
      ? formatPeriodRangeLabel(
          cycle.periodStartIso,
          cycle.periodEndIso,
          data.dateDisplayFormat,
        )
      : '';

  return (
    <TransactionDrillPage
      title={parsed.title}
      titleIcon={parsed.titleIcon}
      subtitle={periodSubtitle}
      currencySymbol={data.currencySymbol}
      amountDisplayFormat={data.amountDisplayFormat}
      dateDisplayFormat={data.dateDisplayFormat}
      accountFilterId={parsed.accountId}
      transactions={drill.transactions}
      lineGroups={drill.lineGroups}
      groupByDay
      compactHeader
      error={data.error}
      onPressTransaction={(transactionId) =>
        router.push(`/transactions/${transactionId}` as Href)
      }
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
