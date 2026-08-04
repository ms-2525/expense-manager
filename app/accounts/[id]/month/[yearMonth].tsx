/**
 * Per-account month ledger — native stack push from months hub (same as Home → hub).
 */

import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { formatIsoForDisplay } from '@/domain/dates';
import { formatMoneyMinor } from '@/domain/money';
import {
  accountNoteHasContent,
  openAppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  AccountLedgerTxnListScreen,
} from '@/ui/accounts/AccountLedgerTxnListScreen';
import {
  formatYearMonthLabel,
} from '@/ui/accounts/accountLedgerChrome';
import { closingBalanceMinorForMonth } from '@/ui/accounts/monthClosingBalance';
import {
  monthLinesNewest,
  useAccountLedgerData,
} from '@/ui/accounts/useAccountLedgerData';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';

export default function AccountMonthLedgerScreen() {
  const router = useRouter();
  const { userId } = useDataMode();
  const { id, yearMonth: yearMonthParam } = useLocalSearchParams<{
    id: string;
    yearMonth: string;
  }>();
  const yearMonth = Array.isArray(yearMonthParam)
    ? yearMonthParam[0]
    : yearMonthParam;

  const data = useAccountLedgerData(id);
  const [hasNotes, setHasNotes] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!userId || !id) return;
      void (async () => {
        const db = await openAppDatabase();
        setHasNotes(await accountNoteHasContent(db, userId, id));
      })();
    }, [userId, id]),
  );

  const openNotes = useCallback(() => {
    if (!id) return;
    router.push(`/accounts/${id}/notes` as Href);
  }, [id, router]);

  const lines = useMemo(() => {
    if (!yearMonth) return [];
    return monthLinesNewest(data.allLinesNewest, yearMonth);
  }, [data.allLinesNewest, yearMonth]);

  const monthLastTxn = lines[0] ?? null;

  const lastTxnDateLabel = useMemo(() => {
    if (!monthLastTxn) return null;
    return formatIsoForDisplay(
      monthLastTxn.transactionDate,
      data.dateDisplayFormat,
      { withWeekday: false },
    );
  }, [monthLastTxn, data.dateDisplayFormat]);

  const headerBalance = useMemo(() => {
    if (!yearMonth) return null;
    const closingMinor = closingBalanceMinorForMonth(
      data.monthSummaries,
      yearMonth,
    );
    if (closingMinor == null) return null;
    return formatMoneyMinor(
      closingMinor,
      data.currencySymbol,
      data.amountDisplayFormat,
    );
  }, [
    yearMonth,
    data.monthSummaries,
    data.currencySymbol,
    data.amountDisplayFormat,
  ]);

  const pathSegments = useMemo((): StackPathSegment[] => {
    const accountSeg = data.ledger?.account
      ? accountPathSegment(data.ledger.account)
      : null;
    const monthLabel = yearMonth
      ? formatYearMonthLabel(yearMonth)
      : 'Month';
    return accountSeg
      ? [accountSeg, { label: monthLabel }]
      : [{ label: monthLabel }];
  }, [data.ledger?.account, yearMonth]);

  useStackPathTitle(pathSegments);

  return (
    <AccountLedgerTxnListScreen
      loading={data.loading}
      error={data.error}
      ledger={data.ledger}
      accountId={id}
      linesNewest={lines}
      dayTotalsAll={data.dayTotalsAll}
      dateDisplayFormat={data.dateDisplayFormat}
      amountDisplayFormat={data.amountDisplayFormat}
      currencySymbol={data.currencySymbol}
      headerBalance={headerBalance}
      lastTxnDateLabel={lastTxnDateLabel}
      lastTxnReconciled={monthLastTxn?.isReconciled === true}
      hasNotes={hasNotes}
      onNotesPress={openNotes}
    />
  );
}
