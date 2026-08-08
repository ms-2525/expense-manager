/**
 * Reschedule Android daily card-payment reminder from storage truth.
 */

import { Platform } from 'react-native';

import {
  collectCardsNeedingPaymentReminder,
} from '@/domain/creditCardStatus';
import { hmToParts, parseTimeToHm } from '@/domain/dates';
import { checkNotificationPermission } from '@/capture';
import type { AppDatabase } from '@/storage/local/db';
import { loadCreditCardStatusList } from '@/storage/local/creditCardStatus';
import { getUserProfile } from '@/storage/local/profile';
import {
  buildCardPaymentReminderTrayContent,
  cancelCardPaymentReminderSchedule,
  scheduleCardPaymentReminderDaily,
} from '@/ui/cards/notifications';

/**
 * Cancel any prior schedule, then schedule a fresh daily trigger when enabled,
 * permitted, and at least one card owes on the last closed statement.
 * Content reflects current ledger at sync time; refreshed on app foreground.
 */
export async function syncCardPaymentReminderSchedule(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  if (Platform.OS !== 'android') return;

  await cancelCardPaymentReminderSchedule();

  const profile = await getUserProfile(db, userId);
  if (!profile?.cardPaymentReminderEnabled) return;

  const permitted = await checkNotificationPermission();
  if (!permitted) return;

  const timeHm =
    parseTimeToHm(profile.cardPaymentReminderTimeHm) ??
    profile.cardPaymentReminderTimeHm;
  const parts = hmToParts(timeHm);
  if (!parts) return;

  const { cards, currencySymbol, dateDisplayFormat, amountDisplayFormat } =
    await loadCreditCardStatusList(db, userId);

  const rows = collectCardsNeedingPaymentReminder(cards);
  const content = buildCardPaymentReminderTrayContent(
    rows,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
  );
  if (!content) return;

  await scheduleCardPaymentReminderDaily({
    title: content.title,
    body: content.body,
    hour: parts.hour,
    minute: parts.minute,
  });
}
