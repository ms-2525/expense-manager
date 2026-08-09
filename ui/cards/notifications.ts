/**
 * Android daily tray reminder when last closed card statements are unsettled.
 * Channel setup, stable identifier, tap routing payload.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DateDisplayFormat } from '@/domain/dates';
import { DEFAULT_DATE_DISPLAY_FORMAT } from '@/domain/dates';
import {
  buildCardPaymentReminderNotification,
  type CardPaymentReminderRow,
} from '@/domain/creditCardStatus';
import type { AmountDisplayFormat } from '@/domain/money';
import { DEFAULT_AMOUNT_DISPLAY_FORMAT } from '@/domain/money';
import {
  ANDROID_TRAY_NOTIFICATION_COLOR,
  ensureAndroidTrayNotificationPresentation,
} from '@/ui/notifications/androidTray';

export const CARD_PAYMENT_REMINDER_CHANNEL_ID = 'card-payment-reminder';
export const CARD_PAYMENT_REMINDER_NOTIFICATION_ID = 'card-payment-reminder:daily';
export const CARD_PAYMENT_REMINDER_ROUTE_KEY = 'cards';

export async function ensureCardPaymentReminderChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  ensureAndroidTrayNotificationPresentation();
  await Notifications.setNotificationChannelAsync(
    CARD_PAYMENT_REMINDER_CHANNEL_ID,
    {
      name: 'Card payment reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    },
  );
}

export function buildCardPaymentReminderTrayContent(
  rows: readonly CardPaymentReminderRow[],
  currencySymbol: string,
  dateDisplayFormat: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): { title: string; body: string } | null {
  return buildCardPaymentReminderNotification({
    rows,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
  });
}

export type ScheduleCardPaymentReminderInput = {
  title: string;
  body: string;
  hour: number;
  minute: number;
};

export async function scheduleCardPaymentReminderDaily(
  input: ScheduleCardPaymentReminderInput,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  await ensureCardPaymentReminderChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: CARD_PAYMENT_REMINDER_NOTIFICATION_ID,
    content: {
      title: input.title,
      body: input.body,
      data: { route: CARD_PAYMENT_REMINDER_ROUTE_KEY },
      ...(Platform.OS === 'android'
        ? {
            channelId: CARD_PAYMENT_REMINDER_CHANNEL_ID,
            color: ANDROID_TRAY_NOTIFICATION_COLOR,
          }
        : undefined),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: input.hour,
      minute: input.minute,
    },
  });
}

export async function cancelCardPaymentReminderSchedule(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.cancelScheduledNotificationAsync(
    CARD_PAYMENT_REMINDER_NOTIFICATION_ID,
  );
}

export function addCardPaymentReminderResponseListener(
  onOpenCards: () => void,
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const route = response.notification.request.content.data?.route;
    if (route === CARD_PAYMENT_REMINDER_ROUTE_KEY) {
      onOpenCards();
    }
  });
}

export async function consumeColdStartCardPaymentReminderTap(
  onOpenCards: () => void,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  const last = await Notifications.getLastNotificationResponseAsync();
  const route = last?.notification.request.content.data?.route;
  if (route === CARD_PAYMENT_REMINDER_ROUTE_KEY) {
    onOpenCards();
  }
}

/** Test helper — clears scheduled reminder. */
export async function __cancelCardPaymentReminderForTests(): Promise<void> {
  await cancelCardPaymentReminderSchedule();
}
