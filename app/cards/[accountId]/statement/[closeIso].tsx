/**
 * Statement cycle ledger — Cycle charges + Paid groups (same windows as engine).
 */

import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import {
  partitionStatementLines,
  prevDueIsoForCycle,
} from '@/domain/creditCardStatus';
import { todayIsoLocal } from '@/domain/dates';
import { totalsByIsoDate } from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';
import {
  AccountLedgerTxnListScreen,
  type LedgerLineGroup,
} from '@/ui/accounts/AccountLedgerTxnListScreen';
import { useAccountLedgerData } from '@/ui/accounts/useAccountLedgerData';
import { formatPeriodRangeLabel } from '@/ui/cards/cardsCopy';
import { useCardsDetail } from '@/ui/cards/useCreditCardStatus';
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

  const ledgerData = useAccountLedgerData(accountIdStr);
  const cardsData = useCardsDetail(accountIdStr);
  const todayIso = cardsData.todayIso || todayIsoLocal();

  const cycle = useMemo(() => {
    if (!cardsData.status || !closeIso) return null;
    return (
      cardsData.status.cycles.find((c) => c.periodEndIso === closeIso) ?? null
    );
  }, [cardsData.status, closeIso]);

  const lineGroups = useMemo((): LedgerLineGroup[] => {
    if (!cycle || !accountIdStr) return [];

    const activityEndIso = cycle.isOpen
      ? todayIso < cycle.periodEndIso
        ? todayIso
        : cycle.periodEndIso
      : cycle.periodEndIso;

    const { charges, paid } = partitionStatementLines(
      ledgerData.allLinesNewest as AccountLedgerLine[],
      {
        accountId: accountIdStr,
        periodStartIso: cycle.periodStartIso,
        activityEndIso,
        closeIso: cycle.periodEndIso,
        dueIso: cycle.dueDateIso,
        prevDueIso: prevDueIsoForCycle(
          cardsData.status?.cycles ?? [],
          cycle.periodEndIso,
          cycle.isOpen,
        ),
        isOpen: cycle.isOpen,
      },
    );

    // Newest → oldest overall: Paid (after statement) first, then Cycle charges.
    return [
      { key: 'paid', title: 'Paid', lines: paid },
      { key: 'charges', title: 'Cycle charges', lines: charges },
    ];
  }, [
    cycle,
    accountIdStr,
    todayIso,
    ledgerData.allLinesNewest,
    cardsData.status?.cycles,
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
    const accountSeg = ledgerData.ledger?.account
      ? accountPathSegment(ledgerData.ledger.account)
      : null;
    const periodLabel =
      cycle && ledgerData.dateDisplayFormat
        ? formatPeriodRangeLabel(
            cycle.periodStartIso,
            cycle.periodEndIso,
            ledgerData.dateDisplayFormat,
          )
        : 'Statement';
    return accountSeg
      ? [accountSeg, { label: periodLabel }]
      : [{ label: periodLabel }];
  }, [ledgerData.ledger?.account, ledgerData.dateDisplayFormat, cycle]);

  useStackPathTitle(pathSegments);

  return (
    <AccountLedgerTxnListScreen
      loading={ledgerData.loading || cardsData.loading}
      error={ledgerData.error ?? cardsData.error}
      ledger={ledgerData.ledger}
      accountId={accountIdStr}
      linesNewest={linesNewest}
      dayTotalsAll={dayTotalsAll}
      dateDisplayFormat={ledgerData.dateDisplayFormat}
      amountDisplayFormat={ledgerData.amountDisplayFormat}
      currencySymbol={ledgerData.currencySymbol}
      headerBalance={ledgerData.headerBalance}
      lastTxnDateLabel={ledgerData.lastTxnDateLabel}
      allowAddTransaction={false}
      showListHeader={false}
      waitForLoad
      lineGroups={lineGroups}
      emptyTitle="No transactions in this statement"
      emptyBody="Cycle charges and payments for this statement will show here."
    />
  );
}
