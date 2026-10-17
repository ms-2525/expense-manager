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
  /**
   * Scheduled dates that already have a posted occurrence (Accept / Edit→Save).
   * Candidates never re-offer these. Derived at list time — not a template column.
   */
  postedDates?: string[];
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
  cashbackPercentBp: number | null;
  /**
   * Optional clock time (HH:mm) for posted occurrences.
   * Does not affect when catch-up is offered (date-only).
   */
  transactionTime?: string | null;
  /** Tag ids copied onto Accept / Edit→Save posts. */
  tagIds?: string[];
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
  cashbackPercentBp: number | null;
  pattern: RecurringPattern;
  /** Template time stamp for Accept / Edit (null = date-only). */
  transactionTime: string | null;
  /** Copied from the rule onto the posted transaction. */
  tagIds: string[];
};

export function candidateKey(templateId: string, scheduledDate: string): string {
  return `${templateId}::${scheduledDate}`;
}

/**
 * Occurrence dates already posted for a template, plus last_posted_date
 * (scheduled date of the latest Accept — may differ from the txn calendar date
 * after Edit). Used when listing and when advancing the cursor.
 */
export function collectPostedDates(
  occurrenceDates: readonly string[],
  lastPostedDate?: string | null,
): string[] {
  const posted: string[] = [];
  for (const date of occurrenceDates) {
    if (!posted.includes(date)) posted.push(date);
  }
  if (lastPostedDate && !posted.includes(lastPostedDate)) {
    posted.push(lastPostedDate);
  }
  return posted;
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
    (template.skipDates?.length ?? 0) > 0 ||
    (template.postedDates?.length ?? 0) > 0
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
  const posted = new Set(template.postedDates ?? []);
  const out: CatchUpCandidate[] = [];
  // Safety: never infinite-loop on bad config.
  let guard = 0;
  // Extra room to walk past skipped / posted dates toward the cap.
  const maxGuard = cap + skipped.size + posted.size + 400;

  while (cursor && out.length < cap && guard < maxGuard) {
    guard += 1;
    if (cursor > todayIso) break;
    if (template.endDate && cursor > template.endDate) break;
    if (
      cursor >= template.startDate &&
      !skipped.has(cursor) &&
      !posted.has(cursor)
    ) {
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
        tagIds: template.tagIds ?? [],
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
 * Scheduled dates still waiting for one template, excluding the candidate
 * being resolved. Catch-up and New-transaction save pass this list through.
 * Order follows `candidates`. Skip and posted dates are already absent
 * from that list.
 */
export function datesStillOpenForTemplate(
  candidates: readonly Pick<
    CatchUpCandidate,
    'templateId' | 'key' | 'scheduledDate'
  >[],
  templateId: string,
  excludeKey: string,
): string[] {
  return candidates
    .filter((c) => c.templateId === templateId && c.key !== excludeKey)
    .map((c) => c.scheduledDate);
}

/**
 * After Accept or Cancel of `resolvedDate`, compute the new next_due_date.
 *
 * - Remaining rows that are already posted or skipped are ignored (stale UI list).
 * - If earlier unfinished candidates remain, next due is the earliest of those
 *   (pointer may sit on an earlier open date while a later date is already posted).
 * - Otherwise next due is the next occurrence after the latest known resolved
 *   date: this tap, last posted, posted dates, and skips. Never land back on a
 *   finished date.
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

  const posted = new Set(template.postedDates ?? []);
  const skipped = new Set(template.skipDates ?? []);

  const remaining = [...remainingScheduledDates]
    .filter((d) => d !== resolvedDate)
    .filter((d) => !posted.has(d) && !skipped.has(d))
    .sort();
  if (remaining.length > 0) {
    return remaining[0]!;
  }

  const knownDates = [
    template.lastPostedDate,
    ...posted,
    ...skipped,
    resolvedDate,
  ]
    .filter((d): d is string => typeof d === 'string' && d.length > 0)
    .sort();
  const latestKnown = knownDates[knownDates.length - 1]!;

  const config = scheduleConfigOf(template);
  const next = nextOccurrenceAfter(latestKnown, config);
  if (!next) return null;
  if (template.endDate && next > template.endDate) return null;
  return next;
}

/**
 * Far horizon so template-Save pointer may sit on a future occurrence.
 * Must be a valid storage ISO (years 1900–2100). Catch-up UI still lists
 * only dates ≤ today.
 */
const TEMPLATE_SAVE_POINTER_HORIZON_ISO = '2100-12-31';

/**
 * After template Save (❓ Q3 Option A): next_due on the **new** calendar.
 *
 * Walk starts at the current pointer (not start_date) so pruned skips stay
 * dead. Posted / skipped dates are never re-offered. Amount/name/tag Save
 * keeps an earlier unpaid date that is still valid (later-first Accept).
 * Pattern / start / end / weekday / day-of-month Save drops dates that are
 * no longer occurrences.
 */
export function nextDueAfterTemplateSave(args: {
  template: RecurringTemplateSchedule;
  /** `next_due_date` before this Save. Null / empty → start_date. */
  previousNextDue: string | null;
}): string | null {
  const { template, previousNextDue } = args;
  const start = template.startDate;
  let from =
    previousNextDue != null && previousNextDue.length > 0
      ? previousNextDue
      : start;
  if (from < start) from = start;

  const listed = listCatchUpCandidatesForTemplate(
    {
      ...template,
      isActive: true,
      nextDueDate: from,
    },
    TEMPLATE_SAVE_POINTER_HORIZON_ISO,
    1,
  );
  return listed[0]?.scheduledDate ?? null;
}
