/**
 * Cards tab data seam: load storage → domain status → present to UI.
 * No FIFO/CF math here — all numbers/status come from buildCreditCardStatus.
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
  loadCreditCardStatusForAccount,
  loadCreditCardStatusList,
  openAppDatabase,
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

/**
 * Hub list of credit-card status snapshots (active + archived).
 * Soft-refresh on tab focus; errors surface for retry.
 */
export function useCardsHub(): CardsHubData {
  const { userId } = useDataMode();
  const [state, setState] = useState(emptyHub);

  const load = useCallback(async () => {
    if (!userId) {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Profile not ready.',
      }));
      return;
    }
    setState((s) => ({
      ...s,
      loading: s.active.length === 0 && s.archived.length === 0,
      error: s.active.length || s.archived.length ? s.error : null,
    }));
    try {
      const db = await openAppDatabase();
      const result = await loadCreditCardStatusList(db, userId);
      const active = result.cards.filter((c) => !c.hub.archived);
      const archived = result.cards.filter((c) => c.hub.archived);
      setState({
        active,
        archived,
        currencySymbol: result.currencySymbol,
        dateDisplayFormat: result.dateDisplayFormat,
        amountDisplayFormat: result.amountDisplayFormat,
        todayIso: result.todayIso,
        loading: false,
        error: null,
      });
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
