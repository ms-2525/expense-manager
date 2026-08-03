/**
 * Statement cycle screen data: one coordinated storage load for ledger + status.
 * Seeds from account-ledger memory paint when present; revalidates on focus.
 * Avoids dual full-history walks (useAccountLedgerData + useCardsDetail).
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { InteractionManager } from 'react-native';

import {
  buildCreditCardStatus,
  type CreditCardStatusResult,
} from '@/domain/creditCardStatus';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  formatIsoForDisplay,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
  type FormattedMoney,
} from '@/domain/money';
import {
  getPaintEpoch,
  loadCreditCardStatementContext,
  mapAccountToStatusInput,
  mapTxToStatusInput,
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
import { useDataMode } from '@/storage/mode/DataModeContext';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';

function reverseChronoLines(lines: AccountLedgerLine[]): AccountLedgerLine[] {
  return [...lines].reverse();
}

/** Derive status from a ledger paint so statement lines can soft-paint without a second walk. */
function statusFromLedgerPaint(
  paint: AccountLedgerPaintCache,
  todayIso: string,
): CreditCardStatusResult | null {
  if (!paint.ledger.account.isCreditCard) return null;
  return buildCreditCardStatus(
    mapAccountToStatusInput(paint.ledger.account),
    paint.ledger.lines.map(mapTxToStatusInput),
    todayIso,
  );
}

export type CardStatementData = {
  ledger: AccountLedger | null;
  status: CreditCardStatusResult | null;
  allLinesNewest: AccountLedgerLine[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  headerBalance: FormattedMoney | null;
  lastTxnDateLabel: string | null;
  todayIso: string;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  reload: () => void;
};

export function useCardStatementData(
  accountId: string | undefined,
): CardStatementData {
  const { userId } = useDataMode();

  const cachedOnMount =
    userId && accountId
      ? readAccountLedgerMemoryCache(userId, accountId)
      : null;
  const seedToday = todayIsoLocal();
  const statusOnMount = cachedOnMount
    ? statusFromLedgerPaint(cachedOnMount, seedToday)
    : null;

  const [ledger, setLedger] = useState<AccountLedger | null>(
    () => cachedOnMount?.ledger ?? null,
  );
  const [status, setStatus] = useState<CreditCardStatusResult | null>(
    () => statusOnMount,
  );
  const [currencySymbol, setCurrencySymbol] = useState(
    cachedOnMount?.currencySymbol ?? '₹',
  );
  const [dateDisplayFormat, setDateDisplayFormat] = useState<DateDisplayFormat>(
    cachedOnMount?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(
      cachedOnMount?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
    );
  const [todayIso, setTodayIso] = useState(
    statusOnMount ? seedToday : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const {
    loading,
    setLoading,
    beginSoftLoad,
    markSoftPainted,
    clearSoftPainted,
  } = useSoftRefreshLoading(cachedOnMount == null || statusOnMount == null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    if (!accountId) {
      setLoading(false);
      setNotFound(true);
      setLedger(null);
      setStatus(null);
      return;
    }

    beginSoftLoad(accountId);
    setError(null);
    const maxAttempts = 3;
    try {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const epoch = getPaintEpoch();
        const outcome = await withPaintLoadTiming(
          `card-statement:${accountId}`,
          async () => {
            const db = await openAppDatabase();
            // One coordinated walk: ledger presentation + status from same txs.
            const result = await loadCreditCardStatementContext(
              db,
              userId,
              accountId,
            );

            await new Promise<void>((resolve) => {
              InteractionManager.runAfterInteractions(() => resolve());
            });

            if (getPaintEpoch() !== epoch) return 'retry' as const;

            if (!result) {
              setLedger(null);
              setStatus(null);
              setNotFound(true);
              clearSoftPainted();
              return 'done' as const;
            }

            const priorPresentation = readAccountLedgerPresentationCache(userId);
            const presentation = {
              currencySymbol: result.currencySymbol,
              dateDisplayFormat: result.dateDisplayFormat,
              amountDisplayFormat: result.amountDisplayFormat,
              fyStartMonth:
                priorPresentation?.fyStartMonth ?? DEFAULT_FY_START_MONTH,
            };

            const wrote = writeAccountLedgerMemoryCache(
              userId,
              accountId,
              {
                ledger: result.ledger,
                ...presentation,
              },
              epoch,
            );
            if (!wrote) return 'retry' as const;

            writeAccountLedgerPresentationCache(userId, presentation);

            setLedger(result.ledger);
            setStatus(result.status);
            setCurrencySymbol(result.currencySymbol);
            setDateDisplayFormat(result.dateDisplayFormat);
            setAmountDisplayFormat(result.amountDisplayFormat);
            setTodayIso(result.todayIso);
            setNotFound(false);
            setError(null);
            markSoftPainted(accountId);
            return 'done' as const;
          },
        );
        if (outcome === 'done') break;
      }
      setLoading(false);
    } catch (e) {
      setLoading(false);
      setError(
        e instanceof Error ? e.message : 'Could not load statement.',
      );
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

  const allLinesNewest = useMemo(
    () => reverseChronoLines(ledger?.lines ?? []),
    [ledger?.lines],
  );

  const headerBalance = useMemo(() => {
    if (!ledger) return null;
    return formatMoneyMinor(
      ledger.currentBalanceMinor,
      currencySymbol,
      amountDisplayFormat,
    );
  }, [ledger, currencySymbol, amountDisplayFormat]);

  const lastTxnDateLabel = useMemo(() => {
    if (allLinesNewest.length === 0) return null;
    return formatIsoForDisplay(
      allLinesNewest[0]!.transactionDate,
      dateDisplayFormat,
      { withWeekday: false },
    );
  }, [allLinesNewest, dateDisplayFormat]);

  return {
    ledger,
    status,
    allLinesNewest,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    headerBalance,
    lastTxnDateLabel,
    todayIso,
    loading,
    error,
    notFound,
    reload: () => {
      void load();
    },
  };
}
