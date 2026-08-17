/**
 * Android tray: daily payment-pending + per-card statement-generated oneshots.
 * Channel setup, stable identifiers, tap routing payload.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DateDisplayFormat } from '@/domain/dates';
import { DEFAULT_DATE_DISPLAY_FORMAT, parseIsoDate } from '@/domain/dates';
import {
  buildCardPaymentReminderNotification,
  STATEMENT_GENERATED_DELAY_SECONDS,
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
export const CARD_PAYMENT_REMINDER_ID_PREFIX = 'card-payment-reminder:';
export const CARD_STATEMENT_GENERATED_ID_PREFIX = `${CARD_PAYMENT_REMINDER_ID_PREFIX}statement:`;
export const CARD_PAYMENT_REMINDER_ROUTE_KEY = 'cards';

export function cardStatementGeneratedId(
  accountId: string,
  fireIso: string,
): string {
  return `${CARD_STATEMENT_GENERATED_ID_PREFIX}${accountId}:${fireIso}`;
}

/** @deprecated Use {@link cardStatementGeneratedId} — kept for old oneshot ids on cancel. */
export function cardPaymentReminderOneshotId(fireIso: string): string {
  return `${CARD_PAYMENT_REMINDER_ID_PREFIX}oneshot:${fireIso}`;
}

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

function reminderContent(input: { title: string; body: string }) {
  return {
    title: input.title,
    body: input.body,
    data: { route: CARD_PAYMENT_REMINDER_ROUTE_KEY },
    ...(Platform.OS === 'android'
      ? {
          channelId: CARD_PAYMENT_REMINDER_CHANNEL_ID,
          color: ANDROID_TRAY_NOTIFICATION_COLOR,
        }
      : undefined),
  };
}

export async function scheduleCardPaymentReminderDaily(
  input: ScheduleCardPaymentReminderInput,
): Promise<void> {
  if (Platform.OS !== 'android') return;
  await ensureCardPaymentReminderChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: CARD_PAYMENT_REMINDER_NOTIFICATION_ID,
    content: reminderContent(input),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: input.hour,
      minute: input.minute,
    },
  });
}

/** Morning-after close, at reminder clock + 5 seconds. */
export async function scheduleCardStatementGeneratedOneshot(input: {
  accountId: string;
  fireIso: string;
  title: string;
  body: string;
  hour: number;
  minute: number;
}): Promise<void> {
  if (Platform.OS !== 'android') return;
  const { year, month, day } = parseIsoDate(input.fireIso);
  const when = new Date(
    year,
    month - 1,
    day,
    input.hour,
    input.minute,
    STATEMENT_GENERATED_DELAY_SECONDS,
    0,
  );
  if (when.getTime() <= Date.now()) return;
  await ensureCardPaymentReminderChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: cardStatementGeneratedId(input.accountId, input.fireIso),
    content: reminderContent(input),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
    },
  });
}

async function cancelScheduledWithPrefix(prefix: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(prefix))
      .map((n) =>
        Notifications.cancelScheduledNotificationAsync(n.identifier),
      ),
  );
}

export async function cancelCardPaymentPendingSchedule(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.cancelScheduledNotificationAsync(
    CARD_PAYMENT_REMINDER_NOTIFICATION_ID,
  );
}

export async function cancelCardStatementGeneratedSchedule(): Promise<void> {
  await cancelScheduledWithPrefix(CARD_STATEMENT_GENERATED_ID_PREFIX);
  await cancelScheduledWithPrefix(`${CARD_PAYMENT_REMINDER_ID_PREFIX}oneshot:`);
}

export async function cancelCardPaymentReminderSchedule(): Promise<void> {
  await cancelScheduledWithPrefix(CARD_PAYMENT_REMINDER_ID_PREFIX);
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
