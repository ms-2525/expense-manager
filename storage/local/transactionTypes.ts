/**
 * Transaction types, Zod input schema, row mapping, and shared SQL fragments.
 * Internal building blocks for transactionCrud / Ledger / Search / HomeMoney.
 */

import { z } from 'zod';

import { assertIsoDate, DateFormatError } from '@/domain/dates';
import {
  readStoredCashbackPercentBp,
  type LedgerDeltaInput,
} from '@/domain/money';
import {
  TRANSACTION_TYPES,
  collectTransactionInputRuleIssues,
  type TransactionType,
} from '@/domain/transactions';

export type { TransactionType } from '@/domain/transactions';
export type { TransactionLinkSearchRow } from '@/domain/transactions';

export type TransactionStatus = 'manual' | 'recurring' | 'sms' | 'excel_import';

/** UI label for stored status (ticket 09: Excel Import). */
export function transactionStatusLabel(status: TransactionStatus): string {
  switch (status) {
    case 'excel_import':
      return 'Excel Import';
    case 'recurring':
      return 'Recurring';
    case 'sms':
      return 'SMS';
    default:
      return 'Manual';
  }
}

export type Transaction = {
  id: string;
  userId: string;
  displayId: string;
  transactionDate: string;
  transactionTime: string | null;
  sortKey: number;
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
  /** Card point value snapshot at create (paise per point; 100 = ₹1). */
  rewardPointValuePaise: number;
  linkedTransactionId: string | null;
  isReconciled: boolean;
  status: TransactionStatus;
  /** Full SMS text while attached; null when none or detached. */
  smsBody: string | null;
  recurringTemplateId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Tag ids in master sort_order when loaded. */
  tagIds: string[];
};

/** Create/update payload after UI converted display → minor / ISO. */
export const transactionInputSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES),
    transactionDate: z.string().superRefine((value, ctx) => {
      try {
        assertIsoDate(value);
      } catch (e) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            e instanceof DateFormatError
              ? e.message
              : 'Date must be stored as YYYY-MM-DD',
        });
      }
    }),
    transactionTime: z.string().trim().min(1).max(16).nullable().optional(),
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
    /** Basis points; 500 = 5.00%. `null` = no rate. `0` = 0% applied. */
    cashbackPercentBp: z.number().int().min(0).max(100_000).nullable().optional(),
    tagIds: z.array(z.string().trim().min(1)).optional(),
    isReconciled: z.boolean().optional(),
    linkedTransactionId: z.string().trim().min(1).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    for (const message of collectTransactionInputRuleIssues(data)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message,
      });
    }
  });

export type TransactionInput = z.infer<typeof transactionInputSchema>;

/** SQLite row shape for full transaction SELECT. */
export type TxRow = {
  id: string;
  user_id: string;
  display_id: string;
  transaction_date: string;
  transaction_time: string | null;
  sort_key: number;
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
  reward_point_value_paise: number;
  linked_transaction_id: string | null;
  is_reconciled: number;
  status: TransactionStatus;
  sms_body: string | null;
  recurring_template_id: string | null;
  created_at: string;
  updated_at: string;
};

export function mapRow(row: TxRow, tagIds: string[] = []): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    displayId: row.display_id,
    transactionDate: row.transaction_date,
    transactionTime: row.transaction_time,
    sortKey: row.sort_key,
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
    // Real column is NOT NULL DEFAULT 100; `?? 100` covers test stand-ins.
    rewardPointValuePaise: row.reward_point_value_paise ?? 100,
    linkedTransactionId: row.linked_transaction_id,
    isReconciled: row.is_reconciled === 1,
    status: row.status,
    smsBody: row.sms_body ?? null,
    recurringTemplateId: row.recurring_template_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tagIds,
  };
}

/** Format display id T-000001 from sequence number. */
export function formatDisplayTxnId(seq: number): string {
  if (!Number.isInteger(seq) || seq < 1) {
    throw new Error(`Invalid transaction sequence: ${seq}`);
  }
  return `T-${String(seq).padStart(6, '0')}`;
}

export function transactionToLedgerDelta(tx: Transaction): LedgerDeltaInput {
  return {
    id: tx.id,
    transactionDate: tx.transactionDate,
    transactionTime: tx.transactionTime,
    sortKey: tx.sortKey,
    createdAt: tx.createdAt,
    type: tx.type,
    incomeAmountMinor: tx.incomeAmountMinor,
    expenseAmountMinor: tx.expenseAmountMinor,
    transferAmountMinor: tx.transferAmountMinor,
    outflowAccountId: tx.outflowAccountId,
    inflowAccountId: tx.inflowAccountId,
  };
}

export const TX_SELECT = `
  SELECT id, user_id, display_id, transaction_date, transaction_time, sort_key,
         type, income_amount_minor, expense_amount_minor, transfer_amount_minor,
         outflow_account_id, inflow_account_id, category_id, subcategory_id,
         payment_mode_id, payee_id, remarks, cashback_percent_bp, cashback_rate_set,
         reward_point_value_paise,
         linked_transaction_id, is_reconciled, status, sms_body, recurring_template_id,
         created_at, updated_at
  FROM transactions
`;

/** SQL ORDER matching §10.6 (domain re-sorts for safety on pure path). */
export const TX_ORDER = `
  ORDER BY transaction_date ASC,
           CASE WHEN transaction_time IS NULL THEN 0 ELSE 1 END,
           transaction_time ASC,
           sort_key ASC,
           created_at ASC
`;

/** Newest-first reverse of {@link TX_ORDER} (PRD §10.6). */
export const TX_ORDER_RECENT = `
  ORDER BY transaction_date DESC,
           CASE WHEN transaction_time IS NULL THEN 0 ELSE 1 END DESC,
           transaction_time DESC,
           sort_key DESC,
           created_at DESC
`;
