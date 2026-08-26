import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import { trackerStatementPair, type BillTracker, type BillTrackerCycle } from '../domain';
import {
  ensureLastClosedCycle,
  getBillTracker,
  listBillTrackerCycles,
} from '../storage/store';
import { openAppDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';

export function useBillTrackerDetail(trackerId: string | undefined): {
  tracker: BillTracker | null;
  cycles: BillTrackerCycle[];
  current: { startIso: string; closeIso: string; dueIso: string } | null;
  todayIso: string;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  reload: () => void;
} {
  const { userId } = useDataMode();
  const [tracker, setTracker] = useState<BillTracker | null>(null);
  const [cycles, setCycles] = useState<BillTrackerCycle[]>([]);
  const [current, setCurrent] = useState<{
    startIso: string;
    closeIso: string;
    dueIso: string;
  } | null>(null);
  const [todayIso, setTodayIso] = useState('');
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    if (!userId || !trackerId) {
      setLoading(false);
      setNotFound(!trackerId);
      setError(trackerId ? 'Profile not ready.' : null);
      return;
    }
    setError(null);
    try {
      const db = await openAppDatabase();
      const [row, profile] = await Promise.all([
        getBillTracker(db, userId, trackerId),
        getUserProfile(db, userId),
      ]);
      if (!row) {
        setNotFound(true);
        setTracker(null);
        return;
      }
      setNotFound(false);
      setTracker(row);
      const today = todayIsoLocal();
      setTodayIso(today);
      await ensureLastClosedCycle(db, userId, row, today);
      const stored = await listBillTrackerCycles(db, userId, trackerId);
      setCycles(stored);
      const pair = trackerStatementPair(
        today,
        row.billingCycleDay,
        row.paymentGraceDays,
      );
      setCurrent({
        startIso: pair.current.startIso,
        closeIso: pair.current.closeIso,
        dueIso: pair.current.dueIso,
      });
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setDateDisplayFormat(profile.dateDisplayFormat);
        setAmountDisplayFormat(profile.amountDisplayFormat);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load tracker.');
    } finally {
      setLoading(false);
    }
  }, [userId, trackerId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return {
    tracker,
    cycles,
    current,
    todayIso,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    loading,
    error,
    notFound,
    reload: () => void load(),
  };
}
