/**
 * Credit-card statement landing: category spend, Paid tile, Show all.
 */

import { useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { AnalysisLine, HubCategoryRow } from '@/domain/analysis';
import {
  partitionStatementLines,
  prevDueIsoForCycle,
  buildStatementChargeCategoryRows,
  statementChargesForCategory,
  statementChargesForSubcategory,
} from '@/domain/creditCardStatus';
import { todayIsoLocal } from '@/domain/dates';
import { summarizeLedgerLines } from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';
import {
  AccountLedgerError,
  AccountLedgerLoading,
  useAccountLedgerHeaderActions,
} from '@/ui/accounts/accountLedgerChrome';
import { AnalysisHubCategoryList } from '@/ui/analysis/AnalysisHubCategoryList';
import { analysisPanelStyles } from '@/ui/analysis/analysisPanelStyles';
import { AnalysisTransactionSheet } from '@/ui/analysis/AnalysisTransactionSheet';
import type { AnalysisSheetLineGroup } from '@/ui/analysis/analysisSheetPaging';
import { accountLedgerLineToAnalysisLine } from '@/ui/cards/accountLedgerLineToAnalysisLine';
import { CardStatementPaidTile } from '@/ui/cards/CardStatementPaidTile';
import {
  CardStatementCashbackReportSheet,
  type CardStatementCashbackReportChoice,
} from '@/ui/cards/CardStatementCashbackReportSheet';
import {
  cardStatementCashbackReportHref,
  type CardStatementCashbackReportScope,
} from '@/ui/cards/cardStatementCashbackReportHref';
import { cardStatementLandingPaint } from '@/ui/cards/cardStatementLandingPaint';
import { formatPeriodRangeLabel } from '@/ui/cards/cardsCopy';
import { useCardStatementData } from '@/ui/cards/useCardStatementData';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { EmptyState } from '@/ui/components/EmptyState';
import { Screen } from '@/ui/components/Screen';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

function statementActivityEndIso(
  cycle: { isOpen: boolean; periodEndIso: string },
  todayIso: string,
): string {
  if (!cycle.isOpen) return cycle.periodEndIso;
  return todayIso < cycle.periodEndIso ? todayIso : cycle.periodEndIso;
}

function toHubRow(row: {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  amountMinor: number;
  subs: HubCategoryRow['subs'];
}): HubCategoryRow {
  return { ...row, priorAmountMinor: null };
}

type SheetQuery =
  | { kind: 'all' }
  | { kind: 'paid' }
  | {
      kind: 'category';
      categoryId: string;
      title: string;
      titleIcon: string | null;
    }
  | {
      kind: 'sub';
      categoryId: string;
      subcategoryId: string;
      title: string;
      titleIcon: string | null;
    };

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
  const [sheetQuery, setSheetQuery] = useState<SheetQuery | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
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
    return partitionStatementLines(
      data.allLinesNewest as AccountLedgerLine[],
      {
        accountId,
        periodStartIso: cycle.periodStartIso,
        activityEndIso: statementActivityEndIso(cycle, todayIso),
        closeIso: cycle.periodEndIso,
        dueIso: cycle.dueDateIso,
        prevDueIso: prevDueIsoForCycle(
          data.status?.cycles ?? [],
          cycle.periodEndIso,
          cycle.isOpen,
        ),
        isOpen: cycle.isOpen,
      },
    );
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

  const toAnalysis = useCallback(
    (lines: AccountLedgerLine[]): AnalysisLine[] => {
      if (!data.ledger) return [];
      return lines.map((line) =>
        accountLedgerLineToAnalysisLine(line, data.ledger!.account),
      );
    },
    [data.ledger],
  );

  const sheetLines = useMemo((): AnalysisLine[] => {
    if (!sheetQuery) return [];
    if (sheetQuery.kind === 'all') {
      return toAnalysis([...partitioned.paid, ...partitioned.charges]);
    }
    if (sheetQuery.kind === 'paid') {
      return toAnalysis(partitioned.paid);
    }
    if (sheetQuery.kind === 'category') {
      return toAnalysis(
        statementChargesForCategory(partitioned.charges, sheetQuery.categoryId),
      );
    }
    return toAnalysis(
      statementChargesForSubcategory(
        partitioned.charges,
        sheetQuery.categoryId,
        sheetQuery.subcategoryId,
      ),
    );
  }, [sheetQuery, partitioned, toAnalysis]);

  const allLineGroups = useMemo((): AnalysisSheetLineGroup<AnalysisLine>[] => {
    return [
      {
        key: 'paid',
        title: 'Paid',
        transactions: toAnalysis(partitioned.paid),
        totalMinor: summarizeLedgerLines(partitioned.paid).netMinor,
      },
      {
        key: 'charges',
        title: 'Cycle charges',
        transactions: toAnalysis(partitioned.charges),
        totalMinor: summarizeLedgerLines(partitioned.charges).netMinor,
      },
    ];
  }, [partitioned, toAnalysis]);

  const sheetTitle = useMemo(() => {
    if (!sheetQuery) return '';
    if (sheetQuery.kind === 'all') return 'All transactions';
    if (sheetQuery.kind === 'paid') return 'Paid';
    return sheetQuery.title;
  }, [sheetQuery]);

  const sheetTitleIcon =
    sheetQuery?.kind === 'category' || sheetQuery?.kind === 'sub'
      ? sheetQuery.titleIcon
      : null;

  const periodSubtitle =
    cycle && data.dateDisplayFormat
      ? formatPeriodRangeLabel(
          cycle.periodStartIso,
          cycle.periodEndIso,
          data.dateDisplayFormat,
        )
      : '';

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

  const openSheet = useCallback((query: SheetQuery) => {
    setSheetQuery(query);
    setSheetOpen(true);
  }, []);

  const landing = cardStatementLandingPaint({
    loading: data.loading,
    error: data.error,
    hasLedger: data.ledger != null,
    hasStatus: data.status != null,
    notFound: data.notFound,
    hasCycle: cycle != null,
  });

  if (landing === 'loading') {
    return <AccountLedgerLoading />;
  }
  if (landing === 'error') {
    return (
      <AccountLedgerError
        message={data.error ?? 'Could not load statement.'}
        onRetry={data.reload}
      />
    );
  }
  if (landing === 'notFound') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="card-outline"
            title="Card not found"
            body="This card is not on this phone."
            actionLabel="Back to Cards"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }
  if (landing === 'cycleMissing' || !data.ledger) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="card-outline"
            title="Statement not found"
            body="This cycle is not on this phone."
            actionLabel="Back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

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
              openSheet({
                kind: 'category',
                categoryId: category.categoryId,
                title: category.categoryName,
                titleIcon: category.categoryIcon,
              })
            }
            onSubcategoryPress={(category, sub) =>
              openSheet({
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
            onPress={() => openSheet({ kind: 'paid' })}
          />
          <DashedFieldButton
            label="Show all transactions"
            onPress={() => openSheet({ kind: 'all' })}
            style={styles.showAll}
          />
        </View>
      </Screen>
      <AnalysisTransactionSheet
        visible={sheetOpen && sheetQuery != null}
        title={sheetTitle}
        titleIcon={sheetTitleIcon}
        compactHeader
        subtitle={periodSubtitle}
        currencySymbol={data.currencySymbol}
        amountDisplayFormat={data.amountDisplayFormat}
        dateDisplayFormat={data.dateDisplayFormat}
        accountFilterId={accountId ?? data.ledger.account.id}
        transactions={sheetLines}
        lineGroups={sheetQuery?.kind === 'all' ? allLineGroups : undefined}
        groupByDay
        onClose={() => setSheetOpen(false)}
        onReopen={() => setSheetOpen(true)}
        onPressTransaction={(transactionId) =>
          router.push(`/transactions/${transactionId}` as Href)
        }
      />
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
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
