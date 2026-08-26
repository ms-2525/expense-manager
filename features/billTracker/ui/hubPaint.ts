/**
 * Map a tracker hub row onto CardsHubCard (ledger FIFO stays unused).
 */

import type { CreditCardStatusResult } from '@/domain/creditCardStatus';
import { calendarDaysFromToday } from '@/domain/dates';
import type {
  SelectOption,
  SelectOptionRowAccent,
} from '@/ui/components/SelectField';
import { settingsSectionAccents } from '@/ui/theme/tokens';

import {
  enteredPaymentSumMinor,
  trackerCyclePaidFacts,
  trackerLastStatus,
} from '../domain';
import type { BillTrackerHubRow } from '../storage/store';
import { fullyPaidViaCompactLabel } from './paidViaPaint';

/** All-cards picker chip — tracker rows only, not ledger cards. */
export const BILL_TRACKER_HUB_NAME_BADGE = 'Bill';

/** Whole Select card tracker row — Intelligence purple (type-picker rowAccent). */
export const BILL_TRACKER_HUB_PICKER_ACCENT: SelectOptionRowAccent = {
  solid: settingsSectionAccents.intelligence.solid,
  soft: settingsSectionAccents.intelligence.soft,
  border: settingsSectionAccents.intelligence.border,
  idleBackground: settingsSectionAccents.intelligence.soft,
};

/** Select card row: purple well + trailing Bill chip. No card icon. */
export function billTrackerHubPickerOption(
  value: string,
  name: string,
): SelectOption {
  return {
    value,
    label: name,
    badgeLabel: BILL_TRACKER_HUB_NAME_BADGE,
    badgeTone: 'purple',
    isCreditCard: false,
    rowAccent: BILL_TRACKER_HUB_PICKER_ACCENT,
  };
}

/** Cards hub corner fold — tracker tiles only. Ledger cards omit this. */
export const BILL_TRACKER_HUB_CORNER_RIBBON = 'BILL';

export type BillTrackerHubCardPaint = {
  status: CreditCardStatusResult;
  hideOutstanding: true;
  cornerRibbon: typeof BILL_TRACKER_HUB_CORNER_RIBBON;
  lastDueMinor: number | null;
  lastPaidMinor: number | null;
  lastPendingMinor: number | null;
  /**
   * Last-statement Due · Paid · Pending. True when the statement amount
   * is not entered (dashes only — omit the row). Ledger cards always show it.
   */
  hideLastMoney: boolean;
  /** Last closed: Toggle / Payment / Tog+Pay under due date when paid. */
  lastPaidViaLabel: string | null;
};

export function billTrackerHubCardPaint(
  row: BillTrackerHubRow,
  todayIso: string,
): BillTrackerHubCardPaint {
  const last = row.lastClosed;
  const facts = last
    ? trackerCyclePaidFacts(last)
    : {
        paymentSumMinor: 0,
        paid: false,
        dueMinor: null as number | null,
        pendingMinor: null as number | null,
        mathsCovers: false,
        via: 'unpaid' as const,
      };
  const currentStatementDays = calendarDaysFromToday(
    row.current.closeIso,
    todayIso,
  );
  const currentDueDays = calendarDaysFromToday(row.current.dueIso, todayIso);

  const status: CreditCardStatusResult = {
    incomplete: false,
    outstandingMinor: 0,
    outstandingDisplayMinor: 0,
    hub: {
      accountId: row.tracker.id,
      name: row.tracker.name,
      icon: row.tracker.icon,
      archived: false,
      incomplete: false,
      outstandingMinor: 0,
      outstandingDisplayMinor: 0,
      limit: null,
      current: {
        periodStartIso: row.current.startIso,
        periodEndIso: row.current.closeIso,
        statementDateIso: row.current.closeIso,
        statementDays: currentStatementDays,
        dueDateIso: row.current.dueIso,
        dueDays: currentDueDays,
      },
      last: last
        ? {
            periodStartIso: last.periodStartIso,
            periodEndIso: last.periodEndIso,
            statementDateIso: last.closeIso,
            statementDays: calendarDaysFromToday(last.closeIso, todayIso),
            dueDateIso: last.dueIso,
            dueMinor: facts.dueMinor ?? 0,
            paidMinor: facts.paymentSumMinor,
            pendingMinor: facts.pendingMinor ?? 0,
            status: trackerLastStatus(last.dueIso, facts.paid, todayIso),
          }
        : null,
    },
    cycles: [],
  };

  return {
    status,
    hideOutstanding: true,
    cornerRibbon: BILL_TRACKER_HUB_CORNER_RIBBON,
    lastDueMinor: last ? facts.dueMinor : null,
    lastPaidMinor: last ? enteredPaymentSumMinor(last.payments) : null,
    lastPendingMinor: last ? facts.pendingMinor : null,
    hideLastMoney: last == null || facts.dueMinor == null,
    lastPaidViaLabel: last ? fullyPaidViaCompactLabel(facts.via) : null,
  };
}
