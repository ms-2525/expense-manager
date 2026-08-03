/**
 * Cards tab data seam: load storage → domain status → present to UI.
 * No FIFO/CF math here — all numbers/status come from buildCreditCardStatus.
 *
 * Hub soft-paints from session memory cache (shared invalidation on write).
 * Statement detail can use loadCreditCardStatementContext for one txn walk.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import type { CreditCardStatusResult } from '@/domain/creditCardStatus';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  getPaintEpoch,
  loadCreditCardStatusForAccount,
  loadCreditCardStatusList,
  openAppDatabase,
  readCardsHubPaintCache,
  withPaintLoadTiming,
  writeCardsHubPaintCache,
  type CardsHubPaintCache,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';

export type CardsHubData = {
  active: CreditCardStatusResult[];
  archived: CreditCardStatusResult[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  todayIso: string;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

const emptyHub = (): Omit<CardsHubData, 'reload'> => ({
  active: [],
  archived: [],
  currencySymbol: '₹',
  dateDisplayFormat: DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
  todayIso: '',
  loading: true,
  error: null,
});

function hubFromPaint(paint: CardsHubPaintCache): Omit<CardsHubData, 'reload'> {
  return {
    active: paint.active,
    archived: paint.archived,
    currencySymbol: paint.currencySymbol,
    dateDisplayFormat: paint.dateDisplayFormat,
    amountDisplayFormat: paint.amountDisplayFormat,
    todayIso: paint.todayIso,
    loading: false,
    error: null,
  };
}

/**
 * Hub list of credit-card status snapshots (active + archived).
 * Soft-paint from session cache on re-open; always revalidate on focus.
 */
export function useCardsHub(): CardsHubData {
  const { userId } = useDataMode();
  const [state, setState] = useState(() => {
    if (!userId) return emptyHub();
    const paint = readCardsHubPaintCache(userId);
    return paint ? hubFromPaint(paint) : emptyHub();
  });

  const load = useCallback(async () => {
    if (!userId) {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Profile not ready.',
      }));
      return;
    }
    setState((s) => {
      if (s.active.length > 0 || s.archived.length > 0) {
        return { ...s, loading: false };
      }
      const paint = readCardsHubPaintCache(userId);
      if (paint) return hubFromPaint(paint);
      return { ...s, loading: true, error: null };
    });
    const maxAttempts = 3;
    try {
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const epoch = getPaintEpoch();
        const applied = await withPaintLoadTiming('cards-hub', async () => {
          const db = await openAppDatabase();
          const result = await loadCreditCardStatusList(db, userId);
          if (getPaintEpoch() !== epoch) return false;
          const active = result.cards.filter((c) => !c.hub.archived);
          const archived = result.cards.filter((c) => c.hub.archived);
          const next = {
            active,
            archived,
            currencySymbol: result.currencySymbol,
            dateDisplayFormat: result.dateDisplayFormat,
            amountDisplayFormat: result.amountDisplayFormat,
            todayIso: result.todayIso,
            loading: false,
            error: null,
          };
          const wrote = writeCardsHubPaintCache(
            userId,
            {
              active: next.active,
              archived: next.archived,
              currencySymbol: next.currencySymbol,
              dateDisplayFormat: next.dateDisplayFormat,
              amountDisplayFormat: next.amountDisplayFormat,
              todayIso: next.todayIso,
            },
            epoch,
          );
          if (!wrote) return false;
          setState(next);
          return true;
        });
        if (applied) return;
      }
    } catch (e) {
      setState((s) => ({
        ...s,
        loading: false,
        error:
          e instanceof Error ? e.message : 'Could not load credit cards.',
      }));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return useMemo(
    () => ({
      ...state,
      reload: () => {
        void load();
      },
    }),
    [state, load],
  );
}

export type CardsDetailData = {
  status: CreditCardStatusResult | null;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  todayIso: string;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  reload: () => void;
};

/**
 * Detail cycles for one credit-card account id.
 */
export function useCardsDetail(accountId: string | undefined): CardsDetailData {
  const { userId } = useDataMode();
  const paintedKeyRef = useRef<string | null>(null);
  const [status, setStatus] = useState<CreditCardStatusResult | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] = useState<DateDisplayFormat>(
    DEFAULT_DATE_DISPLAY_FORMAT,
  );
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [todayIso, setTodayIso] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    if (!accountId) {
      setLoading(false);
      setNotFound(true);
      setStatus(null);
      return;
    }
    const resourceKey = `${userId}:${accountId}`;
    if (paintedKeyRef.current !== resourceKey) {
      setLoading(true);
    }
    setError(null);
    try {
      const db = await openAppDatabase();
      const result = await loadCreditCardStatusForAccount(
        db,
        userId,
        accountId,
      );
      if (!result) {
        setStatus(null);
        setNotFound(true);
        setLoading(false);
        paintedKeyRef.current = null;
        return;
      }
      setStatus(result.status);
      setCurrencySymbol(result.currencySymbol);
      setDateDisplayFormat(result.dateDisplayFormat);
      setAmountDisplayFormat(result.amountDisplayFormat);
      setTodayIso(result.todayIso);
      setNotFound(false);
      setLoading(false);
      setError(null);
      paintedKeyRef.current = resourceKey;
    } catch (e) {
      setLoading(false);
      setError(
        e instanceof Error ? e.message : 'Could not load card statements.',
      );
    }
  }, [userId, accountId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return {
    status,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    todayIso,
    loading,
    error,
    notFound,
    reload: () => {
      void load();
    },
  };
}
