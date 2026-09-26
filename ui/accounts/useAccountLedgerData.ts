/**
 * Shared load + derived lists for account months hub, month ledger, and recent.
 *
 * Instant paint: seed from in-memory ledger + presentation cache when present
 * (Settings-style), then soft-revalidate on focus. Spinner only when there is
 * no trusted paint yet. Presentation (date/amount format, currency) is always
 * seeded with ledger so formats do not flash defaults → settings.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { InteractionManager } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { showsReconciledTick } from '@/domain/bankCheck';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  formatLastTxnIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatSignedMoneyMinor,
  totalsByIsoDate,
  totalsByYearMonth,
  yearMonthFromIsoDate,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  getAccountLedger,
  getPaintEpoch,
  invalidateAccountLedgerMemoryCache,
  openAppDatabase,
  readAccountLedgerMemoryCache,
  readAccountLedgerPresentationCache,
  withPaintLoadTiming,
  writeAccountLedgerMemoryCache,
  writeAccountLedgerPresentationCache,
  type AccountLedger,
  type AccountLedgerLine,
  type AccountLedgerPaintCache,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';

function reverseChronoLines(lines: AccountLedgerLine[]): AccountLedgerLine[] {
  return [...lines].reverse();
}

type Presentation = {
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  fyStartMonth: number;
};

const DEFAULT_PRESENTATION: Presentation = {
  currencySymbol: '₹',
  dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
  fyStartMonth: DEFAULT_FY_START_MONTH,
};

function presentationFromPaint(
  paint: AccountLedgerPaintCache | null,
  userId: string | null | undefined,
): Presentation {
  if (paint) {
    return {
      currencySymbol: paint.currencySymbol,
      dateDisplayFormat: paint.dateDisplayFormat,
      amountDisplayFormat: paint.amountDisplayFormat,
      fyStartMonth: paint.fyStartMonth,
    };
  }
  if (userId) {
    const p = readAccountLedgerPresentationCache(userId);
    if (p) return p;
  }
  return DEFAULT_PRESENTATION;
}

function readCachedPaint(
  userId: string | null | undefined,
  accountId: string | undefined,
): AccountLedgerPaintCache | null {
  if (!userId || !accountId) return null;
  return readAccountLedgerMemoryCache(userId, accountId);
}

function applyPresentation(
  p: Presentation,
  setCurrencySymbol: (v: string) => void,
  setDateDisplayFormat: (v: DateDisplayFormat) => void,
  setAmountDisplayFormat: (v: AmountDisplayFormat) => void,
  setFyStartMonth: (v: number) => void,
) {
  setCurrencySymbol(p.currencySymbol);
  setDateDisplayFormat(p.dateDisplayFormat);
  setAmountDisplayFormat(p.amountDisplayFormat);
  setFyStartMonth(p.fyStartMonth);
}

export function useAccountLedgerData(accountId: string | undefined) {
  const { userId } = useDataMode();

  const cachedOnMount = readCachedPaint(userId, accountId);
  const presentationOnMount = presentationFromPaint(cachedOnMount, userId);

  const [ledger, setLedger] = useState<AccountLedger | null>(
    () => cachedOnMount?.ledger ?? null,
  );
  const [currencySymbol, setCurrencySymbol] = useState(
    presentationOnMount.currencySymbol,
  );
  const [dateDisplayFormat, setDateDisplayFormat] = useState(
    presentationOnMount.dateDisplayFormat,
  );
  const [amountDisplayFormat, setAmountDisplayFormat] = useState(
    presentationOnMount.amountDisplayFormat,
  );
  const [fyStartMonth, setFyStartMonth] = useState(
    presentationOnMount.fyStartMonth,
  );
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
      setLedger(cached.ledger);
      applyPresentation(
        presentationFromPaint(cached, userId),
        setCurrencySymbol,
        setDateDisplayFormat,
        setAmountDisplayFormat,
        setFyStartMonth,
      );
      markSoftPainted(accountId);
      setLoading(false);
    } else {
      setLedger(null);
      // Keep last presentation if we know the user — avoids format flash on cold ledger.
      applyPresentation(
        presentationFromPaint(null, userId),
        setCurrencySymbol,
        setDateDisplayFormat,
        setAmountDisplayFormat,
        setFyStartMonth,
      );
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
    const maxAttempts = 3;
    try {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const epoch = getPaintEpoch();
        const outcome = await withPaintLoadTiming(
          `account-ledger:${accountId}`,
          async () => {
            const db = await openAppDatabase();
            const [result, profile] = await Promise.all([
              getAccountLedger(db, userId, accountId),
              getUserProfile(db, userId),
            ]);

            // Prefer applying after transitions (same idea as Settings snapshot).
            await new Promise<void>((resolve) => {
              InteractionManager.runAfterInteractions(() => resolve());
            });

            if (getPaintEpoch() !== epoch) return 'retry' as const;

            if (!result) {
              setError('Account not found.');
              setLedger(null);
              clearSoftPainted();
              invalidateAccountLedgerMemoryCache(userId, [accountId]);
              return 'done' as const;
            }

            const presentation: Presentation = profile
              ? {
                  currencySymbol: profile.currencySymbol,
                  dateDisplayFormat: profile.dateDisplayFormat,
                  amountDisplayFormat: profile.amountDisplayFormat,
                  fyStartMonth: profile.fyStartMonth ?? DEFAULT_FY_START_MONTH,
                }
              : presentationFromPaint(
                  readAccountLedgerMemoryCache(userId, accountId),
                  userId,
                );

            const wrote = writeAccountLedgerMemoryCache(
              userId,
              accountId,
              {
                ledger: result,
                ...presentation,
              },
              epoch,
            );
            if (!wrote) return 'retry' as const;

            writeAccountLedgerPresentationCache(userId, presentation);

            setLedger(result);
            applyPresentation(
              presentation,
              setCurrencySymbol,
              setDateDisplayFormat,
              setAmountDisplayFormat,
              setFyStartMonth,
            );
            markSoftPainted(accountId);
            return 'done' as const;
          },
        );
        if (outcome === 'done') break;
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
          categoryIsInvestment: l.categoryIsInvestment,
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
        categoryIsInvestment: l.categoryIsInvestment,
      })),
    );
    const closingByMonth = new Map<string, number>();
    for (const l of allLinesChrono) {
      closingByMonth.set(
        yearMonthFromIsoDate(l.transactionDate),
        l.balanceAfterMinor,
      );
    }
    // Newest-first: first sighting per month is that month’s last txn.
    // Visible tick = the owner’s tick or a matching saved bank day.
    const lastReconciledByMonth = new Map<string, boolean>();
    for (const l of allLinesNewest) {
      const ym = yearMonthFromIsoDate(l.transactionDate);
      if (!lastReconciledByMonth.has(ym)) {
        lastReconciledByMonth.set(
          ym,
          showsReconciledTick(l.isReconciled, l.bankCheckTick),
        );
      }
    }
    return [...byMonth.entries()]
      .map(([yearMonth, totals]) => ({
        yearMonth,
        totals,
        closingBalanceMinor: closingByMonth.get(yearMonth) ?? 0,
        lastTxnReconciled: lastReconciledByMonth.get(yearMonth) ?? false,
      }))
      .sort((a, b) => (a.yearMonth < b.yearMonth ? 1 : -1));
  }, [allLinesChrono, allLinesNewest]);

  const headerBalance = useMemo(() => {
    if (!ledger) return null;
    return formatSignedMoneyMinor(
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
    return formatLastTxnIsoForDisplay(lastTxnDateIso, dateDisplayFormat);
  }, [lastTxnDateIso, dateDisplayFormat]);

  const lastTxnReconciled = useMemo(() => {
    if (allLinesNewest.length === 0) return false;
    const newest = allLinesNewest[0]!;
    return showsReconciledTick(newest.isReconciled, newest.bankCheckTick);
  }, [allLinesNewest]);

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
    lastTxnReconciled,
    reload: () => {
      void load();
    },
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
