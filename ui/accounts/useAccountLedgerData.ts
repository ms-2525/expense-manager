/**
 * Shared load + derived lists for account months hub, month ledger, and recent.
 *
 * Instant paint: seed from in-memory ledger cache when present (Settings-style),
 * then soft-revalidate on focus. Spinner only when there is no trusted paint yet.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { InteractionManager } from 'react-native';
import { useFocusEffect } from 'expo-router';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  totalsByIsoDate,
  totalsByYearMonth,
  yearMonthFromIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  getAccountLedger,
  invalidateAccountLedgerMemoryCache,
  openAppDatabase,
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
  type AccountLedger,
  type AccountLedgerLine,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';

function reverseChronoLines(lines: AccountLedgerLine[]): AccountLedgerLine[] {
  return [...lines].reverse();
}

function readCachedLedger(
  userId: string | null | undefined,
  accountId: string | undefined,
): AccountLedger | null {
  if (!userId || !accountId) return null;
  return readAccountLedgerMemoryCache(userId, accountId);
}

export function useAccountLedgerData(accountId: string | undefined) {
  const { userId } = useDataMode();

  const cachedOnMount = readCachedLedger(userId, accountId);

  const [ledger, setLedger] = useState<AccountLedger | null>(
    () => cachedOnMount,
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [fyStartMonth, setFyStartMonth] = useState(DEFAULT_FY_START_MONTH);
  const {
    loading,
    setLoading,
    beginSoftLoad,
    markSoftPainted,
    clearSoftPainted,
  } = useSoftRefreshLoading(cachedOnMount == null);
  const [error, setError] = useState<string | null>(null);

  // Account switch / user ready: seed from cache or clear for cold load.
  useEffect(() => {
    if (!userId || !accountId) {
      setLedger(null);
      clearSoftPainted();
      return;
    }
    const cached = readAccountLedgerMemoryCache(userId, accountId);
    if (cached) {
      setLedger(cached);
      markSoftPainted(accountId);
      setLoading(false);
    } else {
      setLedger(null);
      clearSoftPainted();
    }
  }, [userId, accountId, markSoftPainted, clearSoftPainted, setLoading]);

  const load = useCallback(async () => {
    if (!userId || !accountId) {
      setError('Missing account or profile.');
      setLoading(false);
      return;
    }
    beginSoftLoad(accountId);
    setError(null);
    try {
      const db = await openAppDatabase();
      const [result, profile] = await Promise.all([
        getAccountLedger(db, userId, accountId),
        getUserProfile(db, userId),
      ]);

      // Prefer applying after transitions (same idea as Settings snapshot).
      await new Promise<void>((resolve) => {
        InteractionManager.runAfterInteractions(() => resolve());
      });

      if (!result) {
        setError('Account not found.');
        setLedger(null);
        clearSoftPainted();
        invalidateAccountLedgerMemoryCache(userId, [accountId]);
      } else {
        writeAccountLedgerMemoryCache(userId, accountId, result);
        setLedger(result);
        markSoftPainted(accountId);
        if (profile) {
          setCurrencySymbol(profile.currencySymbol);
          setDateDisplayFormat(profile.dateDisplayFormat);
          setAmountDisplayFormat(profile.amountDisplayFormat);
          setFyStartMonth(profile.fyStartMonth ?? DEFAULT_FY_START_MONTH);
        }
      }
    } catch (e) {
      // Keep last painted ledger if any — blanking mid-refresh is worse.
      setError(e instanceof Error ? e.message : 'Could not load ledger.');
    } finally {
      setLoading(false);
    }
  }, [
    userId,
    accountId,
    beginSoftLoad,
    markSoftPainted,
    clearSoftPainted,
    setLoading,
  ]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const allLinesChrono = ledger?.lines ?? [];
  const allLinesNewest = useMemo(
    () => reverseChronoLines(allLinesChrono),
    [allLinesChrono],
  );

  const dayTotalsAll = useMemo(
    () =>
      totalsByIsoDate(
        allLinesChrono.map((l) => ({
          transactionDate: l.transactionDate,
          type: l.type,
          deltaMinor: l.deltaMinor,
        })),
      ),
    [allLinesChrono],
  );

  const monthSummaries = useMemo(() => {
    const byMonth = totalsByYearMonth(
      allLinesChrono.map((l) => ({
        transactionDate: l.transactionDate,
        type: l.type,
        deltaMinor: l.deltaMinor,
      })),
    );
    const closingByMonth = new Map<string, number>();
    for (const l of allLinesChrono) {
      closingByMonth.set(
        yearMonthFromIsoDate(l.transactionDate),
        l.balanceAfterMinor,
      );
    }
    return [...byMonth.entries()]
      .map(([yearMonth, totals]) => ({
        yearMonth,
        totals,
        closingBalanceMinor: closingByMonth.get(yearMonth) ?? 0,
      }))
      .sort((a, b) => (a.yearMonth < b.yearMonth ? 1 : -1));
  }, [allLinesChrono]);

  const headerBalance = useMemo(() => {
    if (!ledger) return null;
    return formatMoneyMinor(
      ledger.currentBalanceMinor,
      currencySymbol,
      amountDisplayFormat,
    );
  }, [ledger, currencySymbol, amountDisplayFormat]);

  const lastTxnDateIso = useMemo(() => {
    if (allLinesNewest.length === 0) return null;
    return allLinesNewest[0]!.transactionDate;
  }, [allLinesNewest]);

  const lastTxnDateLabel = useMemo(() => {
    if (!lastTxnDateIso) return null;
    return formatIsoForDisplay(lastTxnDateIso, dateDisplayFormat, {
      withWeekday: false,
    });
  }, [lastTxnDateIso, dateDisplayFormat]);

  return {
    ledger,
    loading,
    error,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    fyStartMonth,
    allLinesChrono,
    allLinesNewest,
    dayTotalsAll,
    monthSummaries,
    headerBalance,
    lastTxnDateLabel,
  };
}

export function monthLinesNewest(
  allLinesNewest: AccountLedgerLine[],
  yearMonth: string,
): AccountLedgerLine[] {
  return allLinesNewest.filter(
    (l) => yearMonthFromIsoDate(l.transactionDate) === yearMonth,
  );
}
