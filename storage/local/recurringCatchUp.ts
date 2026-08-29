/**
 * Recurring catch-up reads / Accept / Cancel (PRD §13.5).
 * Template CRUD stays in recurringTemplates.ts.
 */

import { todayIsoLocal } from '@/domain/dates';
import { freemiumBlocksCreate } from '@/domain/freemium';
import {
  CATCH_UP_CANDIDATE_CAP,
  collectPostedDates,
  listAllCatchUpCandidates,
  nextDueAfterResolve,
  type CatchUpCandidate,
  type RecurringTemplateSchedule,
} from '@/domain/recurring';

import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { getTransactionCreateAllowance } from './freemium';
import { nowIso } from './ids';
import { invalidatePaintsForAccounts } from './paintInvalidation';
import {
  getRecurringTemplate,
  listPostedOccurrenceDatesForTemplate,
  listRecurringTemplates,
  serializeSkipDates,
  type RecurringTemplate,
} from './recurringTemplates';
import { isUniqueConstraintError } from './sqliteErrors';
import {
  createTransactionInWrite,
  getTransaction,
  type Transaction,
  type TransactionInput,
} from './transactions';

export function templateToSchedule(
  t: RecurringTemplate,
  postedDates: string[] = [],
): RecurringTemplateSchedule {
  return {
    id: t.id,
    name: t.name,
    isActive: t.isActive,
    type: t.type,
    pattern: t.pattern,
    weeklyWeekday: t.weeklyWeekday,
    weeklyDaysMask: t.weeklyDaysMask,
    monthDay: t.monthDay,
    annualMonth: t.annualMonth,
    annualDay: t.annualDay,
    startDate: t.startDate,
    endDate: t.endDate,
    nextDueDate: t.nextDueDate,
    lastPostedDate: t.lastPostedDate,
    skipDates: t.skipDates,
    postedDates: collectPostedDates(postedDates, t.lastPostedDate),
    incomeAmountMinor: t.incomeAmountMinor,
    expenseAmountMinor: t.expenseAmountMinor,
    transferAmountMinor: t.transferAmountMinor,
    outflowAccountId: t.outflowAccountId,
    inflowAccountId: t.inflowAccountId,
    categoryId: t.categoryId,
    subcategoryId: t.subcategoryId,
    paymentModeId: t.paymentModeId,
    payeeId: t.payeeId,
    remarks: t.remarks,
    cashbackPercentBp: t.cashbackPercentBp,
    transactionTime: t.transactionTime,
    tagIds: t.tagIds,
  };
}

async function listPostedOccurrenceRows(
  db: AppDatabase,
  userId: string,
): Promise<{ recurring_template_id: string; transaction_date: string }[]> {
  return db.getAllAsync(
    `SELECT recurring_template_id, transaction_date
     FROM transactions
     WHERE user_id = ? AND recurring_template_id IS NOT NULL`,
    userId,
  );
}

function groupPostedDatesByTemplate(
  rows: { recurring_template_id: string; transaction_date: string }[],
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const row of rows) {
    const list = map.get(row.recurring_template_id) ?? [];
    if (!list.includes(row.transaction_date)) {
      list.push(row.transaction_date);
    }
    map.set(row.recurring_template_id, list);
  }
  return map;
}

async function postedDatesForTemplate(
  db: AppDatabase,
  userId: string,
  templateId: string,
): Promise<string[]> {
  return listPostedOccurrenceDatesForTemplate(db, userId, templateId);
}

async function findPostedOccurrenceId(
  db: AppDatabase,
  userId: string,
  templateId: string,
  scheduledDate: string,
): Promise<string | null> {
  const row = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM transactions
     WHERE user_id = ? AND recurring_template_id = ? AND transaction_date = ?
     LIMIT 1`,
    userId,
    templateId,
    scheduledDate,
  );
  return row?.id ?? null;
}

export async function listCatchUpCandidates(
  db: AppDatabase,
  userId: string,
  todayIso: string = todayIsoLocal(),
  capPerTemplate: number = CATCH_UP_CANDIDATE_CAP,
): Promise<CatchUpCandidate[]> {
  const templates = await listRecurringTemplates(db, userId);
  const postedByTemplate = groupPostedDatesByTemplate(
    await listPostedOccurrenceRows(db, userId),
  );
  return listAllCatchUpCandidates(
    templates.map((t) =>
      templateToSchedule(t, postedByTemplate.get(t.id) ?? []),
    ),
    todayIso,
    capPerTemplate,
  );
}

function candidateToTransactionInput(
  candidate: CatchUpCandidate,
  overrides?: Partial<TransactionInput>,
): TransactionInput {
  return {
    type: overrides?.type ?? candidate.type,
    transactionDate: overrides?.transactionDate ?? candidate.scheduledDate,
    transactionTime:
      overrides?.transactionTime !== undefined
        ? overrides.transactionTime
        : (candidate.transactionTime ?? null),
    incomeAmountMinor:
      overrides?.incomeAmountMinor ?? candidate.incomeAmountMinor,
    expenseAmountMinor:
      overrides?.expenseAmountMinor ?? candidate.expenseAmountMinor,
    transferAmountMinor:
      overrides?.transferAmountMinor ?? candidate.transferAmountMinor,
    outflowAccountId:
      overrides?.outflowAccountId ?? candidate.outflowAccountId,
    inflowAccountId: overrides?.inflowAccountId ?? candidate.inflowAccountId,
    categoryId: overrides?.categoryId ?? candidate.categoryId,
    subcategoryId: overrides?.subcategoryId ?? candidate.subcategoryId,
    paymentModeId: overrides?.paymentModeId ?? candidate.paymentModeId,
    payeeId: overrides?.payeeId ?? candidate.payeeId,
    remarks: overrides?.remarks ?? candidate.remarks,
    cashbackPercentBp:
      overrides?.cashbackPercentBp ?? candidate.cashbackPercentBp,
    tagIds: overrides?.tagIds ?? candidate.tagIds,
    isReconciled: overrides?.isReconciled ?? false,
    linkedTransactionId: overrides?.linkedTransactionId ?? null,
  };
}

async function advanceTemplateCursor(
  db: AppDatabase,
  userId: string,
  templateId: string,
  resolvedDate: string,
  remainingScheduledDates: string[],
  didPost: boolean,
): Promise<void> {
  const template = await getRecurringTemplate(db, userId, templateId);
  if (!template) throw new Error('Template not found.');

  const postedDates = await postedDatesForTemplate(db, userId, templateId);
  const nextDue = nextDueAfterResolve({
    template: templateToSchedule(template, postedDates),
    resolvedDate,
    remainingScheduledDates,
  });
  const now = nowIso();
  const lastPosted = didPost
    ? template.lastPostedDate == null || resolvedDate > template.lastPostedDate
      ? resolvedDate
      : template.lastPostedDate
    : template.lastPostedDate;

  let skipDates = template.skipDates.filter((d) => d !== resolvedDate);
  if (!didPost) {
    skipDates = [...skipDates, resolvedDate];
  }
  if (nextDue) {
    skipDates = skipDates.filter((d) => d >= nextDue);
  }

  await db.runAsync(
    `UPDATE recurring_templates
     SET next_due_date = ?, last_posted_date = ?, skip_dates = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`,
    nextDue,
    lastPosted,
    serializeSkipDates(skipDates),
    now,
    templateId,
    userId,
  );
}

export type AcceptRecurringResult = {
  transaction: Transaction;
  freemiumBlocked?: boolean;
};

/**
 * Accept one catch-up candidate: create occurrence + advance cursor
 * in one `runDbWrite` / `withDbTransaction`. Same template + scheduled
 * date is idempotent (returns the existing row). Unique-index collisions
 * map to that already-posted path.
 */
export async function acceptRecurringCandidate(
  db: AppDatabase,
  userId: string,
  candidate: CatchUpCandidate,
  remainingScheduledDates: string[],
  inputOverrides?: Partial<TransactionInput>,
): Promise<AcceptRecurringResult> {
  const input = candidateToTransactionInput(candidate, inputOverrides);

  return runDbWrite(async () => {
    let postedId = '';

    await withDbTransaction(db, async () => {
      const existingId = await findPostedOccurrenceId(
        db,
        userId,
        candidate.templateId,
        candidate.scheduledDate,
      );
      if (existingId) {
        postedId = existingId;
      } else {
        const allowance = await getTransactionCreateAllowance(db, userId);
        if (freemiumBlocksCreate(1, allowance.remaining)) {
          throw new FreemiumLimitError(
            'Free plan create limit reached. Subscribe to add more transactions.',
          );
        }
        try {
          const created = await createTransactionInWrite(db, userId, input, {
            status: 'recurring',
            recurringTemplateId: candidate.templateId,
          });
          postedId = created.id;
        } catch (error) {
          if (!isUniqueConstraintError(error)) throw error;
          const racedId = await findPostedOccurrenceId(
            db,
            userId,
            candidate.templateId,
            candidate.scheduledDate,
          );
          if (!racedId) throw error;
          postedId = racedId;
        }
      }

      await advanceTemplateCursor(
        db,
        userId,
        candidate.templateId,
        candidate.scheduledDate,
        remainingScheduledDates,
        true,
      );
    });

    if (postedId === '') {
      throw new Error('Transaction was not saved. Please try again.');
    }
    const transaction = await getTransaction(db, userId, postedId);
    if (!transaction) {
      throw new Error('Posted occurrence was not found. Please try again.');
    }
    invalidatePaintsForAccounts(userId, [
      transaction.outflowAccountId,
      transaction.inflowAccountId,
    ]);
    return { transaction };
  });
}

/** Cancel (skip) one candidate — no txn write; advance cursor past that due. */
export async function cancelRecurringCandidate(
  db: AppDatabase,
  userId: string,
  candidate: CatchUpCandidate,
  remainingScheduledDates: string[],
): Promise<void> {
  await runDbWrite(async () => {
    await advanceTemplateCursor(
      db,
      userId,
      candidate.templateId,
      candidate.scheduledDate,
      remainingScheduledDates,
      false,
    );
  });
}

export class FreemiumLimitError extends Error {
  readonly code = 'freemium_limit' as const;
  constructor(message: string) {
    super(message);
    this.name = 'FreemiumLimitError';
  }
}

export function isFreemiumLimitError(e: unknown): e is FreemiumLimitError {
  return e instanceof FreemiumLimitError;
}
