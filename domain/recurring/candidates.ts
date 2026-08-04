/**
 * Catch-up candidate list (PRD §13.5).
 * Pure — fixed “today” for tests; storage / UI own Accept / Cancel / Close.
 */

import { assertIsoDate } from '@/domain/dates';
import type { TransactionType } from '@/domain/transactions';

import {
  CATCH_UP_CANDIDATE_CAP,
  firstOccurrenceOnOrAfter,
  nextOccurrenceAfter,
  type RecurringPattern,
  type RecurringScheduleConfig,
} from './patterns';

/** Snapshot fields needed to list candidates (no SQLite types). */
export type RecurringTemplateSchedule = RecurringScheduleConfig & {
  id: string;
  name: string | null;
  isActive: boolean;
  type: TransactionType;
  startDate: string;
  endDate: string | null;
  /**
   * Next date that still needs attention (Accept / Cancel).
   * Null with history → exhausted; null without → use start_date.
   */
  nextDueDate: string | null;
  /** Last accepted post date (history marker for exhausted cursor). */
  lastPostedDate?: string | null;
  /**
   * Scheduled dates cancelled without posting (persist mid-list Cancel).
   * Candidates never re-offer these.
   */
  skipDates?: string[];
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  paymentModeId: string | null;
  payeeId: string | null;
  remarks: string | null;
  cashbackPercentBp: number;
  /**
   * Optional clock time (HH:mm) for posted occurrences.
   * Does not affect when catch-up is offered (date-only).
   */
  transactionTime?: string | null;
};

export type CatchUpCandidate = {
  /** Stable key for list rows (template + scheduled date). */
  key: string;
  templateId: string;
  templateName: string | null;
  scheduledDate: string;
  type: TransactionType;
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId: string | null;
  inflowAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  paymentModeId: string | null;
  payeeId: string | null;
  remarks: string | null;
  cashbackPercentBp: number;
  pattern: RecurringPattern;
  /** Template time stamp for Accept / Edit (null = date-only). */
  transactionTime: string | null;
};

export function candidateKey(templateId: string, scheduledDate: string): string {
  return `${templateId}::${scheduledDate}`;
}

function scheduleConfigOf(
  t: RecurringTemplateSchedule,
): RecurringScheduleConfig {
  return {
    pattern: t.pattern,
    weeklyWeekday: t.weeklyWeekday,
    weeklyDaysMask: t.weeklyDaysMask,
    monthDay: t.monthDay,
    annualMonth: t.annualMonth,
    annualDay: t.annualDay,
  };
}

/**
 * Missed occurrences with **scheduled** dates (not open date), cap 24.
 * Inactive templates yield []. End date exclusive bound: date must be ≤ end.
 *
 * Cursor: `nextDueDate` when set, else first on/after `startDate`.
 * Only dates ≤ `todayIso` are candidates.
 */
export function listCatchUpCandidatesForTemplate(
  template: RecurringTemplateSchedule,
  todayIso: string,
  cap: number = CATCH_UP_CANDIDATE_CAP,
): CatchUpCandidate[] {
  assertIsoDate(todayIso);
  if (!template.isActive) return [];
  if (cap < 1) return [];

  assertIsoDate(template.startDate);
  if (template.endDate) assertIsoDate(template.endDate);

  const config = scheduleConfigOf(template);
  // Cursor: next_due when set. Null + history (posted or skipped) = exhausted.
  // Null + no history = first run → start_date (create path usually sets next_due).
  let from: string;
  if (template.nextDueDate != null && template.nextDueDate.length > 0) {
    from = template.nextDueDate;
  } else if (
    template.lastPostedDate ||
    (template.skipDates?.length ?? 0) > 0
  ) {
    return [];
  } else {
    from = template.startDate;
  }

  // If cursor is before start, clamp to start.
  const fromClamped = from < template.startDate ? template.startDate : from;

  let cursor = firstOccurrenceOnOrAfter(fromClamped, config);
  if (!cursor) return [];

  const skipped = new Set(template.skipDates ?? []);
  const out: CatchUpCandidate[] = [];
  // Safety: never infinite-loop on bad config.
  let guard = 0;
  // Extra room to walk past skipped dates toward the cap.
  const maxGuard = cap + skipped.size + 400;

  while (cursor && out.length < cap && guard < maxGuard) {
    guard += 1;
    if (cursor > todayIso) break;
    if (template.endDate && cursor > template.endDate) break;
    if (cursor >= template.startDate && !skipped.has(cursor)) {
      out.push({
        key: candidateKey(template.id, cursor),
        templateId: template.id,
        templateName: template.name,
        scheduledDate: cursor,
        type: template.type,
        incomeAmountMinor: template.incomeAmountMinor,
        expenseAmountMinor: template.expenseAmountMinor,
        transferAmountMinor: template.transferAmountMinor,
        outflowAccountId: template.outflowAccountId,
        inflowAccountId: template.inflowAccountId,
        categoryId: template.categoryId,
        subcategoryId: template.subcategoryId,
        paymentModeId: template.paymentModeId,
        payeeId: template.payeeId,
        remarks: template.remarks,
        cashbackPercentBp: template.cashbackPercentBp,
        pattern: template.pattern,
        transactionTime: template.transactionTime ?? null,
      });
    }
    cursor = nextOccurrenceAfter(cursor, config);
  }

  return out;
}

/**
 * All catch-up candidates across templates, sorted by scheduled date then name.
 * Cap is **per template** (not global).
 */
export function listAllCatchUpCandidates(
  templates: RecurringTemplateSchedule[],
  todayIso: string,
  capPerTemplate: number = CATCH_UP_CANDIDATE_CAP,
): CatchUpCandidate[] {
  const all: CatchUpCandidate[] = [];
  for (const t of templates) {
    all.push(
      ...listCatchUpCandidatesForTemplate(t, todayIso, capPerTemplate),
    );
  }
  all.sort((a, b) => {
    if (a.scheduledDate !== b.scheduledDate) {
      return a.scheduledDate < b.scheduledDate ? -1 : 1;
    }
    const an = a.templateName ?? '';
    const bn = b.templateName ?? '';
    if (an !== bn) return an < bn ? -1 : an > bn ? 1 : 0;
    return a.templateId < b.templateId ? -1 : a.templateId > b.templateId ? 1 : 0;
  });
  return all;
}

/**
 * After Accept or Cancel of `resolvedDate`, compute the new next_due_date.
 *
 * - If earlier unresolved candidates remain for this template (same open list),
 *   next due is the earliest remaining scheduled date.
 * - Otherwise next due is the next occurrence after `resolvedDate` (may be future).
 * - Returns null when no further occurrence exists (e.g. past end_date).
 */
export function nextDueAfterResolve(args: {
  template: RecurringTemplateSchedule;
  resolvedDate: string;
  /** Remaining candidates for this template still in the modal (excluding resolved). */
  remainingScheduledDates: string[];
}): string | null {
  const { template, resolvedDate, remainingScheduledDates } = args;
  assertIsoDate(resolvedDate);

  const remaining = [...remainingScheduledDates]
    .filter((d) => d !== resolvedDate)
    .sort();
  if (remaining.length > 0) {
    return remaining[0]!;
  }

  const config = scheduleConfigOf(template);
  const next = nextOccurrenceAfter(resolvedDate, config);
  if (!next) return null;
  if (template.endDate && next > template.endDate) return null;
  return next;
}
