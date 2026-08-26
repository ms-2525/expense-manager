/**
 * One closed cycle + display prefs. Cycle screen must not also load the
 * full tracker detail list. Writes stay here so the route stays thin.
 */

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
import { openAppDatabase } from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';

import type { BillTrackerCycle } from '../domain';
import {
  addCyclePayment,
  deleteCyclePayment,
  ensureLastClosedCycle,
  getBillTracker,
  getBillTrackerCycleByClose,
  setCyclePaidTick,
  setCycleStatementAmount,
  updateCyclePayment,
} from '../storage/store';

export function useBillTrackerCycle(
  trackerId: string | undefined,
  closeIso: string | undefined,
): {
  cycle: BillTrackerCycle | null;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  loading: boolean;
  error: string | null;
  notFound: boolean;
  reload: () => void;
  saveStatementAmount: (amountMinor: number | null) => Promise<void>;
  setPaidTick: (ticked: boolean) => Promise<void>;
  savePayment: (input: {
    id: string | null;
    amountMinor: number;
    paidOnIso: string;
  }) => Promise<void>;
  removePayment: (paymentId: string) => Promise<void>;
} {
  const { userId } = useDataMode();
  const [cycle, setCycle] = useState<BillTrackerCycle | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    if (!userId || !trackerId || !closeIso) {
      setLoading(false);
      setNotFound(!trackerId || !closeIso);
      setError(userId ? null : 'Profile not ready.');
      return;
    }
    setError(null);
    try {
      const db = await openAppDatabase();
      const [tracker, profile] = await Promise.all([
        getBillTracker(db, userId, trackerId),
        getUserProfile(db, userId),
      ]);
      if (!tracker) {
        setNotFound(true);
        setCycle(null);
        return;
      }
      setNotFound(false);
      await ensureLastClosedCycle(db, userId, tracker, todayIsoLocal());
      const row = await getBillTrackerCycleByClose(
        db,
        userId,
        trackerId,
        closeIso,
      );
      setCycle(row);
      if (!row) setNotFound(true);
      if (profile) {
        setCurrencySymbol(profile.currencySymbol);
        setDateDisplayFormat(profile.dateDisplayFormat);
        setAmountDisplayFormat(profile.amountDisplayFormat);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load statement.');
    } finally {
      setLoading(false);
    }
  }, [userId, trackerId, closeIso]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const saveStatementAmount = useCallback(
    async (amountMinor: number | null) => {
      if (!userId || !cycle) return;
      if (amountMinor === cycle.statementAmountMinor) return;
      const db = await openAppDatabase();
      await setCycleStatementAmount(db, userId, cycle.id, amountMinor);
      await load();
    },
    [userId, cycle, load],
  );

  const setPaidTick = useCallback(
    async (ticked: boolean) => {
      if (!userId || !cycle) return;
      const db = await openAppDatabase();
      await setCyclePaidTick(
        db,
        userId,
        cycle.id,
        ticked,
        ticked ? todayIsoLocal() : null,
      );
      await load();
    },
    [userId, cycle, load],
  );

  const savePayment = useCallback(
    async (input: {
      id: string | null;
      amountMinor: number;
      paidOnIso: string;
    }) => {
      if (!userId || !cycle) return;
      const db = await openAppDatabase();
      if (input.id) {
        await updateCyclePayment(
          db,
          userId,
          input.id,
          input.amountMinor,
          input.paidOnIso,
        );
      } else {
        await addCyclePayment(
          db,
          userId,
          cycle.id,
          input.amountMinor,
          input.paidOnIso,
        );
      }
      await load();
    },
    [userId, cycle, load],
  );

  const removePayment = useCallback(
    async (paymentId: string) => {
      if (!userId) return;
      const db = await openAppDatabase();
      await deleteCyclePayment(db, userId, paymentId);
      await load();
    },
    [userId, load],
  );

  return {
    cycle,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
    loading,
    error,
    notFound,
    reload: () => void load(),
    saveStatementAmount,
    setPaidTick,
    savePayment,
    removePayment,
  };
}
