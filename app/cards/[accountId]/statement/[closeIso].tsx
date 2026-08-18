/**
 * Statement cycle ledger — Cycle charges + Paid groups (same windows as engine).
 * One coordinated data load (ledger + status) — no dual full-history walks.
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import {
  partitionStatementLines,
  prevDueIsoForCycle,
} from '@/domain/creditCardStatus';
import { todayIsoLocal } from '@/domain/dates';
import { summarizeLedgerLines, totalsByIsoDate } from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';
import {
  AccountLedgerTxnListScreen,
  type LedgerLineGroup,
} from '@/ui/accounts/AccountLedgerTxnListScreen';
import { formatPeriodRangeLabel } from '@/ui/cards/cardsCopy';
import { useCardStatementData } from '@/ui/cards/useCardStatementData';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';

function paramStr(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

export default function CardStatementLinesScreen() {
  const params = useLocalSearchParams<{
    accountId: string;
    closeIso: string;
  }>();
  const closeIso = paramStr(params.closeIso);
  const accountIdStr = paramStr(params.accountId);

  const data = useCardStatementData(accountIdStr);
  const todayIso = data.todayIso || todayIsoLocal();

  const cycle = useMemo(() => {
    if (!data.status || !closeIso) return null;
    return (
      data.status.cycles.find((c) => c.periodEndIso === closeIso) ?? null
    );
  }, [data.status, closeIso]);

  const lineGroups = useMemo((): LedgerLineGroup[] => {
    if (!cycle || !accountIdStr) return [];

    const activityEndIso = cycle.isOpen
      ? todayIso < cycle.periodEndIso
        ? todayIso
        : cycle.periodEndIso
      : cycle.periodEndIso;

    const { charges, paid } = partitionStatementLines(
      data.allLinesNewest as AccountLedgerLine[],
      {
        accountId: accountIdStr,
        periodStartIso: cycle.periodStartIso,
        activityEndIso,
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

    // Newest → oldest overall: Paid (after statement) first, then Cycle charges.
    return [
      {
        key: 'paid',
        title: 'Paid',
        lines: paid,
        totalMinor: summarizeLedgerLines(paid).netMinor,
      },
      {
        key: 'charges',
        title: 'Cycle charges',
        lines: charges,
        totalMinor: summarizeLedgerLines(charges).netMinor,
      },
    ];
  }, [
    cycle,
    accountIdStr,
    todayIso,
    data.allLinesNewest,
    data.status?.cycles,
  ]);

  const linesNewest = useMemo(
    () => lineGroups.flatMap((g) => g.lines),
    [lineGroups],
  );

  const dayTotalsAll = useMemo(
    () =>
      totalsByIsoDate(
        linesNewest.map((l) => ({
          transactionDate: l.transactionDate,
          type: l.type,
          deltaMinor: l.deltaMinor,
        })),
      ),
    [linesNewest],
  );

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

  return (
    <AccountLedgerTxnListScreen
      loading={data.loading}
      error={data.error}
      ledger={data.ledger}
      accountId={accountIdStr}
      linesNewest={linesNewest}
      dayTotalsAll={dayTotalsAll}
      dateDisplayFormat={data.dateDisplayFormat}
      amountDisplayFormat={data.amountDisplayFormat}
      currencySymbol={data.currencySymbol}
      headerBalance={data.headerBalance}
      lastTxnDateLabel={data.lastTxnDateLabel}
      allowAddTransaction={false}
      showListHeader={false}
      waitForLoad
      lineGroups={lineGroups}
      emptyTitle="No transactions in this statement"
      emptyBody="Cycle charges and payments for this statement will show here."
      onRetry={data.reload}
    />
  );
}
