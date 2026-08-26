/**
 * Credit-card tray reminders — pure collect + notification copy.
 *
 * Two independent jobs:
 * - payment pending: any closed (red) cycle still unpaid; amount = Cards last bill (P1)
 * - statement generated: fixed morning-after close dates, amount ignored
 */

import {
  addCalendarDaysIso,
  formatIsoForDisplay,
  listUpcomingStatementCloseIsos,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';

import { isSettledForStatus } from './statusPresentation';
import type {
  CreditCardCycleSnapshot,
  CreditCardStatusResult,
  HubLastStatus,
} from './types';

export const DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM = '09:00';
export const STATEMENT_GENERATED_HORIZON_MONTHS = 6;
export const STATEMENT_GENERATED_DELAY_SECONDS = 5;

export type CardPaymentReminderRow = {
  accountId: string;
  name: string;
  pendingMinor: number;
  dueDateIso: string;
  urgencyLabel: string;
  /** False when a bill tracker has no statement amount yet. */
  amountKnown?: boolean;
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

function isEligibleCard(status: CreditCardStatusResult): boolean {
  if (status.incomplete) return false;
  const hub = status.hub;
  return !hub.archived && !hub.incomplete;
}

function unpaidClosedCycles(
  status: CreditCardStatusResult,
): CreditCardCycleSnapshot[] {
  return status.cycles.filter(
    (c) => !c.isOpen && c.color === 'red' && c.pendingMinor != null,
  );
}

/**
 * Active, complete cards with any closed (generated) cycle still unpaid (red).
 * Amount is Cards last unpaid bill when last is unpaid (P1 — no CF double count).
 * Open cycle never qualifies.
 */
export function collectCardsNeedingPaymentReminder(
  statuses: readonly CreditCardStatusResult[],
): CardPaymentReminderRow[] {
  const rows: CardPaymentReminderRow[] = [];

  for (const status of statuses) {
    if (!isEligibleCard(status)) continue;
    const unpaid = unpaidClosedCycles(status);
    if (unpaid.length === 0) continue;

    const hub = status.hub;
    const lastUnpaid =
      hub.last &&
      hub.last.status.kind !== 'paid' &&
      !isSettledForStatus(hub.last.pendingMinor);
    const display = lastUnpaid
      ? {
          pendingMinor: hub.last!.pendingMinor,
          dueDateIso: unpaid[0]!.dueDateIso,
          urgencyLabel: urgencyLabel(hub.last!.status),
        }
      : {
          pendingMinor: unpaid[0]!.pendingMinor ?? 0,
          dueDateIso: unpaid[0]!.dueDateIso,
          urgencyLabel: urgencyLabel({
            kind: unpaid[0]!.daysPendingKind === 'overdue' ? 'overdue' : 'due_in',
            days: unpaid[0]!.daysPending ?? 0,
          }),
        };
    if (isSettledForStatus(display.pendingMinor)) continue;

    rows.push({
      accountId: hub.accountId,
      name: hub.name,
      pendingMinor: display.pendingMinor,
      dueDateIso: display.dueDateIso,
      urgencyLabel: display.urgencyLabel,
    });
  }

  rows.sort((a, b) => a.dueDateIso.localeCompare(b.dueDateIso));
  return rows;
}

export type StatementGeneratedCardInput = {
  accountId: string;
  name: string;
  billingCycleDay: number | null;
  archived: boolean;
  incomplete: boolean;
};

export type StatementGeneratedShot = {
  accountId: string;
  name: string;
  closeIso: string;
  fireIso: string;
};

/**
 * Fixed morning-after-close dates for the next `horizonMonths`.
 * Amount-agnostic (₹0 still books). Skip archived / incomplete / missing cycle day.
 */
export function collectStatementGeneratedReminders(
  cards: readonly StatementGeneratedCardInput[],
  todayIso: string,
  horizonMonths: number = STATEMENT_GENERATED_HORIZON_MONTHS,
): StatementGeneratedShot[] {
  const shots: StatementGeneratedShot[] = [];

  for (const card of cards) {
    if (card.archived || card.incomplete) continue;
    const cycleDay = card.billingCycleDay;
    if (cycleDay == null) continue;

    for (const closeIso of listUpcomingStatementCloseIsos(
      todayIso,
      cycleDay,
      horizonMonths,
    )) {
      shots.push({
        accountId: card.accountId,
        name: card.name,
        closeIso,
        fireIso: addCalendarDaysIso(closeIso, 1),
      });
    }
  }

  shots.sort((a, b) => {
    const byFire = a.fireIso.localeCompare(b.fireIso);
    if (byFire !== 0) return byFire;
    return a.accountId.localeCompare(b.accountId);
  });
  return shots;
}

export function shouldRefreshStatementGeneratedHorizon(
  lastSyncIso: string | null,
  todayIso: string,
): boolean {
  return lastSyncIso !== todayIso;
}

export type CardPaymentReminderTriggerPlan =
  | { kind: 'none' }
  | { kind: 'daily' };

/** Daily while any closed statement still owes. Statement-generated is a separate job. */
export function planCardPaymentReminderTriggers(input: {
  owingRows: readonly CardPaymentReminderRow[];
}): CardPaymentReminderTriggerPlan {
  return input.owingRows.length > 0 ? { kind: 'daily' } : { kind: 'none' };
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
      `You have ${rows.length} credit cards with payments still due on a closed statement.`,
      '',
    );
  }

  for (const row of rows) {
    const pending =
      row.amountKnown === false
        ? 'amount not set'
        : `${formatMoneyMinor(
            row.pendingMinor,
            currencySymbol,
            amountDisplayFormat,
          ).text} pending`;
    const dueDate = formatIsoForDisplay(row.dueDateIso, dateDisplayFormat, {
      withWeekday: false,
    });
    bodyParts.push(
      `• ${row.name} — ${pending} · due ${dueDate} · ${row.urgencyLabel}`,
    );
  }

  return { title, body: bodyParts.join('\n') };
}

export function buildCardStatementGeneratedNotification(input: {
  name: string;
  closeIso: string;
  dateDisplayFormat: DateDisplayFormat;
}): { title: string; body: string } {
  const closed = formatIsoForDisplay(input.closeIso, input.dateDisplayFormat, {
    withWeekday: false,
  });
  return {
    title: 'Statement generated',
    body: `${input.name} — new statement ready · closed ${closed}`,
  };
}
