import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { createCoalescedAsyncRunner } from '@/application/cards/coalescedAsyncRunner';
import {
  markStatementHorizonSynced,
  needsStatementHorizonSync,
  resetStatementHorizonSync,
} from '@/application/cards/statementHorizonSyncGate';
import { syncCardPaymentReminderSchedule } from '@/application/cards/syncCardPaymentReminderSchedule';
import { todayIsoLocal } from '@/domain/dates';
import {
  ACCOUNT_BOOKS_INVALIDATION_ALL_USERS,
  openAppDatabase,
  subscribeAccountBooksInvalidation,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  addCardPaymentReminderResponseListener,
  consumeColdStartCardPaymentReminderTap,
} from '@/ui/cards/notifications';
import { navigateToTab } from '@/ui/navigation/navigateToTab';

/** Coalesce save + paint + navigate into one native reschedule while the UI is up. */
const CARD_PAYMENT_REMINDER_BOOKS_DEBOUNCE_MS = 400;

type CardPaymentReminderContextValue = {
  refreshSchedule: () => Promise<void>;
};

const CardPaymentReminderContext =
  createContext<CardPaymentReminderContextValue | null>(null);

export function useCardPaymentReminderSync(): CardPaymentReminderContextValue {
  const ctx = useContext(CardPaymentReminderContext);
  if (!ctx) {
    throw new Error('CardPaymentReminderProvider missing');
  }
  return ctx;
}

/**
 * Android: two tray jobs + tap → Cards.
 * Pending: open / leave / ledger write (debounced) / bell save.
 * Statements: first open of a new civil day, account add/edit/delete, bell save.
 */
export function CardPaymentReminderProvider({ children }: { children: ReactNode }) {
  const { userId } = useDataMode();
  const router = useRouter();
  const refreshRunnerRef = useRef<ReturnType<
    typeof createCoalescedAsyncRunner
  > | null>(null);

  const openCardsTab = useCallback(() => {
    navigateToTab(router, '/(tabs)/cards' as Href);
  }, [router]);

  const refreshPending = useCallback(async () => {
    if (Platform.OS !== 'android' || !userId) return;
    try {
      const db = await openAppDatabase();
      await syncCardPaymentReminderSchedule(db, userId, { pending: true });
    } catch {
      // Reminder is auxiliary — never block shell.
    }
  }, [userId]);

  const refreshStatements = useCallback(async () => {
    if (Platform.OS !== 'android' || !userId) return;
    try {
      const db = await openAppDatabase();
      await syncCardPaymentReminderSchedule(db, userId, { statements: true });
    } catch {
      // Reminder is auxiliary — never block shell.
    }
  }, [userId]);

  const refreshSchedule = useCallback(async () => {
    if (Platform.OS !== 'android' || !userId) return;
    try {
      const db = await openAppDatabase();
      const todayIso = todayIsoLocal();
      if (needsStatementHorizonSync(todayIso)) {
        await syncCardPaymentReminderSchedule(db, userId);
        markStatementHorizonSynced(todayIso);
        return;
      }
      await syncCardPaymentReminderSchedule(db, userId, { pending: true });
    } catch {
      // Reminder is auxiliary — never block shell.
    }
  }, [userId]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const runner = createCoalescedAsyncRunner(
      refreshPending,
      CARD_PAYMENT_REMINDER_BOOKS_DEBOUNCE_MS,
    );
    refreshRunnerRef.current = runner;
    return () => {
      runner.cancel();
      refreshRunnerRef.current = null;
    };
  }, [refreshPending]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !userId) return;
    void refreshSchedule();
    void consumeColdStartCardPaymentReminderTap(openCardsTab);
  }, [userId, refreshSchedule, openCardsTab]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void refreshSchedule();
        return;
      }
      if (next === 'inactive' || next === 'background') {
        void refreshRunnerRef.current?.flushNow();
      }
    });
    return () => sub.remove();
  }, [refreshSchedule]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !userId) return;
    return subscribeAccountBooksInvalidation((changedUserId, kind) => {
      if (
        changedUserId !== ACCOUNT_BOOKS_INVALIDATION_ALL_USERS &&
        changedUserId !== userId
      ) {
        return;
      }
      if (kind === 'all') {
        // Restore / wipe — drop same-day skip so statement jobs reschedule.
        resetStatementHorizonSync();
        void refreshSchedule();
        return;
      }
      if (kind === 'accounts') {
        void refreshStatements();
      }
      refreshRunnerRef.current?.trigger();
    });
  }, [userId, refreshStatements, refreshSchedule]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = addCardPaymentReminderResponseListener(openCardsTab);
    return () => sub.remove();
  }, [openCardsTab]);

  const value = useMemo(
    () => ({ refreshSchedule }),
    [refreshSchedule],
  );

  return (
    <CardPaymentReminderContext.Provider value={value}>
      {children}
    </CardPaymentReminderContext.Provider>
  );
}
