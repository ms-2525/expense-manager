/**
 * Credit-card statement landing: category spend, Paid tile, Show all.
 * Transaction drills open full-page routes (no transaction popup).
 */

import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { HubCategoryRow } from '@/domain/analysis';
import { buildStatementChargeCategoryRows } from '@/domain/creditCardStatus';
import { todayIsoLocal } from '@/domain/dates';
import { summarizeLedgerLines } from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';
import { useAccountLedgerHeaderActions } from '@/ui/accounts/accountLedgerChrome';
import { AnalysisHubCategoryList } from '@/ui/analysis/AnalysisHubCategoryList';
import { analysisPanelStyles } from '@/ui/analysis/analysisPanelStyles';
import {
  CardStatementCashbackReportSheet,
  type CardStatementCashbackReportChoice,
} from '@/ui/cards/CardStatementCashbackReportSheet';
import { CardStatementFallback } from '@/ui/cards/CardStatementFallback';
import { CardStatementPaidTile } from '@/ui/cards/CardStatementPaidTile';
import {
  cardStatementCashbackReportHref,
  type CardStatementCashbackReportScope,
} from '@/ui/cards/cardStatementCashbackReportHref';
import {
  cardStatementDrillHref,
  type CardStatementDrillSpec,
} from '@/ui/cards/cardStatementDrill';
import { cardStatementLandingPaint } from '@/ui/cards/cardStatementLandingPaint';
import {
  partitionStatementForCycle,
  statementActivityEndIso,
} from '@/ui/cards/cardStatementCycle';
import { formatPeriodRangeLabel } from '@/ui/cards/cardsCopy';
import { useCardStatementData } from '@/ui/cards/useCardStatementData';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { Screen } from '@/ui/components/Screen';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

function toHubRow(row: {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  amountMinor: number;
  subs: HubCategoryRow['subs'];
}): HubCategoryRow {
  return { ...row, priorAmountMinor: null };
}

export function CardStatementCategoryScreen({
  accountId,
  closeIso,
}: {
  accountId: string | undefined;
  closeIso: string | undefined;
}) {
  const router = useRouter();
  const data = useCardStatementData(accountId);
  const todayIso = data.todayIso || todayIsoLocal();
  const [cashbackReportSheetOpen, setCashbackReportSheetOpen] = useState(false);

  const cycle = useMemo(() => {
    if (!data.status || !closeIso) return null;
    return data.status.cycles.find((c) => c.periodEndIso === closeIso) ?? null;
  }, [data.status, closeIso]);

  const activityEndIso = cycle
    ? statementActivityEndIso(cycle, todayIso)
    : null;

  const partitioned = useMemo(() => {
    if (!cycle || !accountId) return { charges: [], paid: [] as AccountLedgerLine[] };
    return partitionStatementForCycle({
      allLinesNewest: data.allLinesNewest as AccountLedgerLine[],
      accountId,
      cycle,
      cycles: data.status?.cycles ?? [],
      todayIso,
    });
  }, [
    cycle,
    accountId,
    todayIso,
    data.allLinesNewest,
    data.status?.cycles,
  ]);

  const hubCategories = useMemo(
    () =>
      buildStatementChargeCategoryRows(partitioned.charges).map(toHubRow),
    [partitioned.charges],
  );

  const paidMinor = summarizeLedgerLines(partitioned.paid).netMinor;

  const pathSegments = useMemo((): StackPathSegment[] => {
    const accountSeg = data.ledger?.account
      ? accountPathSegment(data.ledger.account)
      : null;
    const periodLabel =
      cycle && data.dateDisplayFormat
        ? formatPeriodRangeLabel(
            cycle.periodStartIso,
            cycle.periodEndIso,
            data.dateDisplayFormat,
          )
        : 'Statement';
    return accountSeg
      ? [accountSeg, { label: periodLabel }]
      : [{ label: periodLabel }];
  }, [data.ledger?.account, data.dateDisplayFormat, cycle]);

  useStackPathTitle(pathSegments);

  const cashbackReportScope = useMemo((): CardStatementCashbackReportScope | null => {
    if (!accountId || !data.ledger || !cycle || !activityEndIso) return null;
    return {
      accountId,
      accountName: data.ledger.account.name,
      startIso: cycle.periodStartIso,
      endIso: activityEndIso,
    };
  }, [accountId, data.ledger, cycle, activityEndIso]);

  useAccountLedgerHeaderActions(accountId ?? data.ledger?.account.id, {
    allowAddTransaction: false,
    cashbackRatesInsteadOfSearch: true,
    cashbackReportsReady: cashbackReportScope != null,
    onCashbackPress: () => setCashbackReportSheetOpen(true),
  });

  const openCashbackReport = useCallback(
    (choice: CardStatementCashbackReportChoice) => {
      if (!cashbackReportScope) return;
      router.push(
        cardStatementCashbackReportHref(choice, cashbackReportScope),
      );
    },
    [cashbackReportScope, router],
  );

  const openDrill = useCallback(
    (spec: CardStatementDrillSpec) => {
      const id = accountId ?? data.ledger?.account.id;
      const endIso = cycle?.periodEndIso ?? closeIso;
      if (!id || !endIso) return;
      router.push(cardStatementDrillHref(id, endIso, spec));
    },
    [accountId, closeIso, cycle?.periodEndIso, data.ledger?.account.id, router],
  );

  const landing = cardStatementLandingPaint({
    loading: data.loading,
    error: data.error,
    hasLedger: data.ledger != null,
    hasStatus: data.status != null,
    notFound: data.notFound,
    hasCycle: cycle != null,
  });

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
  if (!data.ledger) return null;

  return (
    <View style={styles.root}>
      <Screen edges={['left', 'right', 'bottom']} scroll>
        <View style={analysisPanelStyles.reportBody}>
          {data.error ? (
            <Text style={styles.refreshError}>{data.error}</Text>
          ) : null}
          <AnalysisHubCategoryList
            categories={hubCategories}
            flow="all"
            currencySymbol={data.currencySymbol}
            amountDisplayFormat={data.amountDisplayFormat}
            emptyText="Cycle charges for this statement will show here by category."
            nameAlwaysExpands
            onCategoryPress={(category) =>
              openDrill({
                kind: 'category',
                categoryId: category.categoryId,
                title: category.categoryName,
                titleIcon: category.categoryIcon,
              })
            }
            onSubcategoryPress={(category, sub) =>
              openDrill({
                kind: 'sub',
                categoryId: category.categoryId,
                subcategoryId: sub.subcategoryId,
                title: sub.subcategoryName,
                titleIcon: sub.subcategoryIcon ?? category.categoryIcon,
              })
            }
          />
          <CardStatementPaidTile
            amountMinor={paidMinor}
            currencySymbol={data.currencySymbol}
            amountDisplayFormat={data.amountDisplayFormat}
            onPress={() =>
              openDrill({ kind: 'paid', title: 'Paid', titleIcon: null })
            }
          />
          <DashedFieldButton
            label="Show all transactions"
            onPress={() =>
              openDrill({
                kind: 'all',
                title: 'All transactions',
                titleIcon: null,
              })
            }
            style={styles.showAll}
          />
        </View>
      </Screen>
      <CardStatementCashbackReportSheet
        visible={cashbackReportSheetOpen}
        onDismiss={() => setCashbackReportSheetOpen(false)}
        onSelect={openCashbackReport}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  showAll: {
    marginTop: space[6],
  },
  refreshError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
