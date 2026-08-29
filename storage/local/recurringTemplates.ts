/**
 * Recurring templates storage (PRD §13, §27.13).
 * CRUD + pause/stop. Catch-up list / Accept / Cancel live in recurringCatchUp.ts.
 */

import { z } from 'zod';

import {
  assertIsoDate,
  assertTransactionTime,
  DateFormatError,
} from '@/domain/dates';
import {
  collectRecurringTemplateRuleIssues,
  firstOccurrenceOnOrAfter,
  isRecurringPattern,
  nextDueAfterTemplateSave,
  collectPostedDates,
  RECURRING_PATTERNS,
  type RecurringPattern,
  type RecurringTemplateSchedule,
} from '@/domain/recurring';
import {
  readStoredCashbackPercentBp,
  storedCashbackColumns,
} from '@/domain/money';
import {
  TRANSACTION_TYPES,
  type TransactionType,
} from '@/domain/transactions';

import type { AppDatabase } from './db';
import { runDbWrite, withDbTransaction } from './dbWrite';
import { newId, nowIso } from './ids';
import { normalizeOptionalText } from './normalizeOptionalText';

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
  cashbackPercentBp: number | null;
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
  /** Tag ids copied onto every future catch-up post. */
  tagIds: string[];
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
    cashbackPercentBp: z.number().int().min(0).max(100_000).nullable().optional(),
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
    tagIds: z.array(z.string().trim().min(1)).optional(),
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
  cashback_rate_set: number;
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
         payment_mode_id, payee_id, remarks, cashback_percent_bp, cashback_rate_set,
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
    cashbackPercentBp: readStoredCashbackPercentBp(
      row.cashback_percent_bp,
      row.cashback_rate_set,
    ),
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
    tagIds: [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function loadTemplateTagIdsForMany(
  db: AppDatabase,
  userId: string,
  templateIds: string[],
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  for (const id of templateIds) map.set(id, []);
  if (templateIds.length === 0) return map;

  const placeholders = templateIds.map(() => '?').join(',');
  const rows = await db.getAllAsync<{
    template_id: string;
    tag_id: string;
  }>(
    `SELECT rtt.template_id, rtt.tag_id
     FROM recurring_template_tags rtt
     INNER JOIN tags t ON t.id = rtt.tag_id AND t.user_id = rtt.user_id
     WHERE rtt.user_id = ? AND rtt.template_id IN (${placeholders})
     ORDER BY t.sort_order ASC, lower(t.name) ASC`,
    userId,
    ...templateIds,
  );
  for (const row of rows) {
    const list = map.get(row.template_id);
    if (list) list.push(row.tag_id);
  }
  return map;
}

async function attachTagIds(
  db: AppDatabase,
  userId: string,
  templates: RecurringTemplate[],
): Promise<RecurringTemplate[]> {
  const tagMap = await loadTemplateTagIdsForMany(
    db,
    userId,
    templates.map((t) => t.id),
  );
  return templates.map((t) => ({
    ...t,
    tagIds: tagMap.get(t.id) ?? [],
  }));
}

async function replaceTemplateTags(
  db: AppDatabase,
  userId: string,
  templateId: string,
  tagIds: string[],
): Promise<void> {
  await db.runAsync(
    `DELETE FROM recurring_template_tags WHERE template_id = ? AND user_id = ?`,
    templateId,
    userId,
  );
  for (const tagId of tagIds) {
    await db.runAsync(
      `INSERT INTO recurring_template_tags (template_id, tag_id, user_id)
       VALUES (?, ?, ?)`,
      templateId,
      tagId,
      userId,
    );
  }
}

async function assertTagsExist(
  db: AppDatabase,
  userId: string,
  tagIds: string[],
): Promise<void> {
  for (const tagId of tagIds) {
    const row = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM tags WHERE id = ? AND user_id = ?`,
      tagId,
      userId,
    );
    if (!row) throw new Error('Tag not found.');
  }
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
  cashbackPercentBp: number | null;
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
  tagIds: string[];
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
    cashbackPercentBp:
      parsed.cashbackPercentBp === undefined
        ? null
        : parsed.cashbackPercentBp,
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
    tagIds: [...new Set(parsed.tagIds ?? [])],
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
  return attachTagIds(db, userId, rows.map(mapRow));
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
  if (!row) return null;
  const [mapped] = await attachTagIds(db, userId, [mapRow(row)]);
  return mapped ?? null;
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

  await assertTagsExist(db, userId, data.tagIds);

  return runDbWrite(async () => {
    await db.runAsync(
      `INSERT INTO recurring_templates (
        id, user_id, name, is_active, type,
        income_amount_minor, expense_amount_minor, transfer_amount_minor,
        outflow_account_id, inflow_account_id, category_id, subcategory_id,
        payment_mode_id, payee_id, remarks, cashback_percent_bp, cashback_rate_set,
        pattern, weekly_weekday, weekly_days_mask, month_day,
        annual_month, annual_day, start_date, transaction_time, end_date,
        last_posted_date, next_due_date, skip_dates, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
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
      storedCashbackColumns(data.cashbackPercentBp).cashbackPercentBp,
      storedCashbackColumns(data.cashbackPercentBp).cashbackRateSet,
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
    await replaceTemplateTags(db, userId, id, data.tagIds);

    const created = await getRecurringTemplate(db, userId, id);
    if (!created) {
      throw new Error('Template was not saved. Please try again.');
    }
    return created;
  });
}

/** Occurrence calendar dates already posted for this template (txn dates). */
export async function listPostedOccurrenceDatesForTemplate(
  db: AppDatabase,
  userId: string,
  templateId: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ transaction_date: string }>(
    `SELECT transaction_date
     FROM transactions
     WHERE user_id = ? AND recurring_template_id = ?`,
    userId,
    templateId,
  );
  const dates: string[] = [];
  for (const row of rows) {
    if (!dates.includes(row.transaction_date)) dates.push(row.transaction_date);
  }
  return dates;
}

function scheduleForTemplateSave(
  existing: RecurringTemplate,
  data: NormalizedTemplate,
  postedDates: string[],
): RecurringTemplateSchedule {
  return {
    id: existing.id,
    name: data.name,
    isActive: true,
    type: data.type,
    pattern: data.pattern,
    weeklyWeekday: data.weeklyWeekday,
    weeklyDaysMask: data.weeklyDaysMask,
    monthDay: data.monthDay,
    annualMonth: data.annualMonth,
    annualDay: data.annualDay,
    startDate: data.startDate,
    endDate: data.endDate,
    nextDueDate: existing.nextDueDate,
    lastPostedDate: existing.lastPostedDate,
    skipDates: existing.skipDates,
    postedDates,
    incomeAmountMinor: data.incomeAmountMinor,
    expenseAmountMinor: data.expenseAmountMinor,
    transferAmountMinor: data.transferAmountMinor,
    outflowAccountId: data.outflowAccountId,
    inflowAccountId: data.inflowAccountId,
    categoryId: data.categoryId,
    subcategoryId: data.subcategoryId,
    paymentModeId: data.paymentModeId,
    payeeId: data.payeeId,
    remarks: data.remarks,
    cashbackPercentBp: data.cashbackPercentBp,
    transactionTime: data.transactionTime,
    tagIds: data.tagIds,
  };
}

/**
 * Update template fields. Future schedule only — does not rewrite past
 * occurrence transactions. Next due uses `nextDueAfterTemplateSave`
 * (❓ Q3 Option A): new calendar, keep still-valid unpaid dates, do not
 * jump from last_posted alone.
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

  const postedDates = collectPostedDates(
    await listPostedOccurrenceDatesForTemplate(db, userId, id),
    existing.lastPostedDate,
  );
  const nextDue = nextDueAfterTemplateSave({
    template: scheduleForTemplateSave(existing, data, postedDates),
    previousNextDue: existing.nextDueDate,
  });

  await assertTagsExist(db, userId, data.tagIds);

  return runDbWrite(async () => {
    await db.runAsync(
      `UPDATE recurring_templates SET
        name = ?, is_active = ?, type = ?,
        income_amount_minor = ?, expense_amount_minor = ?, transfer_amount_minor = ?,
        outflow_account_id = ?, inflow_account_id = ?,
        category_id = ?, subcategory_id = ?,
        payment_mode_id = ?, payee_id = ?, remarks = ?, cashback_percent_bp = ?, cashback_rate_set = ?,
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
      storedCashbackColumns(data.cashbackPercentBp).cashbackPercentBp,
      storedCashbackColumns(data.cashbackPercentBp).cashbackRateSet,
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
    await replaceTemplateTags(db, userId, id, data.tagIds);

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
        `DELETE FROM recurring_template_tags WHERE template_id = ? AND user_id = ?`,
        id,
        userId,
      );
      await db.runAsync(
        `DELETE FROM recurring_templates WHERE id = ? AND user_id = ?`,
        id,
        userId,
      );
    });
  });
}
