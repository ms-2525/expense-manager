/**
 * Excel import/export boundary types (ticket 09).
 * Screens present these models; storage commit consumes ValidatedImportRow only.
 */

import type { TransactionType } from '@/domain/transactions';
import type { MasterScope, MasterType } from '@/domain/masters';

export type ImportRowError = {
  /** 1-based Excel row number (includes header row offset). */
  excelRow: number;
  column: string;
  message: string;
};

export type ImportTypeCounts = {
  income: number;
  expense: number;
  /** Expense rows with live investment category (export summary only). */
  investment: number;
  transfer: number;
  total: number;
};

/** One fully validated row ready for preview + commit (no DB write yet). */
export type ValidatedImportRow = {
  /** Stable preview key (file order). */
  fileRowIndex: number;
  excelRow: number;
  transactionDate: string;
  /** Storage HH:mm, or null when date-only. */
  transactionTime: string | null;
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
  tagIds: string[];
  remarks: string | null;
  /** `null` = no rate (blank cell). `0` = explicit 0%. */
  cashbackPercentBp: number | null;
  linkedTransactionId: string | null;
  /**
   * Export-only Transaction Id on this row. File-local map only —
   * never written as the new display id.
   */
  fileDisplayId: string | null;
  /** Single Linked Transaction Id that matches another row in this sheet. */
  linkedFileDisplayId: string | null;
  /** Display helpers for Global Transactions chrome. */
  outflowAccountName: string | null;
  inflowAccountName: string | null;
  categoryName: string | null;
  subcategoryName: string | null;
  categoryIcon: string | null;
  subcategoryIcon: string | null;
  paymentModeName: string | null;
  payeeName: string | null;
  tagNames: string[];
  accountLabel: string;
  accountIcon: string | null;
  accountType: string | null;
  accountToLabel: string | null;
  accountToIcon: string | null;
  accountToType: string | null;
  /** Signed amount for list colour (expense negative, income positive, transfer magnitude). */
  amountMinor: number;
};

export type ValidateImportOk = {
  ok: true;
  rows: ValidatedImportRow[];
  counts: ImportTypeCounts;
  dateRange: { min: string; max: string } | null;
  fileName: string;
};

export type ValidateImportFail = {
  ok: false;
  errors: ImportRowError[];
  errorCount: number;
  rowCount: number;
  fileName: string;
};

export type ValidateImportResult = ValidateImportOk | ValidateImportFail;

export type NamedAccount = {
  id: string;
  name: string;
  icon: string | null;
  type: string | null;
  isArchived?: boolean;
};

export type NamedCategory = {
  id: string;
  name: string;
  kind: 'income' | 'expense';
  accountId: string | null;
  icon: string | null;
};

export type NamedSubcategory = {
  id: string;
  name: string;
  categoryId: string;
  accountId: string | null;
  icon: string | null;
};

export type NamedMaster = {
  id: string;
  name: string;
  accountId: string | null;
};

export type ImportMasterContext = {
  accounts: NamedAccount[];
  categories: NamedCategory[];
  subcategories: NamedSubcategory[];
  paymentModes: NamedMaster[];
  tags: NamedMaster[];
  payees: NamedMaster[];
  scopes: Record<MasterType, MasterScope>;
  /** display_id → uuid for Linked Transaction Id. */
  displayIdToUuid: Map<string, string>;
  /**
   * Remaining free-tier creates. `null` = unlimited (ticket 12 stub).
   * When a number, import row count must be ≤ remaining.
   */
  freemiumRemaining: number | null;
};

export type CommitImportResult = {
  insertedCount: number;
  firstDisplayId: string;
  lastDisplayId: string;
  counts: ImportTypeCounts;
};

export type ExportAccountCounts = {
  accountId: string;
  accountName: string;
  accountIcon: string | null;
  accountType: string | null;
  income: number;
  expense: number;
  investment: number;
  transfer: number;
  /** Rows that touch this account (transfer may count under both ends). */
  rowTotal: number;
};

export type ExportSummary = {
  grand: ImportTypeCounts;
  byAccount: ExportAccountCounts[];
};
