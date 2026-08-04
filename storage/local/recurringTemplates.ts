/**
 * Recurring templates storage (PRD §13, §27.13).
 * CRUD + pause/stop; catch-up Accept posts via createTransaction.
 */

import { z } from 'zod';

import {
  assertIsoDate,
  assertTransactionTime,
  DateFormatError,
  todayIsoLocal,
} from '@/domain/dates';
import { freemiumBlocksCreate } from '@/domain/freemium';
import {
  CATCH_UP_CANDIDATE_CAP,
  collectRecurringTemplateRuleIssues,
  firstOccurrenceOnOrAfter,
  isRecurringPattern,
  listAllCatchUpCandidates,
  nextDueAfterResolve,
  nextOccurrenceAfter,
  RECURRING_PATTERNS,
  type CatchUpCandidate,
  type RecurringPattern,
  type RecurringTemplateSchedule,
} from '@/domain/recurring';
import {
  TRANSACTION_TYPES,
  type TransactionType,
} from '@/domain/transactions';

import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { getTransactionCreateAllowance } from './freemium';
import { newId, nowIso } from './ids';
import { normalizeOptionalText } from './normalizeOptionalText';
import {
  createTransaction,
  type Transaction,
  type TransactionInput,
} from './transactions';

export type RecurringTemplate = {
  id: string;
  userId: string;
  name: string | null;
  isActive: boolean;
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
  weeklyWeekday: number | null;
  weeklyDaysMask: number | null;
  monthDay: number | null;
  annualMonth: number | null;
  annualDay: number | null;
  startDate: string;
  /** Optional HH:mm stamped on catch-up Accept; null = date-only. */
  transactionTime: string | null;
  endDate: string | null;
  lastPostedDate: string | null;
  nextDueDate: string | null;
  /** ISO dates cancelled without posting (catch-up Cancel mid-list). */
  skipDates: string[];
  createdAt: string;
  updatedAt: string;
};

export const recurringTemplateInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required.')
      .max(120, 'Name is too long.'),
    type: z.enum(TRANSACTION_TYPES),
    incomeAmountMinor: z.number().int(),
    expenseAmountMinor: z.number().int(),
    transferAmountMinor: z.number().int(),
    outflowAccountId: z.string().trim().min(1).nullable().optional(),
    inflowAccountId: z.string().trim().min(1).nullable().optional(),
    categoryId: z.string().trim().min(1).nullable().optional(),
    subcategoryId: z.string().trim().min(1).nullable().optional(),
    paymentModeId: z.string().trim().min(1).nullable().optional(),
    payeeId: z.string().trim().min(1).nullable().optional(),
    remarks: z.string().max(2000).nullable().optional(),
    cashbackPercentBp: z.number().int().min(0).max(100_000).optional(),
    pattern: z.enum(RECURRING_PATTERNS),
    weeklyWeekday: z.number().int().min(0).max(6).nullable().optional(),
    weeklyDaysMask: z.number().int().min(0).max(127).nullable().optional(),
    monthDay: z.number().int().min(1).max(31).nullable().optional(),
    annualMonth: z.number().int().min(1).max(12).nullable().optional(),
    annualDay: z.number().int().min(1).max(31).nullable().optional(),
    startDate: z.string().superRefine((value, ctx) => {
      try {
        assertIsoDate(value);
      } catch (e) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            e instanceof DateFormatError
              ? e.message
              : 'Start date must be YYYY-MM-DD',
        });
      }
    }),
    /** Optional HH:mm (same as transactions.transaction_time). Empty → null. */
    transactionTime: z.string().trim().min(1).max(16).nullable().optional(),
    endDate: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.endDate != null && data.endDate !== '') {
      try {
        assertIsoDate(data.endDate);
      } catch (e) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            e instanceof DateFormatError
              ? e.message
              : 'End date must be YYYY-MM-DD',
        });
      }
    }
    if (data.transactionTime != null && data.transactionTime !== '') {
      try {
        assertTransactionTime(data.transactionTime);
      } catch (e) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            e instanceof DateFormatError
              ? e.message
              : 'Time must be HH:mm (24-hour).',
        });
      }
    }
    for (const message of collectRecurringTemplateRuleIssues({
      name: data.name,
      type: data.type,
      incomeAmountMinor: data.incomeAmountMinor,
      expenseAmountMinor: data.expenseAmountMinor,
      transferAmountMinor: data.transferAmountMinor,
      outflowAccountId: data.outflowAccountId,
      inflowAccountId: data.inflowAccountId,
      categoryId: data.categoryId,
      subcategoryId: data.subcategoryId,
      pattern: data.pattern,
      weeklyWeekday: data.weeklyWeekday,
      weeklyDaysMask: data.weeklyDaysMask,
      monthDay: data.monthDay,
      annualMonth: data.annualMonth,
      annualDay: data.annualDay,
      startDate: data.startDate,
      endDate: data.endDate,
    })) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    }
  });

export type RecurringTemplateInput = z.infer<
  typeof recurringTemplateInputSchema
>;

type TemplateRow = {
  id: string;
  user_id: string;
  name: string | null;
  is_active: number;
  type: TransactionType;
  income_amount_minor: number;
  expense_amount_minor: number;
  transfer_amount_minor: number;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  payment_mode_id: string | null;
  payee_id: string | null;
  remarks: string | null;
  cashback_percent_bp: number;
  pattern: string;
  weekly_weekday: number | null;
  weekly_days_mask: number | null;
  month_day: number | null;
  annual_month: number | null;
  annual_day: number | null;
  start_date: string;
  transaction_time: string | null;
  end_date: string | null;
  last_posted_date: string | null;
  next_due_date: string | null;
  skip_dates: string | null;
  created_at: string;
  updated_at: string;
};

const TEMPLATE_SELECT = `
  SELECT id, user_id, name, is_active, type,
         income_amount_minor, expense_amount_minor, transfer_amount_minor,
         outflow_account_id, inflow_account_id, category_id, subcategory_id,
         payment_mode_id, payee_id, remarks, cashback_percent_bp,
         pattern, weekly_weekday, weekly_days_mask, month_day,
         annual_month, annual_day, start_date, transaction_time, end_date,
         last_posted_date, next_due_date, skip_dates, created_at, updated_at
  FROM recurring_templates
`;

export function parseSkipDates(raw: string | null | undefined): string[] {
  if (raw == null || raw.trim() === '') return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d),
    );
  } catch {
    return [];
  }
}

export function serializeSkipDates(dates: string[]): string | null {
  const unique = [...new Set(dates)].sort();
  if (unique.length === 0) return null;
  return JSON.stringify(unique);
}

function mapRow(row: TemplateRow): RecurringTemplate {
  const pattern = isRecurringPattern(row.pattern)
    ? row.pattern
    : ('daily' as RecurringPattern);
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    isActive: row.is_active === 1,
    type: row.type,
    incomeAmountMinor: row.income_amount_minor,
    expenseAmountMinor: row.expense_amount_minor,
    transferAmountMinor: row.transfer_amount_minor,
    outflowAccountId: row.outflow_account_id,
    inflowAccountId: row.inflow_account_id,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id,
    paymentModeId: row.payment_mode_id,
    payeeId: row.payee_id,
    remarks: row.remarks,
    cashbackPercentBp: row.cashback_percent_bp,
    pattern,
    weeklyWeekday: row.weekly_weekday,
    weeklyDaysMask: row.weekly_days_mask,
    monthDay: row.month_day,
    annualMonth: row.annual_month,
    annualDay: row.annual_day,
    startDate: row.start_date,
    transactionTime: row.transaction_time,
    endDate: row.end_date,
    lastPostedDate: row.last_posted_date,
    nextDueDate: row.next_due_date,
    skipDates: parseSkipDates(row.skip_dates),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function templateToSchedule(
  t: RecurringTemplate,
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
  };
}

type NormalizedTemplate = {
  name: string;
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
  weeklyWeekday: number | null;
  weeklyDaysMask: number | null;
  monthDay: number | null;
  annualMonth: number | null;
  annualDay: number | null;
  startDate: string;
  transactionTime: string | null;
  endDate: string | null;
  isActive: boolean;
};

function normalizePatternFields(
  pattern: RecurringPattern,
  data: RecurringTemplateInput,
): Pick<
  NormalizedTemplate,
  | 'weeklyWeekday'
  | 'weeklyDaysMask'
  | 'monthDay'
  | 'annualMonth'
  | 'annualDay'
> {
  return {
    weeklyWeekday: pattern === 'weekly_once' ? (data.weeklyWeekday ?? null) : null,
    weeklyDaysMask:
      pattern === 'weekly_multi' ? (data.weeklyDaysMask ?? null) : null,
    monthDay: pattern === 'monthly_once' ? (data.monthDay ?? null) : null,
    annualMonth: pattern === 'annually_once' ? (data.annualMonth ?? null) : null,
    annualDay: pattern === 'annually_once' ? (data.annualDay ?? null) : null,
  };
}

function normalizeInput(input: RecurringTemplateInput): NormalizedTemplate {
  const parsed = recurringTemplateInputSchema.parse(input);
  const pattern = parsed.pattern;
  const fields = normalizePatternFields(pattern, parsed);
  return {
    name: parsed.name.trim(),
    type: parsed.type,
    incomeAmountMinor: parsed.incomeAmountMinor,
    expenseAmountMinor: parsed.expenseAmountMinor,
    transferAmountMinor: parsed.transferAmountMinor,
    outflowAccountId: parsed.outflowAccountId?.trim() || null,
    inflowAccountId: parsed.inflowAccountId?.trim() || null,
    categoryId: parsed.categoryId?.trim() || null,
    subcategoryId: parsed.subcategoryId?.trim() || null,
    paymentModeId: parsed.paymentModeId?.trim() || null,
    payeeId: parsed.payeeId?.trim() || null,
    remarks: normalizeOptionalText(parsed.remarks ?? null),
    cashbackPercentBp: parsed.cashbackPercentBp ?? 0,
    pattern,
    ...fields,
    startDate: parsed.startDate.trim(),
    transactionTime: (() => {
      const raw = parsed.transactionTime;
      if (raw == null || String(raw).trim() === '') return null;
      return assertTransactionTime(String(raw).trim());
    })(),
    endDate:
      parsed.endDate != null && parsed.endDate !== ''
        ? parsed.endDate.trim()
        : null,
    isActive: parsed.isActive ?? true,
  };
}

function initialNextDue(data: NormalizedTemplate): string | null {
  const first = firstOccurrenceOnOrAfter(data.startDate, {
    pattern: data.pattern,
    weeklyWeekday: data.weeklyWeekday,
    weeklyDaysMask: data.weeklyDaysMask,
    monthDay: data.monthDay,
    annualMonth: data.annualMonth,
    annualDay: data.annualDay,
  });
  if (!first) return null;
  if (data.endDate && first > data.endDate) return null;
  return first;
}

export async function listRecurringTemplates(
  db: AppDatabase,
  userId: string,
): Promise<RecurringTemplate[]> {
  const rows = await db.getAllAsync<TemplateRow>(
    `${TEMPLATE_SELECT}
     WHERE user_id = ?
     ORDER BY is_active DESC, lower(COALESCE(name, '')) ASC, created_at ASC`,
    userId,
  );
  return rows.map(mapRow);
}

export async function countRecurringTemplates(
  db: AppDatabase,
  userId: string,
  opts?: { activeOnly?: boolean },
): Promise<number> {
  if (opts?.activeOnly) {
    const row = await db.getFirstAsync<{ c: number }>(
      `SELECT COUNT(*) AS c FROM recurring_templates
       WHERE user_id = ? AND is_active = 1`,
      userId,
    );
    return row?.c ?? 0;
  }
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) AS c FROM recurring_templates WHERE user_id = ?`,
    userId,
  );
  return row?.c ?? 0;
}

export async function getRecurringTemplate(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<RecurringTemplate | null> {
  const row = await db.getFirstAsync<TemplateRow>(
    `${TEMPLATE_SELECT} WHERE user_id = ? AND id = ?`,
    userId,
    id,
  );
  return row ? mapRow(row) : null;
}

export async function createRecurringTemplate(
  db: AppDatabase,
  userId: string,
  input: RecurringTemplateInput,
): Promise<RecurringTemplate> {
  const data = normalizeInput(input);
  const id = newId();
  const now = nowIso();
  const nextDue = initialNextDue(data);

  return runDbWrite(async () => {
    await db.runAsync(
      `INSERT INTO recurring_templates (
        id, user_id, name, is_active, type,
        income_amount_minor, expense_amount_minor, transfer_amount_minor,
        outflow_account_id, inflow_account_id, category_id, subcategory_id,
        payment_mode_id, payee_id, remarks, cashback_percent_bp,
        pattern, weekly_weekday, weekly_days_mask, month_day,
        annual_month, annual_day, start_date, transaction_time, end_date,
        last_posted_date, next_due_date, skip_dates, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        NULL, ?, NULL, ?, ?
      )`,
      id,
      userId,
      data.name,
      data.isActive ? 1 : 0,
      data.type,
      data.incomeAmountMinor,
      data.expenseAmountMinor,
      data.transferAmountMinor,
      data.outflowAccountId,
      data.inflowAccountId,
      data.categoryId,
      data.subcategoryId,
      data.paymentModeId,
      data.payeeId,
      data.remarks,
      data.cashbackPercentBp,
      data.pattern,
      data.weeklyWeekday,
      data.weeklyDaysMask,
      data.monthDay,
      data.annualMonth,
      data.annualDay,
      data.startDate,
      data.transactionTime,
      data.endDate,
      nextDue,
      now,
      now,
    );

    const created = await getRecurringTemplate(db, userId, id);
    if (!created) {
      throw new Error('Template was not saved. Please try again.');
    }
    return created;
  });
}

/**
 * Update template fields. Future schedule only — does not rewrite past
 * occurrence transactions. Recomputes next_due from max(start, day after last_posted)
 * when schedule bounds / pattern change, otherwise preserves next_due when still valid.
 */
export async function updateRecurringTemplate(
  db: AppDatabase,
  userId: string,
  id: string,
  input: RecurringTemplateInput,
): Promise<RecurringTemplate> {
  const existing = await getRecurringTemplate(db, userId, id);
  if (!existing) throw new Error('Template not found.');

  const data = normalizeInput(input);
  const now = nowIso();

  // Future-only: keep last_posted; recompute next due after last posted (or start).
  const scheduleCfg = {
    pattern: data.pattern,
    weeklyWeekday: data.weeklyWeekday,
    weeklyDaysMask: data.weeklyDaysMask,
    monthDay: data.monthDay,
    annualMonth: data.annualMonth,
    annualDay: data.annualDay,
  };

  let nextDue: string | null;
  if (existing.lastPostedDate) {
    nextDue = nextOccurrenceAfter(existing.lastPostedDate, scheduleCfg);
    if (nextDue && nextDue < data.startDate) {
      nextDue = firstOccurrenceOnOrAfter(data.startDate, scheduleCfg);
    }
    if (nextDue && data.endDate && nextDue > data.endDate) nextDue = null;
  } else {
    // No posts yet — keep advanced cancel cursor when still valid under new pattern.
    const fresh = initialNextDue(data);
    if (existing.nextDueDate && fresh && existing.nextDueDate > fresh) {
      nextDue = firstOccurrenceOnOrAfter(existing.nextDueDate, scheduleCfg);
      if (nextDue && data.endDate && nextDue > data.endDate) nextDue = null;
    } else {
      nextDue = fresh;
    }
  }

  return runDbWrite(async () => {
    await db.runAsync(
      `UPDATE recurring_templates SET
        name = ?, is_active = ?, type = ?,
        income_amount_minor = ?, expense_amount_minor = ?, transfer_amount_minor = ?,
        outflow_account_id = ?, inflow_account_id = ?,
        category_id = ?, subcategory_id = ?,
        payment_mode_id = ?, payee_id = ?, remarks = ?, cashback_percent_bp = ?,
        pattern = ?, weekly_weekday = ?, weekly_days_mask = ?, month_day = ?,
        annual_month = ?, annual_day = ?, start_date = ?, transaction_time = ?, end_date = ?,
        next_due_date = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      data.name,
      data.isActive ? 1 : 0,
      data.type,
      data.incomeAmountMinor,
      data.expenseAmountMinor,
      data.transferAmountMinor,
      data.outflowAccountId,
      data.inflowAccountId,
      data.categoryId,
      data.subcategoryId,
      data.paymentModeId,
      data.payeeId,
      data.remarks,
      data.cashbackPercentBp,
      data.pattern,
      data.weeklyWeekday,
      data.weeklyDaysMask,
      data.monthDay,
      data.annualMonth,
      data.annualDay,
      data.startDate,
      data.transactionTime,
      data.endDate,
      nextDue,
      now,
      id,
      userId,
    );

    const updated = await getRecurringTemplate(db, userId, id);
    if (!updated) throw new Error('Template was not updated. Please try again.');
    return updated;
  });
}

/** Pause / stop — no new candidates; history kept. */
export async function setRecurringTemplateActive(
  db: AppDatabase,
  userId: string,
  id: string,
  isActive: boolean,
): Promise<RecurringTemplate> {
  const existing = await getRecurringTemplate(db, userId, id);
  if (!existing) throw new Error('Template not found.');
  const now = nowIso();

  return runDbWrite(async () => {
    await db.runAsync(
      `UPDATE recurring_templates
       SET is_active = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      isActive ? 1 : 0,
      now,
      id,
      userId,
    );
    const updated = await getRecurringTemplate(db, userId, id);
    if (!updated) throw new Error('Template was not updated. Please try again.');
    return updated;
  });
}

/**
 * Delete template row only. Occurrence transactions keep history with
 * nullable FK (schema ON DELETE is not CASCADE — we null FK first).
 */
export async function deleteRecurringTemplate(
  db: AppDatabase,
  userId: string,
  id: string,
): Promise<void> {
  const existing = await getRecurringTemplate(db, userId, id);
  if (!existing) throw new Error('Template not found.');
  const now = nowIso();

  await runDbWrite(async () => {
    await withDbTransaction(db, async () => {
      await db.runAsync(
        `UPDATE transactions
         SET recurring_template_id = NULL, updated_at = ?
         WHERE user_id = ? AND recurring_template_id = ?`,
        now,
        userId,
        id,
      );
      await db.runAsync(
        `DELETE FROM recurring_templates WHERE id = ? AND user_id = ?`,
        id,
        userId,
      );
    });
  });
}

export async function listCatchUpCandidates(
  db: AppDatabase,
  userId: string,
  todayIso: string = todayIsoLocal(),
  capPerTemplate: number = CATCH_UP_CANDIDATE_CAP,
): Promise<CatchUpCandidate[]> {
  const templates = await listRecurringTemplates(db, userId);
  return listAllCatchUpCandidates(
    templates.map(templateToSchedule),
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
    tagIds: overrides?.tagIds ?? [],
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

  const nextDue = nextDueAfterResolve({
    template: templateToSchedule(template),
    resolvedDate,
    remainingScheduledDates,
  });
  const now = nowIso();
  const lastPosted =
    didPost
      ? template.lastPostedDate == null || resolvedDate > template.lastPostedDate
        ? resolvedDate
        : template.lastPostedDate
      : template.lastPostedDate;

  // Accept: drop from skip set. Cancel: add to skip set (mid-list safe).
  let skipDates = template.skipDates.filter((d) => d !== resolvedDate);
  if (!didPost) {
    skipDates = [...skipDates, resolvedDate];
  }
  // Prune skips at/before continuous cursor when next_due advanced past them.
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
 * Accept one catch-up candidate: create occurrence + advance cursor.
 * `remainingScheduledDates` = other open candidates for this template (same open).
 */
export async function acceptRecurringCandidate(
  db: AppDatabase,
  userId: string,
  candidate: CatchUpCandidate,
  remainingScheduledDates: string[],
  inputOverrides?: Partial<TransactionInput>,
): Promise<AcceptRecurringResult> {
  const allowance = await getTransactionCreateAllowance(db, userId);
  if (freemiumBlocksCreate(1, allowance.remaining)) {
    throw new FreemiumLimitError(
      'Free plan create limit reached. Subscribe to add more transactions.',
    );
  }

  const input = candidateToTransactionInput(candidate, inputOverrides);
  // Single write chain: createTransaction already uses runDbWrite; nest advance after.
  const transaction = await createTransaction(db, userId, input, {
    status: 'recurring',
    recurringTemplateId: candidate.templateId,
  });

  await runDbWrite(async () => {
    await advanceTemplateCursor(
      db,
      userId,
      candidate.templateId,
      candidate.scheduledDate,
      remainingScheduledDates,
      true,
    );
  });

  return { transaction };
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
