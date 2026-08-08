/**
 * Credit-card daily payment reminder — pure collect + notification copy.
 * Matches Cards hub “last closed statement” unsettled rules.
 */

import { formatIsoForDisplay, type DateDisplayFormat } from '@/domain/dates';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';

import { isSettledForStatus } from './statusPresentation';
import type { CreditCardStatusResult, HubLastStatus } from './types';

export const DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM = '09:00';

export type CardPaymentReminderRow = {
  accountId: string;
  name: string;
  pendingMinor: number;
  dueDateIso: string;
  urgencyLabel: string;
};

function pluralDays(n: number): string {
  return n === 1 ? '1 day' : `${n} days`;
}

function urgencyLabel(status: HubLastStatus): string {
  if (status.kind === 'paid') return 'Paid';
  if (status.kind === 'overdue') {
    return `Overdue ${pluralDays(status.days ?? 0)}`;
  }
  return `Due in ${pluralDays(status.days ?? 0)}`;
}

/**
 * Active, complete cards whose last closed statement still has pending ≥ ₹1.
 * Sorted earliest due date first.
 */
export function collectCardsNeedingPaymentReminder(
  statuses: readonly CreditCardStatusResult[],
): CardPaymentReminderRow[] {
  const rows: CardPaymentReminderRow[] = [];

  for (const status of statuses) {
    if (status.incomplete) continue;
    const hub = status.hub;
    if (hub.archived || hub.incomplete) continue;
    if (!hub.last) continue;
    if (hub.last.status.kind === 'paid') continue;
    if (isSettledForStatus(hub.last.pendingMinor)) continue;

    const lastClosed = status.cycles.find((c) => !c.isOpen);
    if (!lastClosed?.dueDateIso) continue;

    rows.push({
      accountId: hub.accountId,
      name: hub.name,
      pendingMinor: hub.last.pendingMinor,
      dueDateIso: lastClosed.dueDateIso,
      urgencyLabel: urgencyLabel(hub.last.status),
    });
  }

  rows.sort((a, b) => a.dueDateIso.localeCompare(b.dueDateIso));
  return rows;
}

export type CardPaymentReminderNotificationInput = {
  rows: readonly CardPaymentReminderRow[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
};

/** Tray title + body; null when no cards owe. */
export function buildCardPaymentReminderNotification(
  input: CardPaymentReminderNotificationInput,
): { title: string; body: string } | null {
  const { rows, currencySymbol, dateDisplayFormat, amountDisplayFormat } =
    input;
  if (rows.length === 0) return null;

  const title =
    rows.length === 1
      ? 'Card payment pending'
      : `${rows.length} card payments pending`;

  const bodyParts: string[] = [];
  if (rows.length > 1) {
    bodyParts.push(
      `You have ${rows.length} credit cards with payments still due on the last statement.`,
      '',
    );
  }

  for (const row of rows) {
    const pending = formatMoneyMinor(
      row.pendingMinor,
      currencySymbol,
      amountDisplayFormat,
    ).text;
    const dueDate = formatIsoForDisplay(row.dueDateIso, dateDisplayFormat, {
      withWeekday: false,
    });
    bodyParts.push(
      `• ${row.name} — ${pending} pending · due ${dueDate} · ${row.urgencyLabel}`,
    );
  }

  return { title, body: bodyParts.join('\n') };
}
