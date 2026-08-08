import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { syncCardPaymentReminderSchedule } from '@/application/cards/syncCardPaymentReminderSchedule';
import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  addCardPaymentReminderResponseListener,
  consumeColdStartCardPaymentReminderTap,
} from '@/ui/cards/notifications';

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
 * Android: reschedule daily reminder on foreground + handle tray tap → Cards tab.
 */
export function CardPaymentReminderProvider({ children }: { children: ReactNode }) {
  const { userId } = useDataMode();
  const router = useRouter();

  const openCardsTab = useCallback(() => {
    router.push('/(tabs)/cards' as Href);
  }, [router]);

  const refreshSchedule = useCallback(async () => {
    if (Platform.OS !== 'android' || !userId) return;
    try {
      const db = await openAppDatabase();
      await syncCardPaymentReminderSchedule(db, userId);
    } catch {
      // Reminder is auxiliary — never block shell.
    }
  }, [userId]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !userId) return;
    void refreshSchedule();
    void consumeColdStartCardPaymentReminderTap(openCardsTab);
  }, [userId, refreshSchedule, openCardsTab]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refreshSchedule();
    });
    return () => sub.remove();
  }, [refreshSchedule]);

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
