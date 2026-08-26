/**
 * Reschedule Android card tray jobs from storage truth.
 * Payment-pending (daily) and statement-generated (6-month oneshots) are independent.
 */

import { Platform } from 'react-native';

import {
  buildCardStatementGeneratedNotification,
  collectCardsNeedingPaymentReminder,
  collectStatementGeneratedReminders,
  planCardPaymentReminderTriggers,
  STATEMENT_GENERATED_HORIZON_MONTHS,
} from '@/domain/creditCardStatus';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  hmToParts,
  parseTimeToHm,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import { checkNotificationPermission } from '@/capture';
import {
  collectBillTrackerPaymentReminders,
  loadBillTrackerHubRows,
} from '@/features/billTracker';
import {
  getUserProfile,
  listCreditCardAccounts,
  loadCreditCardStatusList,
  type AppDatabase,
} from '@/storage/local';
import {
  buildCardPaymentReminderTrayContent,
  cancelCardPaymentPendingSchedule,
  cancelCardPaymentReminderSchedule,
  cancelCardStatementGeneratedSchedule,
  scheduleCardPaymentReminderDaily,
  scheduleCardStatementGeneratedOneshot,
} from '@/ui/cards/notifications';

export type CardPaymentReminderSyncScope = {
  pending?: boolean;
  statements?: boolean;
};

export function resolveCardPaymentReminderSyncScope(
  scope?: CardPaymentReminderSyncScope,
): { pending: boolean; statements: boolean } {
  if (!scope || (scope.pending === undefined && scope.statements === undefined)) {
    return { pending: true, statements: true };
  }
  return {
    pending: scope.pending === true,
    statements: scope.statements === true,
  };
}

/**
 * Cancel then reschedule the requested jobs.
 * Omit scope (or pass nothing) to refresh both — bell save / new civil day.
 * Pass `{ pending: true }` or `{ statements: true }` for one job only.
 */
export async function syncCardPaymentReminderSchedule(
  db: AppDatabase,
  userId: string,
  scope?: CardPaymentReminderSyncScope,
): Promise<void> {
  if (Platform.OS !== 'android') return;

  const { pending, statements } = resolveCardPaymentReminderSyncScope(scope);
  if (!pending && !statements) return;

  if (pending && statements) {
    await cancelCardPaymentReminderSchedule();
  } else if (pending) {
    await cancelCardPaymentPendingSchedule();
  } else {
    await cancelCardStatementGeneratedSchedule();
  }

  const profile = await getUserProfile(db, userId);
  if (!profile?.cardPaymentReminderEnabled) return;

  const permitted = await checkNotificationPermission();
  if (!permitted) return;

  const timeHm =
    parseTimeToHm(profile.cardPaymentReminderTimeHm) ??
    profile.cardPaymentReminderTimeHm;
  const parts = hmToParts(timeHm);
  if (!parts) return;

  const dateDisplayFormat: DateDisplayFormat =
    profile.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT;

  if (pending) {
    await syncPaymentPendingJob(db, userId, parts);
  }
  if (statements) {
    await syncStatementGeneratedJobs(db, userId, parts, dateDisplayFormat);
  }
}

async function syncPaymentPendingJob(
  db: AppDatabase,
  userId: string,
  parts: { hour: number; minute: number },
): Promise<void> {
  const { cards, currencySymbol, dateDisplayFormat, amountDisplayFormat } =
    await loadCreditCardStatusList(db, userId);
  const trackers = await loadBillTrackerHubRows(db, userId, todayIsoLocal());
  const owingRows = [
    ...collectCardsNeedingPaymentReminder(cards),
    ...collectBillTrackerPaymentReminders(trackers, todayIsoLocal()),
  ];
  if (planCardPaymentReminderTriggers({ owingRows }).kind !== 'daily') return;

  const content = buildCardPaymentReminderTrayContent(
    owingRows,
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

async function syncStatementGeneratedJobs(
  db: AppDatabase,
  userId: string,
  parts: { hour: number; minute: number },
  dateDisplayFormat: DateDisplayFormat,
): Promise<void> {
  const accounts = await listCreditCardAccounts(db, userId);
  const trackers = await loadBillTrackerHubRows(db, userId, todayIsoLocal());
  const shots = collectStatementGeneratedReminders(
    [
      ...accounts.map((account) => ({
        accountId: account.id,
        name: account.name,
        billingCycleDay: account.billingCycleDay,
        archived: account.isArchived,
        incomplete:
          account.billingCycleDay == null || account.paymentDueDay == null,
      })),
      ...trackers.map((row) => ({
        accountId: row.tracker.id,
        name: row.tracker.name,
        billingCycleDay: row.tracker.billingCycleDay,
        archived: false,
        incomplete: false,
      })),
    ],
    todayIsoLocal(),
    STATEMENT_GENERATED_HORIZON_MONTHS,
  );

  for (const shot of shots) {
    const content = buildCardStatementGeneratedNotification({
      name: shot.name,
      closeIso: shot.closeIso,
      dateDisplayFormat,
    });
    await scheduleCardStatementGeneratedOneshot({
      accountId: shot.accountId,
      fireIso: shot.fireIso,
      title: content.title,
      body: content.body,
      hour: parts.hour,
      minute: parts.minute,
    });
  }
}
